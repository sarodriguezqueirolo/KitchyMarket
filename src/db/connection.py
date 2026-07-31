import asyncio
import structlog
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker
from sqlalchemy import text, select
from sqlalchemy.orm import selectinload
from sqlalchemy.exc import OperationalError
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from typing import Annotated, AsyncGenerator
from src.config import CONFIG
from src.db.models import Base, Usuario
from src.services.auth import verify_access_token
from src.services.usuarios import validar_usuario_activo
import os

logger = structlog.get_logger()

# URL de conexión a Postgres
DB_URL = os.environ.get("DATABASE_URL", f"postgresql+asyncpg://{CONFIG.POSTGRES_USER}:{CONFIG.POSTGRES_PASSWORD}@db/{CONFIG.POSTGRES_DB}")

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
        except Exception:
            await db.rollback()
            raise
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
    
    payload = verify_access_token(token)
    if payload is None:
        raise credentials_exception
    
    email: str = payload.get("sub")
    if email is None:
        raise credentials_exception
    
    result = await db.execute(
        select(Usuario)
        .options(selectinload(Usuario.plan))
        .where(Usuario.email == email)
    )
    user = result.scalar_one_or_none()
    
    if user is None:
        raise credentials_exception
    
    await validar_usuario_activo(user, db)
        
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
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="No tiene permisos suficientes para realizar esta acción"
            )
        return user


def require_rol(*roles: str):
    """
    Dependency para verificar que el usuario tenga uno de los roles especificados.
    
    Uso:
        @router.get("/admin-only")
        async def endpoint(user: Usuario = Depends(require_rol("admin"))):
            ...
    """
    def checker(user: Usuario = Depends(get_current_user)) -> Usuario:
        if user.rol not in roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Rol requerido: {', '.join(roles)}"
            )
        return user
    return checker

async def init_db(intentos=5, espera=2):
    """Inicializa la base de datos con reintentos y logging estructurado."""
    for i in range(intentos):
        try:
            async with engine.begin() as conn:
                # PRIMERO: crear todas las tablas desde los modelos
                await conn.run_sync(Base.metadata.create_all)
                # LUEGO: alteraciones adicionales
                await conn.execute(text("ALTER TABLE productos ADD COLUMN IF NOT EXISTS unidad_preferida VARCHAR(20)"))
                await conn.execute(text("ALTER TABLE ordenes ADD COLUMN IF NOT EXISTS status VARCHAR(20) DEFAULT 'paid'"))
                await conn.execute(text("ALTER TABLE productos ADD COLUMN IF NOT EXISTS costo_unitario FLOAT DEFAULT 0.0"))
                await conn.execute(text("ALTER TABLE platos ADD COLUMN IF NOT EXISTS precio_venta FLOAT DEFAULT 0.0"))
                await conn.execute(text("ALTER TABLE productos ADD COLUMN IF NOT EXISTS ultima_alerta TIMESTAMP WITHOUT TIME ZONE"))
                await conn.execute(text("ALTER TABLE ordenes ADD COLUMN IF NOT EXISTS total FLOAT DEFAULT 0.0"))
                await conn.execute(text("ALTER TABLE orden_detalles ADD COLUMN IF NOT EXISTS precio_unitario FLOAT DEFAULT 0.0"))
                await conn.execute(text("ALTER TABLE productos ADD COLUMN IF NOT EXISTS stock_group_id INTEGER"))
                await conn.execute(text("ALTER TABLE productos ADD COLUMN IF NOT EXISTS created_by_id INTEGER"))
                await conn.execute(text("ALTER TABLE ordenes ADD COLUMN IF NOT EXISTS created_by_id INTEGER"))
                # ponytail: partial unique index para OAuth (NULLs not equal in PG, but SQLite-friendly too)
                await conn.execute(text(
                    "CREATE UNIQUE INDEX IF NOT EXISTS uq_usuarios_oauth "
                    "ON usuarios (oauth_provider, oauth_id) "
                    "WHERE oauth_provider IS NOT NULL AND oauth_id IS NOT NULL"
                ))
                logger.info("database_initialized", attempt=i+1, total_attempts=intentos)
                return
        except OperationalError as e:
            logger.warning("database_connection_retry", attempt=i+1, error=str(e))
            if i + 1 == intentos:
                logger.error("database_connection_critical_failure", attempts=intentos)
                raise e
            await asyncio.sleep(espera)
