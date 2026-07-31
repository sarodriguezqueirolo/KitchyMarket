import pytest
from datetime import timedelta
from src.services.auth import (
    hash_password,
    verify_password,
    create_access_token,
    decode_token,
)


class TestHashPassword:
    def test_hash_password_no_igual(self, sample_password):
        hashed = hash_password(sample_password)
        assert hashed != sample_password
        assert len(hashed) > 0

    def test_hash_password_longitud_bcrypt(self):
        hash_result = hash_password("test123")
        assert len(hash_result) >= 60, "bcrypt hashes deben tener ~60 caracteres"
        assert hash_result.startswith("$2"), "bcrypt usa formato $2a$/$2b$/$2y$"

    def test_hash_password_salt_unico(self, sample_password):
        hash1 = hash_password(sample_password)
        hash2 = hash_password(sample_password)
        assert hash1 != hash2, "Mismo password debe generar hashes diferentes (salt único)"

    def test_hash_password_formato_bytes_decode(self, sample_password):
        hashed = hash_password(sample_password)
        assert isinstance(hashed, str)
        assert hashed.encode("utf-8")


class TestVerifyPassword:
    def test_verify_password_correcto(self, sample_password):
        hashed = hash_password(sample_password)
        assert verify_password(sample_password, hashed) is True

    def test_verify_password_incorrecto(self, sample_password):
        hashed = hash_password(sample_password)
        assert verify_password("wrongpassword", hashed) is False

    def test_verify_password_empty(self):
        hashed = hash_password("password123")
        assert verify_password("", hashed) is False

    def test_verify_password_solo_hash_cuenta(self, sample_password):
        hashed = hash_password(sample_password)
        assert verify_password(sample_password, hashed) is True
        assert verify_password("cualquier_otra_password", hashed) is False
        assert verify_password(sample_password.upper(), hashed) is False
        assert verify_password(sample_password + "x", hashed) is False

    def test_verify_password_hash_real_no_placeholder(self):
        real_hash = hash_password("real_password_xyz")
        assert verify_password("fake_password", real_hash) is False
        assert verify_password("real_password_xyz", real_hash) is True


class TestCreateAccessToken:
    def test_create_access_token(self, mock_config):
        token = create_access_token({"sub": "test@test.com"})
        assert isinstance(token, str)
        assert len(token) > 0

    def test_create_access_token_con_sub(self, mock_config):
        token = create_access_token({"sub": "user@example.com"})
        payload = decode_token(token)
        assert payload is not None
        assert payload["sub"] == "user@example.com"

    def test_create_access_token_exp_futuro(self, mock_config):
        token = create_access_token({"sub": "test"})
        payload = decode_token(token)
        from datetime import datetime, timezone
        assert payload["exp"] > datetime.now(timezone.utc).timestamp()


class TestDecodeToken:
    def test_decode_token_valido(self, mock_config):
        token = create_access_token({"sub": "test@test.com"})
        payload = decode_token(token)
        assert payload is not None
        assert payload["sub"] == "test@test.com"
        assert "exp" in payload

    def test_decode_token_invalido(self, mock_config):
        payload = decode_token("abc.def.ghi")
        assert payload is None

    def test_decode_token_expirado(self, mock_config, expired_delta):
        token = create_access_token({"sub": "test@test.com"}, expires_delta=expired_delta)
        payload = decode_token(token)
        assert payload is None

    def test_decode_token_firma_invalida(self, mock_config):
        from jose import jwt
        token_firma_invalida = jwt.encode(
            {"sub": "test"},
            "otra_secret_incorrecta",
            algorithm="HS256"
        )
        payload = decode_token(token_firma_invalida)
        assert payload is None

    def test_decode_token_empty_string(self, mock_config):
        payload = decode_token("")
        assert payload is None


