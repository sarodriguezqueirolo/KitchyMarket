import pytest
from sqlalchemy import select
from src.db.models import Usuario, RendimientoAlimento, Producto, Plato, PlatoIngrediente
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
    
async def test_eliminar_rendimiento_exitoso(client, db_session):
    manager_f = Usuario(
        email="manager_f@test.com",
        hashed_pwd=hash_password("1234"),
        rol="manager"
    )
    db_session.add(manager_f)
    await db_session.commit()
    await db_session.refresh(manager_f)

    producto = Producto(
        nombre="producto_test",
        cantidad=100.0,
        unidad="kg",
        costo_unitario=1.0,
        reposicion=0.0,
        created_by_id=manager_f.id
    )
    db_session.add(producto)
    await db_session.commit()
    await db_session.refresh(producto)

    token = await get_token(client, "manager_f@test.com", "1234")
    res = await client.post("/rendimientos/", json={
        "producto_id": producto.id,
        "nombre_trabajado": "trabajado_test",
        "porcentaje_rendimiento": 0.5,
        "reposicion_trabajado": 5.0
    }, headers={"Authorization": f"Bearer {token}"})
    assert res.status_code == 201
    rendimiento_id = res.json()["id"]

    res_delete = await client.delete(
        f"/rendimientos/{rendimiento_id}?modo=descartar",
        headers={"Authorization": f"Bearer {token}"}
    )
    assert res_delete.status_code == 204

    # Verificar que ya no existe en DB
    result = await db_session.execute(
        select(RendimientoAlimento).where(RendimientoAlimento.id == rendimiento_id)
    )
    assert result.scalar_one_or_none() is None


async def test_eliminar_rendimiento_ajeno(client, db_session):
    """Manager no puede eliminar rendimiento de otro manager."""
    manager_g = Usuario(
        email="manager_g@test.com",
        hashed_pwd=hash_password("1234"),
        rol="manager"
    )
    manager_h = Usuario(
        email="manager_h@test.com",
        hashed_pwd=hash_password("1234"),
        rol="manager"
    )
    db_session.add_all([manager_g, manager_h])
    await db_session.commit()
    await db_session.refresh(manager_g)
    await db_session.refresh(manager_h)

    producto = Producto(
        nombre="producto_test",
        cantidad=100.0,
        unidad="kg",
        costo_unitario=1.0,
        reposicion=0.0,
        created_by_id=manager_g.id
    )
    db_session.add(producto)
    await db_session.commit()
    await db_session.refresh(producto)

    token_g = await get_token(client, "manager_g@test.com", "1234")
    res = await client.post("/rendimientos/", json={
        "producto_id": producto.id,
        "nombre_trabajado": "trabajado_test",
        "porcentaje_rendimiento": 0.5,
        "reposicion_trabajado": 5.0
    }, headers={"Authorization": f"Bearer {token_g}"})
    assert res.status_code == 201
    rendimiento_id = res.json()["id"]

    # Manager H intenta eliminar rendimiento de Manager G
    token_h = await get_token(client, "manager_h@test.com", "1234")
    res_delete = await client.delete(
        f"/rendimientos/{rendimiento_id}?modo=descartar",
        headers={"Authorization": f"Bearer {token_h}"}
    )
    assert res_delete.status_code == 403


async def test_eliminar_rendimiento_no_existente(client, db_session):
    """Eliminar un rendimiento que no existe devuelve 404."""
    manager_i = Usuario(
        email="manager_i@test.com",
        hashed_pwd=hash_password("1234"),
        rol="manager"
    )
    db_session.add(manager_i)
    await db_session.commit()

    token = await get_token(client, "manager_i@test.com", "1234")
    res = await client.delete(
        "/rendimientos/99999?modo=descartar",
        headers={"Authorization": f"Bearer {token}"}
    )
    assert res.status_code == 404


