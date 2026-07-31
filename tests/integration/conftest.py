import pytest
from unittest.mock import patch
from httpx import AsyncClient, ASGITransport
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker
from sqlalchemy import select
from src.db.connection import get_db
from src.db.models import Base, Usuario
from src.services.auth import hash_password
import os
os.environ.setdefault("DATABASE_URL", "postgresql+asyncpg://test:test@db/test")
os.environ.setdefault("BREVO_API_KEY", "test_brevo_api_key")
os.environ.setdefault("SMTP_USER", "test@example.com")
os.environ.setdefault("SECRET_KEY", "test-secret-key-for-unit-tests-12345")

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
async def mock_scheduler():
    """Mockea el scheduler para que no arranque durante los tests."""
    with patch("src.services.scheduler.scheduler") as mock_sched:
        mock_sched.running = False
        yield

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

    # Limpieza: eliminar tablas y liberar conexiones
    async with test_engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)
    await test_engine.dispose()

    # También liberamos el engine principal (PostgreSQL) que se creó al importar connection.py
    from src.db.connection import engine as main_engine
    await main_engine.dispose()

async def override_get_db():
    """Sobrescribe la dependencia get_db para usar la base de datos de tests."""
    async with TestAsyncSessionLocal() as session:
        yield session

# Reset rate limiter and login blocker before each test to avoid cross-test interference
@pytest.fixture(autouse=True)
async def reset_security():
    from src.services.security import _rate_limiter, _login_blocker
    _rate_limiter.reset_all()
    _login_blocker.reset_all()
    yield

# Aplicamos el override a la app de FastAPI
app.dependency_overrides[get_db] = override_get_db

@pytest.fixture
async def client():
    """Fixture que provee un cliente HTTP asíncrono para los tests."""
    async with AsyncClient(
        transport=ASGITransport(app=app, raise_app_exceptions=False),
        base_url="http://test"
    ) as ac:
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
