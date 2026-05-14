import pytest
from sqlalchemy import select
from src.db.models import Usuario, Plan
from src.services.auth import hash_password


async def get_token(client, email: str, password: str) -> str:
    response = await client.post("/auth/login", data={
        "username": email,
        "password": password
    })
    return response.json()["access_token"]


@pytest.fixture
async def admin_headers(client, db_session):
    result = await db_session.execute(select(Usuario).where(Usuario.email == "test@test.com"))
    if not result.scalar_one_or_none():
        user = Usuario(email="test@test.com", hashed_pwd=hash_password("1234"), rol="admin")
        db_session.add(user)
        await db_session.commit()
    token = await get_token(client, "test@test.com", "1234")
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture
async def manager_with_plan(client, db_session):
    # Buscar plan existente o crear uno nuevo
    result = await db_session.execute(select(Plan).where(Plan.nombre == "básico_test"))
    plan = result.scalar_one_or_none()
    if not plan:
        plan = Plan(nombre="básico_test", max_cajeros=2, max_grupos=1)
        db_session.add(plan)
        await db_session.commit()
        await db_session.refresh(plan)

    result = await db_session.execute(select(Usuario).where(Usuario.email == "manager_test@test.com"))
    manager = result.scalar_one_or_none()
    if not manager:
        manager = Usuario(
            email="manager_test@test.com",
            hashed_pwd=hash_password("1234"),
            rol="manager",
            plan_id=plan.id
        )
        db_session.add(manager)
        await db_session.commit()
        await db_session.refresh(manager)

    return manager

@pytest.mark.asyncio
class TestAdminUsuarios:
    async def test_crear_manager_exitoso(self, client, admin_headers):
        response = await client.post(
            "/admin/usuarios",
            json={"email": "newmanager@test.com", "password": "1234"},
            headers=admin_headers
        )
        assert response.status_code == 201
        assert response.json()["email"] == "newmanager@test.com"
        assert response.json()["rol"] == "manager"

    async def test_crear_manager_sin_permisos(self, client, manager_with_plan):
        token = await get_token(client, "manager_test@test.com", "1234")
        response = await client.post(
            "/admin/usuarios",
            json={"email": "test@test.com", "password": "1234"},
            headers={"Authorization": f"Bearer {token}"}
        )
        assert response.status_code == 403

    async def test_listar_usuarios(self, client, admin_headers):
        response = await client.get("/admin/usuarios", headers=admin_headers)
        assert response.status_code == 200


@pytest.mark.asyncio
class TestAdminPlan:
    async def test_asignar_plan(self, client, admin_headers, db_session):
        plan = Plan(nombre="profesional_test", max_cajeros=4, max_grupos=2)
        db_session.add(plan)
        await db_session.commit()
        await db_session.refresh(plan)

        manager = Usuario(
            email="manager_plan@test.com",
            hashed_pwd=hash_password("1234"),
            rol="manager"
        )
        db_session.add(manager)
        await db_session.commit()
        await db_session.refresh(manager)

        response = await client.patch(
            f"/admin/usuarios/{manager.id}/plan",
            json={"plan_id": plan.id},
            headers=admin_headers
        )
        assert response.status_code == 200
        assert response.json()["plan_id"] == plan.id


@pytest.mark.asyncio
class TestManagerUsuarios:
    async def test_crear_cajero_exitoso(self, client, manager_with_plan):
        token = await get_token(client, "manager_test@test.com", "1234")
        response = await client.post(
            "/manager/usuarios",
            json={"email": "cajero1@test.com", "password": "1234"},
            headers={"Authorization": f"Bearer {token}"}
        )
        assert response.status_code == 201
        data = response.json()
        assert data ["email"] == "cajero1@test.com"
        assert data ["esta_activo"] is True

    async def test_crear_cajero_limite_alcanzado(self, client, manager_with_plan, db_session):
        for i in range(2):
            cajero = Usuario(
                email=f"cajero_limite{i}@test.com",
                hashed_pwd=hash_password("1234"),
                rol="cajero",
                manager_id=manager_with_plan.id,
                esta_activo=True
            )
            db_session.add(cajero)
        await db_session.commit()

        token = await get_token(client, "manager_test@test.com", "1234")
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

        token = await get_token(client, "manager_test@test.com", "1234")
        response = await client.get("/manager/usuarios", headers={"Authorization": f"Bearer {token}"})
        assert response.status_code == 200