async def test_eliminar_rendimiento_modo_reconvertir(client, db_session):
    """Al eliminar con modo=reconvertir, el stock bruto se repone correctamente."""
    manager_j = Usuario(
        email="manager_j@test.com",
        hashed_pwd=hash_password("1234"),
        rol="manager"
    )
    db_session.add(manager_j)
    await db_session.commit()
    await db_session.refresh(manager_j)

    producto = Producto(
        nombre="producto_test",
        cantidad=100.0,
        unidad="kg",
        costo_unitario=1.0,
        reposicion=0.0,
        created_by_id=manager_j.id
    )
    db_session.add(producto)
    await db_session.commit()
    await db_session.refresh(producto)

    token = await get_token(client, "manager_j@test.com", "1234")

    # Crear y procesar para tener stock_trabajado > 0
    res = await client.post("/rendimientos/", json={
        "producto_id": producto.id,
        "nombre_trabajado": "trabajado_test",
        "porcentaje_rendimiento": 0.5,
        "reposicion_trabajado": 5.0
    }, headers={"Authorization": f"Bearer {token}"})
    assert res.status_code == 201
    rendimiento_id = res.json()["id"]

    await client.post(
        f"/rendimientos/{rendimiento_id}/procesar",
        json={"cantidad_bruta": 10.0},
        headers={"Authorization": f"Bearer {token}"}
    )
    # Después de procesar: producto.cantidad = 90, stock_trabajado = 5

    res_delete = await client.delete(
        f"/rendimientos/{rendimiento_id}?modo=reconvertir",
        headers={"Authorization": f"Bearer {token}"}
    )
    assert res_delete.status_code == 204

    # Con reconvertir: stock_trabajado(5) / porcentaje(0.5) = 10 kg repuestos
    # producto.cantidad debería ser 90 + 10 = 100
    await db_session.refresh(producto)
    assert producto.cantidad == pytest.approx(100.0)


async def test_eliminar_rendimiento_modo_reponer(client, db_session):
    """Al eliminar con modo=reponer, se suma el stock_trabajado directamente."""
    manager_k = Usuario(
        email="manager_k@test.com",
        hashed_pwd=hash_password("1234"),
        rol="manager"
    )
    db_session.add(manager_k)
    await db_session.commit()
    await db_session.refresh(manager_k)

    producto = Producto(
        nombre="producto_test",
        cantidad=100.0,
        unidad="kg",
        costo_unitario=1.0,
        reposicion=0.0,
        created_by_id=manager_k.id
    )
    db_session.add(producto)
    await db_session.commit()
    await db_session.refresh(producto)

    token = await get_token(client, "manager_k@test.com", "1234")

    res = await client.post("/rendimientos/", json={
        "producto_id": producto.id,
        "nombre_trabajado": "trabajado_test",
        "porcentaje_rendimiento": 0.5,
        "reposicion_trabajado": 5.0
    }, headers={"Authorization": f"Bearer {token}"})
    assert res.status_code == 201
    rendimiento_id = res.json()["id"]

    await client.post(
        f"/rendimientos/{rendimiento_id}/procesar",
        json={"cantidad_bruta": 10.0},
        headers={"Authorization": f"Bearer {token}"}
    )
    # producto.cantidad = 90, stock_trabajado = 5

    res_delete = await client.delete(
        f"/rendimientos/{rendimiento_id}?modo=reponer",
        headers={"Authorization": f"Bearer {token}"}
    )
    assert res_delete.status_code == 204

    # Con reponer: se suma stock_trabajado(5) directo
    # producto.cantidad debería ser 90 + 5 = 95
    await db_session.refresh(producto)
    assert producto.cantidad == pytest.approx(95.0)


