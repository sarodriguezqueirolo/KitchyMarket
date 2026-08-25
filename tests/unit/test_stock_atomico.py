import pytest
from decimal import Decimal
from types import SimpleNamespace
from sqlalchemy import select
from sqlalchemy.dialects import postgresql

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


class TestCompilacionPostgreSQL:
    """Regresión: el SQL atómico debe castear a NUMERIC antes de round().

    PostgreSQL solo define round(numeric, integer); las columnas son Float
    (double precision). SQLite lo tolera por tipado dinámico, así que este
    defecto solo se detecta compilando con el dialecto PG."""

    class _FakeResult:
        rowcount = 1

    class _FakeSession:
        def __init__(self):
            self.sql = []

        async def execute(self, stmt):
            self.sql.append(str(stmt.compile(dialect=postgresql.dialect())))
            return TestCompilacionPostgreSQL._FakeResult()

        async def refresh(self, obj):
            pass

    @staticmethod
    def _fake_producto(**kwargs):
        base = dict(
            id=1, nombre="Tomate", cantidad=10.0, unidad="kg",
            reposicion=1.0, esta_activo=False, ultima_alerta=None,
        )
        base.update(kwargs)
        return SimpleNamespace(**base)

    @staticmethod
    def _fake_rendimiento(**kwargs):
        base = dict(
            id=1,
            producto=SimpleNamespace(unidad="kg"),
            stock_trabajado=10.0,
        )
        base.update(kwargs)
        return SimpleNamespace(**base)

    async def test_los_4_metodos_castean_a_numeric_en_pg(self):
        session = self._FakeSession()

        await StockService.descontar_stock_atomico(session, self._fake_producto(), Decimal("3"))
        await StockService.descontar_stock_trabajado_atomico(session, self._fake_rendimiento(), Decimal("3"))
        await StockService.incrementar_stock_atomico(session, self._fake_producto(), Decimal("3"))
        await StockService.incrementar_stock_trabajado_atomico(session, self._fake_rendimiento(), Decimal("3"))

        assert len(session.sql) == 4
        for sql in session.sql:
            assert "round(" in sql
            assert "CAST(" in sql
            assert "AS NUMERIC" in sql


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