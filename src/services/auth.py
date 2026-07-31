from datetime import datetime, timedelta, timezone
from typing import Optional
from jose import JWTError, jwt
import bcrypt
from src.config import CONFIG

# Configuración básica del algoritmo y tiempo de expiración
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = CONFIG.ACCESS_TOKEN_EXPIRE_MINUTES
REFRESH_TOKEN_EXPIRE_DAYS = CONFIG.REFRESH_TOKEN_EXPIRE_DAYS

def hash_password(password: str) -> str:
    """
    Toma una contraseña en texto plano y devuelve su versión hasheada.
    Se utiliza bcrypt directamente para mayor compatibilidad con Python 3.12+.
    """
    pwd_bytes = password.encode('utf-8')
    salt = bcrypt.gensalt()
    hashed = bcrypt.hashpw(pwd_bytes, salt)
    return hashed.decode('utf-8')

def verify_password(plain_password: str, hashed_password: str) -> bool:
    """
    Compara una contraseña en texto plano con un hash de la base de datos.
    Devuelve True si coinciden, False si no.
    """
    pwd_bytes = plain_password.encode('utf-8')
    hashed_bytes = hashed_password.encode('utf-8')
    return bcrypt.checkpw(pwd_bytes, hashed_bytes)

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None) -> str:
    """
    Genera un token JWT firmado de tipo access.
    Incluye los datos del usuario (sub), type='access' y una fecha de expiración (exp).
    """
    to_encode = data.copy()
    to_encode["type"] = "access"
    if expires_delta:
        expire = datetime.now(timezone.utc) + expires_delta
    else:
        expire = datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, CONFIG.SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

def verify_access_token(token: str) -> Optional[dict]:
    """Decodifica y verifica que el token sea de type='access'. Retorna None si no es access."""
    payload = decode_token(token)
    if not payload:
        return None
    if payload.get("type") != "access":
        return None
    return payload

def create_refresh_token(data: dict) -> str:
    """
    Genera un token JWT de larga duración (refresh).
    Incluye type='refresh' y exp de REFRESH_TOKEN_EXPIRE_DAYS.
    """
    to_encode = data.copy()
    to_encode["type"] = "refresh"
    expire = datetime.now(timezone.utc) + timedelta(days=REFRESH_TOKEN_EXPIRE_DAYS)
    to_encode["exp"] = expire
    return jwt.encode(to_encode, CONFIG.SECRET_KEY, algorithm=ALGORITHM)

def verify_refresh_token(token: str) -> Optional[dict]:
    """Decodifica y verifica que el token sea de type='refresh'. Retorna None si no es refresh."""
    payload = decode_token(token)
    if not payload:
        return None
    if payload.get("type") != "refresh":
        return None
    return payload

def decode_token(token: str) -> Optional[dict]:
    """
    Verifica y decodifica un token JWT.
    Si el token es inválido o ha expirado, devuelve None.
    """
    try:
        # Intenta decodificar usando la misma SECRET_KEY y algoritmo
        payload = jwt.decode(token, CONFIG.SECRET_KEY, algorithms=[ALGORITHM])
        return payload
    except JWTError:
        # Si hay cualquier error (expiración, firma falsa, etc) devuelve None
        return None

# Tiempo de expiración para tokens de verificación (corto, 30 min)
VERIFICATION_TOKEN_EXPIRE_MINUTES = 30

def create_verification_token(email: str) -> str:
    """
    Genera un token JWT de corta duración para verificación de email.
    Incluye type='email_verification' para distinguirlo del token de sesión.
    """
    return create_access_token(
        data={"sub": email, "type": "email_verification"},
        expires_delta=timedelta(minutes=VERIFICATION_TOKEN_EXPIRE_MINUTES)
    )

def verify_verification_token(token: str) -> Optional[str]:
    """
    Valida un token de verificación de email.
    Retorna el email si es válido, None si expiró o es inválido.
    """
    payload = decode_token(token)
    if not payload:
        return None
    # Rechaza tokens de sesión normales — solo acepta los de verificación
    if payload.get("type") != "email_verification":
        return None
    return payload.get("sub")


# Tiempo de expiración para tokens de reset de contraseña (30 min)
RESET_TOKEN_EXPIRE_MINUTES = 30

def create_reset_token(email: str) -> str:
    """
    Genera un token JWT de corta duración para reseteo de contraseña.
    Usa type='password_reset' para distinguirlo de otros tokens.
    """
    return create_access_token(
        data={"sub": email, "type": "password_reset"},
        expires_delta=timedelta(minutes=RESET_TOKEN_EXPIRE_MINUTES)
    )

def verify_reset_token(token: str) -> Optional[str]:
    """
    Valida un token de reseteo de contraseña.
    Retorna el email si es válido, None si expiró o es inválido.
    """
    payload = decode_token(token)
    if not payload:
        return None
    # Rechaza cualquier token que no sea específicamente de reset
    if payload.get("type") != "password_reset":
        return None
    return payload.get("sub")
