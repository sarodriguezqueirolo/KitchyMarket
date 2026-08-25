import time
from datetime import datetime, timedelta, timezone
from typing import Optional

import httpx
from jose import jwt

from src.config import CONFIG
from src.services.auth import ALGORITHM


class RateLimiter:
    def __init__(self, window_seconds: int = 60, max_requests: int = 10):
        self.window_seconds = window_seconds
        self.max_requests = max_requests
        self._clients: dict[str, list[float]] = {}

    def is_allowed(self, client_ip: str) -> bool:
        now = time.time()
        timestamps = self._clients.get(client_ip, [])
        window_start = now - self.window_seconds
        timestamps = [t for t in timestamps if t > window_start]
        if len(timestamps) >= self.max_requests:
            self._clients[client_ip] = timestamps
            return False
        timestamps.append(now)
        self._clients[client_ip] = timestamps
        return True

    def reset(self, client_ip: str) -> None:
        self._clients.pop(client_ip, None)

    def reset_all(self) -> None:
        self._clients.clear()


_rate_limiter = RateLimiter()


class LoginBlocker:
    def __init__(self, max_attempts: int = 5, block_minutes: int = 15):
        self.max_attempts = max_attempts
        self.block_minutes = block_minutes
        self._attempts: dict[str, list[float]] = {}

    def record_failure(self, email: str) -> None:
        now = time.time()
        attempts = self._attempts.get(email, [])
        attempts.append(now)
        self._attempts[email] = attempts

    def is_blocked(self, email: str) -> bool:
        now = time.time()
        attempts = self._attempts.get(email, [])
        window_start = now - (self.block_minutes * 60)
        recent = [t for t in attempts if t > window_start]
        self._attempts[email] = recent
        if len(recent) >= self.max_attempts:
            return True
        return False

    def reset(self, email: str) -> None:
        self._attempts.pop(email, None)

    def reset_all(self) -> None:
        self._attempts.clear()


_login_blocker = LoginBlocker()


def get_client_ip(request) -> str:
    forwarded = request.headers.get("X-Forwarded-For")
    if forwarded:
        return forwarded.split(",")[0].strip()
    client = getattr(request, "client", None)
    if client:
        return client.host
    return request.headers.get("X-Real-IP", "127.0.0.1")


OAUTH_STATE_EXPIRE_MINUTES = 5


def generate_oauth_state() -> str:
    payload = {
        "type": "oauth_state",
        "exp": datetime.now(timezone.utc) + timedelta(minutes=OAUTH_STATE_EXPIRE_MINUTES),
        "iat": datetime.now(timezone.utc),
    }
    return jwt.encode(payload, CONFIG.SECRET_KEY, algorithm=ALGORITHM)


def verify_oauth_state(state: str) -> bool:
    try:
        payload = jwt.decode(state, CONFIG.SECRET_KEY, algorithms=[ALGORITHM])
        return payload.get("type") == "oauth_state"
    except Exception:
        return False


async def verify_google_token(code: str) -> Optional[dict]:
    async with httpx.AsyncClient() as client:
        token_resp = await client.post(
            "https://oauth2.googleapis.com/token",
            data={
                "code": code,
                "client_id": CONFIG.GOOGLE_CLIENT_ID,
                "client_secret": CONFIG.GOOGLE_CLIENT_SECRET,
                "redirect_uri": CONFIG.GOOGLE_REDIRECT_URI,
                "grant_type": "authorization_code",
            },
            timeout=10.0,
        )
        token_resp.raise_for_status()
        token_data = token_resp.json()

        id_token_str = token_data.get("id_token")
        if not id_token_str:
            return None

        payload = jwt.get_unverified_claims(id_token_str)

        userinfo_resp = await client.get(
            "https://www.googleapis.com/oauth2/v2/userinfo",
            headers={"Authorization": f"Bearer {token_data.get('access_token', id_token_str)}"},
            timeout=10.0,
        )
        userinfo_resp.raise_for_status()
        userinfo = userinfo_resp.json()

        return {
            "oauth_provider": "google",
            "oauth_id": userinfo.get("id", payload.get("sub", "")),
            "email": userinfo.get("email", payload.get("email", "")),
            "nombre": userinfo.get("name", payload.get("name", "")),
            "avatar_url": userinfo.get("picture", payload.get("picture", "")),
        }
