import pytest
from sqlalchemy import select

from src.db.models import Producto, Plato, PlatoIngrediente, RendimientoAlimento


async def _crear_producto(db, cantidad=10.0, unidad="kg"):
    producto = Producto(
        nombre="Tomate",
        cantidad=cantidad,
        unidad=unidad,
        reposicion=0.0,
        costo_unitario=1.0,
        esta_activo=False,
    )
    db.add(producto)
    await db.commit()
    await db.refresh(producto)
    return producto


async def _crear_plato_simple(db, producto, cantidad_receta=2.0, unidad_receta=None):
    plato = Plato(nombre="Ensalada", precio_venta=5.0)
    db.add(plato)
    await db.flush()
    ing = PlatoIngrediente(
        plato_id=plato.id,
        producto_id=producto.id,
        cantidad=cantidad_receta,
        unidad_receta=unidad_receta,
    )
    db.add(ing)
    await db.commit()
    await db.refresh(plato)
    return plato


async def _crear_plato_con_rendimiento(db, producto, rendimiento, cantidad_receta=2.0):
    plato = Plato(nombre="Ensalada", precio_venta=5.0)
    db.add(plato)
    await db.flush()
    ing = PlatoIngrediente(
        plato_id=plato.id,
        producto_id=producto.id,
        rendimiento_id=rendimiento.id,
        cantidad=cantidad_receta,
        unidad_receta=None,
    )
    db.add(ing)
    await db.commit()
    await db.refresh(plato)
    return plato


async def _releer_cantidad(db, producto_id):
    res = await db.execute(select(Producto.cantidad).where(Producto.id == producto_id))
    return res.scalar_one()


async def _releer_stock_trabajado(db, rendimiento_id):
    res = await db.execute(
        select(RendimientoAlimento.stock_trabajado).where(RendimientoAlimento.id == rendimiento_id)
    )
    return res.scalar_one()


async def _crear_orden(client, auth_headers, plato_id, cantidad=1):
    return await client.post(
        "/ordenes/",
        json={"items": [{"plato_id": plato_id, "cantidad": cantidad}]},
        headers=auth_headers,
    )


class TestCrearOrden:
    async def test_crear_orden_stock_insuficiente(self, client, db_session, auth_headers):
        producto = await _crear_producto(db_session, cantidad=5.0)
        plato = await _crear_plato_simple(db_session, producto, cantidad_receta=8.0)

        response = await _crear_orden(client, auth_headers, plato.id)

        assert response.status_code == 400
        assert "Stock insuficiente de 'Tomate'." in response.json()["detail"]
        assert await _releer_cantidad(db_session, producto.id) == pytest.approx(5.0)

    async def test_crear_orden_descuenta_stock(self, client, db_session, auth_headers):
        producto = await _crear_producto(db_session, cantidad=5.0)
        plato = await _crear_plato_simple(db_session, producto, cantidad_receta=2.0)

        response = await _crear_orden(client, auth_headers, plato.id)

        assert response.status_code == 201
        assert await _releer_cantidad(db_session, producto.id) == pytest.approx(3.0)

    async def test_crear_orden_doble_no_negativo(self, client, db_session, auth_headers):
        producto = await _crear_producto(db_session, cantidad=5.0)
        plato = await _crear_plato_simple(db_session, producto, cantidad_receta=3.0)

        primera = await _crear_orden(client, auth_headers, plato.id)
        segunda = await _crear_orden(client, auth_headers, plato.id)

        assert primera.status_code == 201
        assert segunda.status_code == 400
        assert await _releer_cantidad(db_session, producto.id) == pytest.approx(2.0)

    async def test_crear_orden_stock_trabajado_insuficiente(
        self, client, db_session, auth_headers
    ):
        producto = await _crear_producto(db_session, cantidad=100.0)
        rendimiento = RendimientoAlimento(
            producto_id=producto.id,
            nombre_trabajado="Tomate pelado",
            porcentaje_rendimiento=0.75,
            stock_trabajado=5.0,
        )
        db_session.add(rendimiento)
        await db_session.commit()
        await db_session.refresh(rendimiento)
        plato = await _crear_plato_con_rendimiento(
            db_session, producto, rendimiento, cantidad_receta=8.0
        )

        response = await _crear_orden(client, auth_headers, plato.id)

        assert response.status_code == 400
        assert "Stock trabajado insuficiente de 'Tomate pelado'." in response.json()["detail"]
        assert await _releer_stock_trabajado(db_session, rendimiento.id) == pytest.approx(5.0)


