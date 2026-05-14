import pytest
from sqlalchemy import select
from src.db.models import Usuario, RendimientoAlimento, Producto
from src.services.auth import hash_password


async def get_token(client, email: str, password: str) -> str:
    response = await client.post("/auth/login", data={
        "username": email,
        "password": password
    })
    return response.json()["access_token"]

async def test_crear_rendimiento_producto_ajeno(client, db_session):
    manager_a = Usuario(
        email="manager_a@test.com",
        hashed_pwd=hash_password("1234"),
        rol="manager"
    )
    db_session.add(manager_a)
    await db_session.commit()
    await db_session.refresh(manager_a)

    producto = Producto(
        nombre="producto_test",
        cantidad=5.0,
        unidad="kg",
        costo_unitario=1.0,
        reposicion=0.0,
        created_by_id=manager_a.id
    )

    db_session.add(producto)
    await db_session.commit()
    await db_session.refresh(producto)

    manager_b = Usuario(
        email="manager_b@test.com",
        hashed_pwd=hash_password("1234"),
        rol="manager"
    )
    db_session.add(manager_b)
    await db_session.commit()
    await db_session.refresh(manager_b)

    token = await get_token(client, "manager_b@test.com", "1234")
    response = await client.post("/rendimientos/", json={
        "producto_id": producto.id,
        "nombre_trabajado": "nombre_trabajado_test",
        "porcentaje_rendimiento": 0.3,
        "reposicion_trabajado": 5.0
    }, headers={"Authorization": f"Bearer {token}"})
    assert response.status_code == 403
    
async def test_procesar_stock_insuficiente(client, db_session):
    manager_c = Usuario(
        email="manager_c@test.com",
        hashed_pwd=hash_password("1234"),
        rol="manager"
    )
    db_session.add(manager_c)
    await db_session.commit()
    await db_session.refresh(manager_c)

    producto = Producto(
        nombre="producto_test",
        cantidad=5.0,
        unidad="kg",
        costo_unitario=1.0,
        reposicion=0.0,
        created_by_id=manager_c.id
    )
    db_session.add(producto)
    await db_session.commit()
    await db_session.refresh(producto)

    token = await get_token(client, "manager_c@test.com", "1234")
    response = await client.post("/rendimientos/", json={
        "producto_id": producto.id,
        "nombre_trabajado": "nombre_trabajado_test",
        "porcentaje_rendimiento": 0.3,
        "reposicion_trabajado": 10.0
    }, headers={"Authorization": f"Bearer {token}"})
    assert response.status_code == 201

    rendimiento_id = response.json()["id"]
    response2 = await client.post(f"/rendimientos/{rendimiento_id}/procesar", json={"cantidad_bruta": 40.0}, headers={"Authorization": f"Bearer {token}"})
    assert response2.status_code == 400

async def test_crear_rendimiento_exitoso(client, db_session):
    manager_d = Usuario(
        email="manager_d@test.com",
        hashed_pwd=hash_password("1234"),
        rol="manager"
    )
    db_session.add(manager_d)
    await db_session.commit()
    await db_session.refresh(manager_d)

    producto = Producto(
        nombre="producto_test",
        cantidad=5.0,
        unidad="kg",
        costo_unitario=1.0,
        reposicion=0.0,
        created_by_id=manager_d.id
    )
    db_session.add(producto)
    await db_session.commit()
    await db_session.refresh(producto)

    token = await get_token(client, "manager_d@test.com", "1234")
    response = await client.post("/rendimientos/", json={
        "producto_id": producto.id,
        "nombre_trabajado": "nombre_trabajado_test",
        "porcentaje_rendimiento": 0.3,
        "reposicion_trabajado": 5.0
    }, headers={"Authorization": f"Bearer {token}"})
    assert response.status_code == 201
    data = response.json()
    assert data["producto_id"] == producto.id
    assert data["porcentaje_rendimiento"] == pytest.approx(0.3)

async def test_procesar_stock_exitoso(client, db_session):
    manager_e = Usuario(
        email="manager_e@test.com",
        hashed_pwd=hash_password("1234"),
        rol="manager"
    )
    db_session.add(manager_e)
    await db_session.commit()
    await db_session.refresh(manager_e)

    producto = Producto(
        nombre="producto_test",
        cantidad=1000.0,
        unidad="kg",
        costo_unitario=1.0,
        reposicion=0.0,
        created_by_id=manager_e.id
    )
    db_session.add(producto)
    await db_session.commit()
    await db_session.refresh(producto)

    token = await get_token(client, "manager_e@test.com", "1234")
    response = await client.post("/rendimientos/", json={
        "producto_id": producto.id,
        "nombre_trabajado": "nombre_trabajado_test",
        "porcentaje_rendimiento": 0.5,
        "reposicion_trabajado": 10.0
    }, headers={"Authorization": f"Bearer {token}"})
    assert response.status_code == 201
    data = response.json()
    assert data["producto_id"] == producto.id
    assert data["porcentaje_rendimiento"] == pytest.approx(0.5)

    rendimiento_id = data["id"]
    response2 = await client.post(f"/rendimientos/{rendimiento_id}/procesar", json={"cantidad_bruta": 100.0}, headers={"Authorization": f"Bearer {token}"})
    assert response2.status_code == 200
    data2 = response2.json()
    assert data2["stock_trabajado"] == pytest.approx(50.0)  # 100 * 0.5
    
    