async def test_procesar_stock_exacto(client, db_session):
    """Procesar exactamente el stock disponible deja el bruto en 0."""
    manager_l = Usuario(
        email="manager_l@test.com",
        hashed_pwd=hash_password("1234"),
        rol="manager"
    )
    db_session.add(manager_l)
    await db_session.commit()
    await db_session.refresh(manager_l)

    producto = Producto(
        nombre="producto_test",
        cantidad=5.0,
        unidad="kg",
        costo_unitario=1.0,
        reposicion=0.0,
        created_by_id=manager_l.id
    )
    db_session.add(producto)
    await db_session.commit()
    await db_session.refresh(producto)

    token = await get_token(client, "manager_l@test.com", "1234")
    res = await client.post("/rendimientos/", json={
        "producto_id": producto.id,
        "nombre_trabajado": "trabajado_exacto",
        "porcentaje_rendimiento": 0.5,
        "reposicion_trabajado": 5.0
    }, headers={"Authorization": f"Bearer {token}"})
    assert res.status_code == 201
    rendimiento_id = res.json()["id"]

    response = await client.post(
        f"/rendimientos/{rendimiento_id}/procesar",
        json={"cantidad_bruta": 5.0},
        headers={"Authorization": f"Bearer {token}"}
    )
    assert response.status_code == 200
    data = response.json()
    assert data["stock_trabajado"] == pytest.approx(2.5)  # 5 * 0.5

    await db_session.refresh(producto)
    assert producto.cantidad == pytest.approx(0.0)


async def test_procesar_doble_no_negativo(client, db_session):
    """Dos procesados consecutivos no pueden dejar el stock bruto en negativo."""
    manager_m = Usuario(
        email="manager_m@test.com",
        hashed_pwd=hash_password("1234"),
        rol="manager"
    )
    db_session.add(manager_m)
    await db_session.commit()
    await db_session.refresh(manager_m)

    producto = Producto(
        nombre="producto_test",
        cantidad=5.0,
        unidad="kg",
        costo_unitario=1.0,
        reposicion=0.0,
        created_by_id=manager_m.id
    )
    db_session.add(producto)
    await db_session.commit()
    await db_session.refresh(producto)

    token = await get_token(client, "manager_m@test.com", "1234")
    res = await client.post("/rendimientos/", json={
        "producto_id": producto.id,
        "nombre_trabajado": "trabajado_doble",
        "porcentaje_rendimiento": 0.5,
        "reposicion_trabajado": 5.0
    }, headers={"Authorization": f"Bearer {token}"})
    assert res.status_code == 201
    rendimiento_id = res.json()["id"]

    primero = await client.post(
        f"/rendimientos/{rendimiento_id}/procesar",
        json={"cantidad_bruta": 3.0},
        headers={"Authorization": f"Bearer {token}"}
    )
    assert primero.status_code == 200

    segundo = await client.post(
        f"/rendimientos/{rendimiento_id}/procesar",
        json={"cantidad_bruta": 3.0},
        headers={"Authorization": f"Bearer {token}"}
    )
    assert segundo.status_code == 400

    await db_session.refresh(producto)
    assert producto.cantidad == pytest.approx(2.0)


async def _crear_manager_y_rendimiento(client, db_session, email: str, producto_nombre: str):
    """Helper: crea un manager, un producto y un rendimiento; devuelve (token, rendimiento_id)."""
    manager = Usuario(
        email=email,
        hashed_pwd=hash_password("1234"),
        rol="manager"
    )
    db_session.add(manager)
    await db_session.commit()
    await db_session.refresh(manager)

    producto = Producto(
        nombre=producto_nombre,
        cantidad=100.0,
        unidad="kg",
        costo_unitario=1.0,
        reposicion=0.0,
        created_by_id=manager.id
    )
    db_session.add(producto)
    await db_session.commit()
    await db_session.refresh(producto)

    token = await get_token(client, email, "1234")
    res = await client.post("/rendimientos/", json={
        "producto_id": producto.id,
        "nombre_trabajado": "trabajado_test",
        "porcentaje_rendimiento": 0.5,
        "reposicion_trabajado": 5.0
    }, headers={"Authorization": f"Bearer {token}"})
    assert res.status_code == 201
    return token, res.json()["id"], manager.id, producto.id


async def _crear_plato_con_rendimiento(db_session, manager_id, producto_id, rendimiento_id, nombre: str, activo: bool):
    """Helper: crea un plato (activo o inactivo) cuyo ingrediente usa el rendimiento."""
    plato = Plato(
        nombre=nombre,
        precio_venta=10.0,
        esta_activo=activo,
        created_by_id=manager_id
    )
    db_session.add(plato)
    await db_session.commit()
    await db_session.refresh(plato)

    db_session.add(PlatoIngrediente(
        plato_id=plato.id,
        producto_id=producto_id,
        rendimiento_id=rendimiento_id,
        cantidad=1.0
    ))
    await db_session.commit()
    return plato