class TestPagarOrden:
    async def test_pagar_orden_ok(self, client, db_session, auth_headers):
        producto = await _crear_producto(db_session, cantidad=10.0)
        plato = await _crear_plato_simple(db_session, producto, cantidad_receta=2.0)
        orden = await _crear_orden(client, auth_headers, plato.id)
        assert orden.status_code == 201
        orden_id = orden.json()["id"]

        response = await client.patch(f"/ordenes/{orden_id}/pagar", headers=auth_headers)

        assert response.status_code == 200
        assert response.json()["status"] == "paid"

    async def test_pagar_orden_doble(self, client, db_session, auth_headers):
        producto = await _crear_producto(db_session, cantidad=10.0)
        plato = await _crear_plato_simple(db_session, producto, cantidad_receta=2.0)
        orden = await _crear_orden(client, auth_headers, plato.id)
        orden_id = orden.json()["id"]

        primera = await client.patch(f"/ordenes/{orden_id}/pagar", headers=auth_headers)
        segunda = await client.patch(f"/ordenes/{orden_id}/pagar", headers=auth_headers)

        assert primera.status_code == 200
        assert segunda.status_code == 400
        assert segunda.json()["detail"] == "No se puede pagar una orden en estado paid"

    async def test_pagar_orden_cancelada(self, client, db_session, auth_headers):
        producto = await _crear_producto(db_session, cantidad=10.0)
        plato = await _crear_plato_simple(db_session, producto, cantidad_receta=2.0)
        orden = await _crear_orden(client, auth_headers, plato.id)
        orden_id = orden.json()["id"]

        cancelada = await client.patch(f"/ordenes/{orden_id}/cancelar", headers=auth_headers)
        pagada = await client.patch(f"/ordenes/{orden_id}/pagar", headers=auth_headers)

        assert cancelada.status_code == 200
        assert pagada.status_code == 400
        assert pagada.json()["detail"] == "No se puede pagar una orden en estado cancelled"


class TestCancelarOrden:
    async def test_cancelar_orden_devuelve_stock_una_vez(
        self, client, db_session, auth_headers
    ):
        producto = await _crear_producto(db_session, cantidad=10.0)
        plato = await _crear_plato_simple(db_session, producto, cantidad_receta=2.0)
        orden = await _crear_orden(client, auth_headers, plato.id)
        orden_id = orden.json()["id"]
        assert await _releer_cantidad(db_session, producto.id) == pytest.approx(8.0)

        primera = await client.patch(f"/ordenes/{orden_id}/cancelar", headers=auth_headers)
        assert primera.status_code == 200
        assert await _releer_cantidad(db_session, producto.id) == pytest.approx(10.0)

        segunda = await client.patch(f"/ordenes/{orden_id}/cancelar", headers=auth_headers)
        assert segunda.status_code == 400
        assert segunda.json()["detail"] == "La orden ya está cancelada"
        assert await _releer_cantidad(db_session, producto.id) == pytest.approx(10.0)

    async def test_cancelar_orden_pagada(self, client, db_session, auth_headers):
        producto = await _crear_producto(db_session, cantidad=10.0)
        plato = await _crear_plato_simple(db_session, producto, cantidad_receta=2.0)
        orden = await _crear_orden(client, auth_headers, plato.id)
        orden_id = orden.json()["id"]

        pagada = await client.patch(f"/ordenes/{orden_id}/pagar", headers=auth_headers)
        cancelada = await client.patch(f"/ordenes/{orden_id}/cancelar", headers=auth_headers)

        assert pagada.status_code == 200
        assert cancelada.status_code == 200
        assert cancelada.json()["status"] == "cancelled"
        assert await _releer_cantidad(db_session, producto.id) == pytest.approx(10.0)