class TestRefreshTokens:
    def test_create_refresh_token(self, mock_config):
        from src.services.auth import create_refresh_token
        token = create_refresh_token({"sub": "test@test.com"})
        assert isinstance(token, str)
        assert len(token) > 0

    def test_verify_refresh_token_valido(self, mock_config):
        from src.services.auth import create_refresh_token, verify_refresh_token
        token = create_refresh_token({"sub": "test@test.com"})
        payload = verify_refresh_token(token)
        assert payload is not None
        assert payload["sub"] == "test@test.com"
        assert payload["type"] == "refresh"

    def test_verify_refresh_token_rechaza_access(self, mock_config):
        from src.services.auth import create_access_token, verify_refresh_token
        token = create_access_token({"sub": "test@test.com", "type": "access"})
        payload = verify_refresh_token(token)
        assert payload is None

    def test_verify_access_token_rechaza_refresh(self, mock_config):
        from src.services.auth import create_refresh_token, verify_access_token
        token = create_refresh_token({"sub": "test@test.com"})
        payload = verify_access_token(token)
        assert payload is None

    def test_verify_access_token_valido(self, mock_config):
        from src.services.auth import create_access_token, verify_access_token
        token = create_access_token({"sub": "test@test.com", "type": "access"})
        payload = verify_access_token(token)
        assert payload is not None
        assert payload["type"] == "access"

    def test_verify_refresh_token_invalido(self, mock_config):
        from src.services.auth import verify_refresh_token
        assert verify_refresh_token("invalid.token") is None


class TestRateLimiter:
    def test_is_allowed_bajo_limite(self):
        from src.services.security import RateLimiter
        rl = RateLimiter(window_seconds=60, max_requests=10)
        for _ in range(10):
            assert rl.is_allowed("127.0.0.1") is True

    def test_is_allowed_excede_limite(self):
        from src.services.security import RateLimiter
        rl = RateLimiter(window_seconds=60, max_requests=3)
        assert rl.is_allowed("127.0.0.1") is True
        assert rl.is_allowed("127.0.0.1") is True
        assert rl.is_allowed("127.0.0.1") is True
        assert rl.is_allowed("127.0.0.1") is False

    def test_clientes_independientes(self):
        from src.services.security import RateLimiter
        rl = RateLimiter(window_seconds=60, max_requests=2)
        assert rl.is_allowed("10.0.0.1") is True
        assert rl.is_allowed("10.0.0.1") is True
        assert rl.is_allowed("10.0.0.1") is False
        assert rl.is_allowed("10.0.0.2") is True

    def test_reset_all(self):
        from src.services.security import RateLimiter
        rl = RateLimiter(window_seconds=60, max_requests=2)
        rl.is_allowed("127.0.0.1")
        rl.is_allowed("127.0.0.1")
        rl.reset_all()
        assert rl.is_allowed("127.0.0.1") is True


class TestLoginBlocker:
    def test_bloquea_despues_de_max_intentos(self):
        from src.services.security import LoginBlocker
        lb = LoginBlocker(max_attempts=3, block_minutes=15)
        assert lb.is_blocked("test@test.com") is False
        lb.record_failure("test@test.com")
        lb.record_failure("test@test.com")
        assert lb.is_blocked("test@test.com") is False
        lb.record_failure("test@test.com")
        assert lb.is_blocked("test@test.com") is True

    def test_reset_limpia_intentos(self):
        from src.services.security import LoginBlocker
        lb = LoginBlocker(max_attempts=3, block_minutes=15)
        lb.record_failure("test@test.com")
        lb.record_failure("test@test.com")
        lb.record_failure("test@test.com")
        assert lb.is_blocked("test@test.com") is True
        lb.reset("test@test.com")
        assert lb.is_blocked("test@test.com") is False

    def test_emails_independientes(self):
        from src.services.security import LoginBlocker
        lb = LoginBlocker(max_attempts=2, block_minutes=15)
        lb.record_failure("a@test.com")
        lb.record_failure("a@test.com")
        assert lb.is_blocked("a@test.com") is True
        assert lb.is_blocked("b@test.com") is False


class TestOAuthState:
    def test_generate_and_verify_oauth_state(self, mock_config):
        from src.services.security import generate_oauth_state, verify_oauth_state
        state = generate_oauth_state()
        assert isinstance(state, str)
        assert verify_oauth_state(state) is True

    def test_verify_invalid_state(self, mock_config):
        from src.services.security import verify_oauth_state
        assert verify_oauth_state("invalid") is False

    def test_verify_expired_state(self, mock_config):
        from src.services.security import generate_oauth_state, verify_oauth_state
        from datetime import datetime, timedelta, timezone
        from jose import jwt
        state = jwt.encode(
            {"type": "oauth_state", "exp": datetime.now(timezone.utc) - timedelta(minutes=1)},
            "test-secret-key-for-unit-tests-12345",
            algorithm="HS256"
        )
        assert verify_oauth_state(state) is False