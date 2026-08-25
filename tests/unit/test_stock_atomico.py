import pytest
from decimal import Decimal
from sqlalchemy import select

from src.db.models import Producto, RendimientoAlimento
from src.services.stock import StockService


async def _crear_producto(db, cantidad=10.0, unidad="kg", reposicion=0.0):
    producto = Producto(
        nombre="Tomate",
        cantidad=cantidad,
        unidad=unidad,
        reposicion=reposicion,
        costo_unitario=1.0,
        esta_activo=False,
    )
    db.add(producto)
    await db.commit()
    await db.refresh(producto)
    return producto


async def _crear_rendimiento(db, producto, stock_trabajado=0.0):
    rend = RendimientoAlimento(
        producto_id=producto.id,
        nombre_trabajado="Tomate pelado",
        porcentaje_rendimiento=0.75,
        stock_trabajado=stock_trabajado,
    )
    db.add(rend)
    await db.commit()
    await db.refresh(rend)
    return rend


async def _releer_cantidad(db, producto_id):
    res = await db.execute(select(Producto.cantidad).where(Producto.id == producto_id))
    return res.scalar_one()


async def _releer_stock_trabajado(db, rendimiento_id):
    res = await db.execute(
        select(RendimientoAlimento.stock_trabajado).where(RendimientoAlimento.id == rendimiento_id)
    )
    return res.scalar_one()


class TestDescontarStockAtomico:
    async def test_ok(self, db_atomico):
        producto = await _crear_producto(db_atomico, cantidad=10.0)
        ok = await StockService.descontar_stock_atomico(db_atomico, producto, Decimal("3"))
        assert ok is True
        assert await _releer_cantidad(db_atomico, producto.id) == pytest.approx(7.0)

    async def test_insuficiente(self, db_atomico):
        producto = await _crear_producto(db_atomico, cantidad=2.0)
        ok = await StockService.descontar_stock_atomico(db_atomico, producto, Decimal("3"))
        assert ok is False
        assert await _releer_cantidad(db_atomico, producto.id) == pytest.approx(2.0)

    async def test_exacto(self, db_atomico):
        producto = await _crear_producto(db_atomico, cantidad=3.0)
        ok = await StockService.descontar_stock_atomico(db_atomico, producto, Decimal("3"))
        assert ok is True
        assert await _releer_cantidad(db_atomico, producto.id) == pytest.approx(0.0)

    async def test_redondea_segun_unidad(self, db_atomico):
        producto = await _crear_producto(db_atomico, cantidad=1.2345, unidad="kg")
        ok = await StockService.descontar_stock_atomico(db_atomico, producto, Decimal("0.0001"))
        assert ok is True
        assert await _releer_cantidad(db_atomico, producto.id) == pytest.approx(1.234)


class TestDescontarStockTrabajadoAtomico:
    async def test_ok(self, db_atomico):
        producto = await _crear_producto(db_atomico, cantidad=10.0)
        rend = await _crear_rendimiento(db_atomico, producto, stock_trabajado=5.0)
        ok = await StockService.descontar_stock_trabajado_atomico(db_atomico, rend, Decimal("2"))
        assert ok is True
        assert await _releer_stock_trabajado(db_atomico, rend.id) == pytest.approx(3.0)

    async def test_insuficiente(self, db_atomico):
        producto = await _crear_producto(db_atomico, cantidad=10.0)
        rend = await _crear_rendimiento(db_atomico, producto, stock_trabajado=2.0)
        ok = await StockService.descontar_stock_trabajado_atomico(db_atomico, rend, Decimal("3"))
        assert ok is False
        assert await _releer_stock_trabajado(db_atomico, rend.id) == pytest.approx(2.0)

    async def test_exacto(self, db_atomico):
        producto = await _crear_producto(db_atomico, cantidad=10.0)
        rend = await _crear_rendimiento(db_atomico, producto, stock_trabajado=3.0)
        ok = await StockService.descontar_stock_trabajado_atomico(db_atomico, rend, Decimal("3"))
        assert ok is True
        assert await _releer_stock_trabajado(db_atomico, rend.id) == pytest.approx(0.0)


class TestIncrementarStockAtomico:
    async def test_incrementar_stock(self, db_atomico):
        producto = await _crear_producto(db_atomico, cantidad=10.0)
        await StockService.incrementar_stock_atomico(db_atomico, producto, Decimal("4"))
        assert await _releer_cantidad(db_atomico, producto.id) == pytest.approx(14.0)

    async def test_incrementar_stock_trabajado(self, db_atomico):
        producto = await _crear_producto(db_atomico, cantidad=10.0)
        rend = await _crear_rendimiento(db_atomico, producto, stock_trabajado=3.0)
        await StockService.incrementar_stock_trabajado_atomico(db_atomico, rend, Decimal("2.5"))
        assert await _releer_stock_trabajado(db_atomico, rend.id) == pytest.approx(5.5)