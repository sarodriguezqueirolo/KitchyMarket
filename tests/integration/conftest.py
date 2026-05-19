import pytest
from unittest.mock import patch
from httpx import AsyncClient, ASGITransport
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker
from sqlalchemy import select
from src.db.connection import get_db
from src.db.models import Base, Usuario
from src.services.auth import hash_password

# Mockeamos el scheduler ANTES de importar main para evitar que
# APScheduler arranque y deje el proceso colgado al terminar los tests.
with patch("src.services.scheduler.start_scheduler"), \
     patch("src.services.scheduler.stop_scheduler"):
    from main import app

# URL de base de datos para tests (SQLite en memoria)
TEST_DATABASE_URL = "sqlite+aiosqlite:///:memory:"

# Motor de base de datos para tests
test_engine = create_async_engine(
    TEST_DATABASE_URL,
    connect_args={"check_same_thread": False}
)

# Fábrica de sesiones para tests
TestAsyncSessionLocal = async_sessionmaker(
    bind=test_engine,
    class_=AsyncSession,
    expire_on_commit=False,
    autocommit=False,
    autoflush=False
)

@pytest.fixture(scope="session", autouse=True)
async def init_test_db():
    """Inicializa la base de datos de tests (crea todas las tablas)."""
    async with test_engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    
    async with TestAsyncSessionLocal() as session:
        email = "test@test.com"
        result = await session.execute(select(Usuario).where(Usuario.email == email))
        existing_user = result.scalar_one_or_none()
        if not existing_user:
            user = Usuario(
                email=email,
                hashed_pwd=hash_password("1234"),
                rol="admin"
            )
            session.add(user)
            await session.commit()
    
    yield
    async with test_engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)

async def override_get_db():
    """Sobrescribe la dependencia get_db para usar la base de datos de tests."""
    async with TestAsyncSessionLocal() as session:
        yield session

# Aplicamos el override a la app de FastAPI
app.dependency_overrides[get_db] = override_get_db

@pytest.fixture
async def client():
    """Fixture que provee un cliente HTTP asíncrono para los tests."""
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        yield ac

@pytest.fixture
async def db_session():
    """Fixture que provee una sesión de base de datos limpia para cada test."""
    async with TestAsyncSessionLocal() as session:
        yield session

@pytest.fixture
async def auth_headers(client, db_session):
    """
    Fixture que crea un usuario de prueba (si no existe) y devuelve las cabeceras de autenticación.
    """
    email = "test@test.com"
    password = "1234"
    
    # Verificamos si el usuario ya existe para evitar errores de UNIQUE constraint
    result = await db_session.execute(select(Usuario).where(Usuario.email == email))
    existing_user = result.scalar_one_or_none()
    
    if not existing_user:
        user = Usuario(
            email=email,
            hashed_pwd=hash_password(password),
            rol="admin"
        )
        db_session.add(user)
        await db_session.commit()
    
    # Realizamos el login para obtener el token real
    response = await client.post("/auth/login", data={
        "username": email,
        "password": password
    })
    token = response.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}