async def test_impacto_detecta_platos_activos(client, db_session):
    """El endpoint de impacto detecta un plato activo que usa el rendimiento."""
    token, rendimiento_id, manager_id, producto_id = await _crear_manager_y_rendimiento(
        client, db_session, "impacto_activo@test.com", "producto_impacto_activo"
    )
    await _crear_plato_con_rendimiento(
        db_session, manager_id, producto_id, rendimiento_id, "Plato activo", activo=True
    )

    response = await client.get(
        f"/rendimientos/{rendimiento_id}/impacto",
        headers={"Authorization": f"Bearer {token}"}
    )
    assert response.status_code == 200
    data = response.json()
    assert data["tiene_impacto"] is True
    nombres = [p["nombre"] for p in data["platos_afectados"]]
    assert "Plato activo" in nombres


async def test_impacto_detecta_platos_inactivos(client, db_session):
    """Un rendimiento usado por un plato INACTIVO no se puede eliminar: el impacto debe detectarlo."""
    token, rendimiento_id, manager_id, producto_id = await _crear_manager_y_rendimiento(
        client, db_session, "impacto_inactivo@test.com", "producto_impacto_inactivo"
    )
    await _crear_plato_con_rendimiento(
        db_session, manager_id, producto_id, rendimiento_id, "Plato inactivo", activo=False
    )

    response = await client.get(
        f"/rendimientos/{rendimiento_id}/impacto",
        headers={"Authorization": f"Bearer {token}"}
    )
    assert response.status_code == 200
    data = response.json()
    assert data["tiene_impacto"] is True
    nombres = [p["nombre"] for p in data["platos_afectados"]]
    assert "Plato inactivo" in nombres


async def test_eliminar_rendimiento_usado_en_receta_bloqueado(client, db_session):
    """No se puede eliminar un rendimiento usado por un plato ACTIVO (check explícito → 409)."""
    token, rendimiento_id, manager_id, producto_id = await _crear_manager_y_rendimiento(
        client, db_session, "bloqueado_activo@test.com", "producto_bloqueado_activo"
    )
    await _crear_plato_con_rendimiento(
        db_session, manager_id, producto_id, rendimiento_id, "Plato que bloquea", activo=True
    )

    res_delete = await client.delete(
        f"/rendimientos/{rendimiento_id}?modo=descartar",
        headers={"Authorization": f"Bearer {token}"}
    )
    assert res_delete.status_code == 409

    # El rendimiento sigue existiendo en DB
    result = await db_session.execute(
        select(RendimientoAlimento).where(RendimientoAlimento.id == rendimiento_id)
    )
    assert result.scalar_one_or_none() is not None

    # El PlatoIngrediente conserva su rendimiento_id (no fue anulado a NULL)
    pi_result = await db_session.execute(
        select(PlatoIngrediente).where(PlatoIngrediente.rendimiento_id == rendimiento_id)
    )
    assert pi_result.scalar_one_or_none() is not None


async def test_eliminar_rendimiento_usado_en_receta_inactiva_bloqueado(client, db_session):
    """No se puede eliminar un rendimiento usado por un plato INACTIVO (check explícito → 409)."""
    token, rendimiento_id, manager_id, producto_id = await _crear_manager_y_rendimiento(
        client, db_session, "bloqueado_inactivo@test.com", "producto_bloqueado_inactivo"
    )
    await _crear_plato_con_rendimiento(
        db_session, manager_id, producto_id, rendimiento_id, "Plato inactivo que bloquea", activo=False
    )

    res_delete = await client.delete(
        f"/rendimientos/{rendimiento_id}?modo=descartar",
        headers={"Authorization": f"Bearer {token}"}
    )
    assert res_delete.status_code == 409

    # El rendimiento sigue existiendo en DB
    result = await db_session.execute(
        select(RendimientoAlimento).where(RendimientoAlimento.id == rendimiento_id)
    )
    assert result.scalar_one_or_none() is not None
