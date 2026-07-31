import pytest
from sqlalchemy import delete, select

from src.db.models import Orden, OrdenDetalle, Plato, PlatoIngrediente, Producto, RendimientoAlimento, Usuario
from src.services.auth import hash_password


async def get_token(client, email: str, password: str) -> str:
    response = await client.post("/auth/login", data={
        "username": email,
        "password": password
    })
    return response.json()["access_token"]


async def crear_usuario(db_session, email: str, rol: str) -> None:
    usuario = Usuario(email=email, hashed_pwd=hash_password("1234"), rol=rol)
    db_session.add(usuario)
    await db_session.commit()


async def limpiar_datos(db_session) -> None:
    """Vacía las tablas de conteo para que el test sea determinista (BD compartida entre tests)."""
    for modelo in (OrdenDetalle, Orden, PlatoIngrediente, RendimientoAlimento, Plato, Producto):
        await db_session.execute(delete(modelo))
    await db_session.commit()


@pytest.mark.asyncio
async def test_estado_onboarding_sin_token(client):
    response = await client.get("/onboarding/estado")
    assert response.status_code == 401


@pytest.mark.asyncio
async def test_estado_onboarding_manager(client, db_session):
    await crear_usuario(db_session, "manager_onb@test.com", "manager")
    token = await get_token(client, "manager_onb@test.com", "1234")
    headers = {"Authorization": f"Bearer {token}"}

    response = await client.get("/onboarding/estado", headers=headers)
    assert response.status_code == 200
    data = response.json()
    assert set(data.keys()) == {"completo", "pasos"}
    assert set(data["pasos"].keys()) == {"producto", "plato", "orden"}
    assert isinstance(data["completo"], bool)
    assert all(isinstance(v, bool) for v in data["pasos"].values())


@pytest.mark.asyncio
async def test_estado_onboarding_vacio(client, db_session):
    await limpiar_datos(db_session)
    await crear_usuario(db_session, "manager_onb2@test.com", "manager")
    token = await get_token(client, "manager_onb2@test.com", "1234")
    headers = {"Authorization": f"Bearer {token}"}

    response = await client.get("/onboarding/estado", headers=headers)
    assert response.status_code == 200
    assert response.json() == {
        "completo": False,
        "pasos": {"producto": False, "plato": False, "orden": False},
    }


@pytest.mark.asyncio
async def test_estado_onboarding_con_datos(client, db_session):
    await limpiar_datos(db_session)
    await crear_usuario(db_session, "manager_onb3@test.com", "manager")
    token = await get_token(client, "manager_onb3@test.com", "1234")
    headers = {"Authorization": f"Bearer {token}"}

    producto = Producto(nombre="Harina", cantidad=10.0, unidad="kg", costo_unitario=1.0, reposicion=0.0)
    db_session.add(producto)
    plato = Plato(nombre="Pan", precio_venta=5.0)
    db_session.add(plato)
    db_session.add(Orden(total=5.0))
    await db_session.commit()

    response = await client.get("/onboarding/estado", headers=headers)
    assert response.status_code == 200
    assert response.json() == {
        "completo": True,
        "pasos": {"producto": True, "plato": True, "orden": True},
    }


@pytest.mark.asyncio
async def test_estado_onboarding_solo_producto(client, db_session):
    await limpiar_datos(db_session)
    await crear_usuario(db_session, "manager_onb4@test.com", "manager")
    token = await get_token(client, "manager_onb4@test.com", "1234")
    headers = {"Authorization": f"Bearer {token}"}

    producto = Producto(nombre="Harina", cantidad=10.0, unidad="kg", costo_unitario=1.0, reposicion=0.0)
    db_session.add(producto)
    await db_session.commit()

    response = await client.get("/onboarding/estado", headers=headers)
    assert response.status_code == 200
    assert response.json() == {
        "completo": False,
        "pasos": {"producto": True, "plato": False, "orden": False},
    }


@pytest.mark.asyncio
async def test_estado_onboarding_cajero_denegado(client, db_session):
    await crear_usuario(db_session, "cajero_onb@test.com", "cajero")
    token = await get_token(client, "cajero_onb@test.com", "1234")
    headers = {"Authorization": f"Bearer {token}"}

    response = await client.get("/onboarding/estado", headers=headers)
    assert response.status_code == 403
