import os
from datetime import timedelta
from unittest.mock import patch
import pytest

os.environ.setdefault("POSTGRES_USER", "test")
os.environ.setdefault("POSTGRES_PASSWORD", "test")
os.environ.setdefault("POSTGRES_DB", "test")
os.environ.setdefault("SECRET_KEY", "test-secret-key-for-unit-tests-12345")
os.environ.setdefault("BREVO_API_KEY", "test_brevo_api_key")
os.environ.setdefault("SMTP_USER", "test@example.com")


@pytest.fixture
def sample_password():
    return "testpass123"


@pytest.fixture
def mock_secret_key():
    return "test-secret-key-for-unit-tests-12345"


@pytest.fixture(autouse=True)
def mock_config():
    with patch("src.services.auth.CONFIG") as mock:
        mock.SECRET_KEY = "test-secret-key-for-unit-tests-12345"
        yield mock


@pytest.fixture
def expired_delta():
    return timedelta(seconds=-1)


@pytest.fixture
async def db_atomico():
    from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker
    from sqlalchemy.pool import StaticPool
    from src.db.models import Base

    engine = create_async_engine(
        "sqlite+aiosqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    async with async_sessionmaker(engine, expire_on_commit=False)() as session:
        yield session
    await engine.dispose()