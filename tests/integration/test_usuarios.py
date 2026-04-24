import pytest
from httpx import AsyncClient, ASGITransport
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker
from src.db.connection import get_db
from src.db.models import Base, Usuario, Plan
from src.services.auth import hash_password
from main import app


TEST_DATABASE_URL = "sqlite+aiosqlite:///:memory:"

test_engine = create_async_engine(
    TEST_DATABASE_URL,
    connect_args={"check_same_thread": False}
)

TestAsyncSessionLocal = async_sessionmaker(
    bind=test_engine,
    class_=AsyncSession,
    expire_on_commit=False,
    autocommit=False,
    autoflush=False
)


@pytest.fixture(scope="function")
async def init_test_db():
    async with test_engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    
    yield
    
    async with test_engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)


async def override_get_db():
    async with TestAsyncSessionLocal() as session:
        yield session


app.dependency_overrides[get_db] = override_get_db


@pytest.fixture
async def client():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        yield ac


@pytest.fixture
async def db_session():
    async with TestAsyncSessionLocal() as session:
        yield session


@pytest.fixture
async def admin_user(db_session):
    user = Usuario(
        email="admin@test.com",
        hashed_pwd=hash_password("1234"),
        rol="admin"
    )
    db_session.add(user)
    await db_session.commit()
    await db_session.refresh(user)
    return user


@pytest.fixture
async def manager_with_plan(db_session):
    plan = Plan(nombre="básico", max_cajeros=2)
    db_session.add(plan)
    await db_session.commit()
    await db_session.refresh(plan)

    manager = Usuario(
        email="manager@test.com",
        hashed_pwd=hash_password("1234"),
        rol="manager",
        plan_id=plan.id
    )
    db_session.add(manager)
    await db_session.commit()
    await db_session.refresh(manager)
    return manager


async def get_token(client: AsyncClient, email: str, password: str) -> str:
    response = await client.post("/auth/login", data={
        "username": email,
        "password": password
    })
    return response.json()["access_token"]


@pytest.mark.asyncio
class TestAdminUsuarios:
    async def test_crear_manager_exitoso(self, client, admin_user, db_session):
        token = await get_token(client, "admin@test.com", "1234")

        response = await client.post(
            "/admin/usuarios",
            json={"email": "newmanager@test.com", "password": "1234"},
            headers={"Authorization": f"Bearer {token}"}
        )

        assert response.status_code == 201
        data = response.json()
        assert data["email"] == "newmanager@test.com"
        assert data["rol"] == "manager"

    async def test_crear_manager_sin_permisos(self, client, manager_with_plan, db_session):
        token = await get_token(client, "manager@test.com", "1234")

        response = await client.post(
            "/admin/usuarios",
            json={"email": "test@test.com", "password": "1234"},
            headers={"Authorization": f"Bearer {token}"}
        )

        assert response.status_code == 403

    async def test_listar_usuarios(self, client, admin_user, db_session):
        token = await get_token(client, "admin@test.com", "1234")

        response = await client.get(
            "/admin/usuarios",
            headers={"Authorization": f"Bearer {token}"}
        )

        assert response.status_code == 200


@pytest.mark.asyncio
class TestAdminPlan:
    async def test_asignar_plan(self, client, admin_user, db_session):
        plan = Plan(nombre="profesional", max_cajeros=4)
        db_session.add(plan)
        await db_session.commit()
        await db_session.refresh(plan)

        manager = Usuario(
            email="manager@test.com",
            hashed_pwd=hash_password("1234"),
            rol="manager"
        )
        db_session.add(manager)
        await db_session.commit()
        await db_session.refresh(manager)

        token = await get_token(client, "admin@test.com", "1234")

        response = await client.patch(
            f"/admin/usuarios/{manager.id}/plan",
            json={"plan_id": plan.id},
            headers={"Authorization": f"Bearer {token}"}
        )

        assert response.status_code == 200
        data = response.json()
        assert data["plan_id"] == plan.id


@pytest.mark.asyncio
class TestManagerUsuarios:
    async def test_crear_cajero_exitoso(self, client, manager_with_plan, db_session):
        await db_session.refresh(manager_with_plan, ["plan"])

        token = await get_token(client, "manager@test.com", "1234")

        response = await client.post(
            "/manager/usuarios",
            json={"email": "cajero1@test.com", "password": "1234"},
            headers={"Authorization": f"Bearer {token}"}
        )

        assert response.status_code == 201
        assert response.json()["rol"] == "cajero"

    async def test_crear_cajero_limite_alcanzado(self, client, manager_with_plan, db_session):
        await db_session.refresh(manager_with_plan, ["plan"])

        for i in range(2):
            cajero = Usuario(
                email=f"cajero{i}@test.com",
                hashed_pwd=hash_password("1234"),
                rol="cajero",
                manager_id=manager_with_plan.id
            )
            db_session.add(cajero)
        await db_session.commit()

        token = await get_token(client, "manager@test.com", "1234")

        response = await client.post(
            "/manager/usuarios",
            json={"email": "cajero_exceso@test.com", "password": "1234"},
            headers={"Authorization": f"Bearer {token}"}
        )

        assert response.status_code == 403

    async def test_listar_mis_cajeros(self, client, manager_with_plan, db_session):
        cajero = Usuario(
            email="micajero@test.com",
            hashed_pwd=hash_password("1234"),
            rol="cajero",
            manager_id=manager_with_plan.id
        )
        db_session.add(cajero)
        await db_session.commit()

        token = await get_token(client, "manager@test.com", "1234")

        response = await client.get(
            "/manager/usuarios",
            headers={"Authorization": f"Bearer {token}"}
        )

        assert response.status_code == 200
        assert len(response.json()) == 1

    async def test_toggle_activo(self, client, manager_with_plan, db_session):
        cajero = Usuario(
            email="micajero@test.com",
            hashed_pwd=hash_password("1234"),
            rol="cajero",
            manager_id=manager_with_plan.id,
            esta_activo=True
        )
        db_session.add(cajero)
        await db_session.commit()
        await db_session.refresh(cajero)

        token = await get_token(client, "manager@test.com", "1234")

        response = await client.patch(
            f"/manager/usuarios/{cajero.id}",
            json={"esta_activo": False},
            headers={"Authorization": f"Bearer {token}"}
        )

        assert response.status_code == 200
        assert response.json()["esta_activo"] is False