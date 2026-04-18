import asyncio
import structlog
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker
from sqlalchemy import text, select
from sqlalchemy.exc import OperationalError
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from typing import Annotated, AsyncGenerator
from src.config import CONFIG
from src.db.models import Base, Usuario
from src.services.auth import decode_token

logger = structlog.get_logger()

# URL de conexión a Postgres
DB_URL = f"postgresql+asyncpg://{CONFIG.POSTGRES_USER}:{CONFIG.POSTGRES_PASSWORD}@db/{CONFIG.POSTGRES_DB}"

# Motor de la base de datos
engine = create_async_engine(
    url=DB_URL,
    echo=False, # Cambiado a False para no saturar con logs SQL crudos, structlog manejará lo importante
    pool_pre_ping=True
)

# Fábrica de sesiones
AsyncSessionLocal = async_sessionmaker(
    bind=engine,
    class_=AsyncSession,
    autocommit=False,
    autoflush=False,
    expire_on_commit=False
)

async def get_db() -> AsyncGenerator[AsyncSession, None]:
    async with AsyncSessionLocal() as db:
        try:
            yield db
        finally:
            await db.close()

SessionDep = Annotated[AsyncSession, Depends(get_db)]

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/auth/login")

async def get_current_user(
    db: SessionDep,
    token: Annotated[str, Depends(oauth2_scheme)]
) -> Usuario:
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="No se pudo validar las credenciales",
        headers={"WWW-Authenticate": "Bearer"},
    )
    
    payload = decode_token(token)
    if payload is None:
        raise credentials_exception
    
    email: str = payload.get("sub")
    if email is None:
        raise credentials_exception
    
    result = await db.execute(select(Usuario).where(Usuario.email == email))
    user = result.scalar_one_or_none()
    
    if user is None:
        raise credentials_exception
    
    if not user.esta_activo:
        raise HTTPException(status_code=400, detail="Usuario inactivo")
        
    return user

class RoleChecker:
    """
    Dependencia para verificar si el usuario actual tiene uno de los roles permitidos.
    
    Uso: 
        @router.get("/admin-only")
        async def endpoint(user: Usuario = Depends(RoleChecker(["admin"]))):
            ...
    """
    def __init__(self, allowed_roles: list[str]):
        # Almacena la lista de roles que tienen permiso para acceder
        self.allowed_roles = allowed_roles

    def __call__(self, user: Usuario = Depends(get_current_user)):
        """
        Método que FastAPI ejecuta al usar la clase como dependencia.
        Verifica si el rol del usuario inyectado está en la lista de permitidos.
        """
        if user.rol not in self.allowed_roles:
            # Si el rol no coincide, lanzamos un error 403 Forbidden
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="No tiene permisos suficientes para realizar esta acción"
            )
        # Si tiene permiso, retornamos el usuario para que el endpoint pueda usarlo
        return user

async def init_db(intentos=5, espera=2):
    """Inicializa la base de datos con reintentos y logging estructurado."""
    for i in range(intentos):
        try:
            async with engine.begin() as conn:
                await conn.execute(text("ALTER TABLE productos ADD COLUMN IF NOT EXISTS unidad_preferida VARCHAR(20)"))
                await conn.execute(text("ALTER TABLE plato_ingredientes ADD COLUMN IF NOT EXISTS unidad_receta VARCHAR(20)"))
                await conn.execute(text("ALTER TABLE ordenes ADD COLUMN IF NOT EXISTS status VARCHAR(20) DEFAULT 'paid'"))
                await conn.execute(text("ALTER TABLE productos ADD COLUMN IF NOT EXISTS costo_unitario FLOAT DEFAULT 0.0"))
                await conn.execute(text("ALTER TABLE platos ADD COLUMN IF NOT EXISTS precio_venta FLOAT DEFAULT 0.0"))
                await conn.execute(text("ALTER TABLE productos ADD COLUMN IF NOT EXISTS ultima_alerta TIMESTAMP WITHOUT TIME ZONE"))
                await conn.execute(text("ALTER TABLE ordenes ADD COLUMN IF NOT EXISTS total FLOAT DEFAULT 0.0"))
                await conn.execute(text("ALTER TABLE orden_detalles ADD COLUMN IF NOT EXISTS precio_unitario FLOAT DEFAULT 0.0"))
                
                await conn.run_sync(Base.metadata.create_all)
                logger.info("database_initialized", attempt=i+1, total_attempts=intentos)
                return
        except (OperationalError, Exception) as e:
            logger.warning("database_connection_retry", attempt=i+1, error=str(e))
            if i + 1 == intentos:
                logger.error("database_connection_critical_failure", attempts=intentos)
                raise e
            await asyncio.sleep(espera)
