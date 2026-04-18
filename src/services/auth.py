from datetime import datetime, timedelta, timezone
from typing import Optional
from jose import JWTError, jwt
import bcrypt
from src.config import CONFIG

# Configuración básica del algoritmo y tiempo de expiración
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 480  # El token durará 8 horas

def hash_password(password: str) -> str:
    """
    Toma una contraseña en texto plano y devuelve su versión hasheada.
    Se utiliza bcrypt directamente para mayor compatibilidad con Python 3.12+.
    """
    # Convertimos la contraseña a bytes antes de hashear
    pwd_bytes = password.encode('utf-8')
    # Generamos una sal (salt) aleatoria
    salt = bcrypt.gensalt()
    # Hasheamos la contraseña
    hashed = bcrypt.hashpw(pwd_bytes, salt)
    # Devolvemos el hash como string para guardarlo en la DB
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
    Genera un token JWT firmado.
    Incluye los datos del usuario (sub) y una fecha de expiración (exp).
    """
    to_encode = data.copy()
    # Calculamos cuándo expira el token
    if expires_delta:
        expire = datetime.now(timezone.utc) + expires_delta
    else:
        expire = datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    
    # Añadimos la expiración al cuerpo del token
    to_encode.update({"exp": expire})
    # Firmamos el token usando la SECRET_KEY definida en el .env
    encoded_jwt = jwt.encode(to_encode, CONFIG.SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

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
