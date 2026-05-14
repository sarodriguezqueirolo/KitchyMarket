import pytest
from datetime import datetime, timedelta
from decimal import Decimal
from unittest.mock import AsyncMock
from src.services.stock import StockService


class MockProducto:
    def __init__(self, nombre="Test", cantidad=10.0, unidad="kg",
                 reposicion=5.0, esta_activo=True, ultima_alerta=None):
        self.nombre = nombre
        self.cantidad = cantidad
        self.unidad = unidad
        self.reposicion = reposicion
        self.ultima_alerta = ultima_alerta
        self.esta_activo = esta_activo


class TestActualizarStock:
    @pytest.mark.asyncio
    async def test_actualizar_stock_positivo(self):
        producto = MockProducto(cantidad=10.0, unidad="kg", reposicion=5.0)
        db = AsyncMock()
        resultado = await StockService.actualizar_stock(db, producto, Decimal("5"), "Compra")
        assert resultado.cantidad == pytest.approx(15.0)

    @pytest.mark.asyncio
    async def test_actualizar_stock_negativo(self):
        producto = MockProducto(cantidad=10.0, unidad="kg", reposicion=5.0)
        db = AsyncMock()
        resultado = await StockService.actualizar_stock(db, producto, Decimal("-3"), "Venta")
        assert resultado.cantidad == pytest.approx(7.0)

    @pytest.mark.asyncio
    async def test_actualizar_stock_cero(self):
        producto = MockProducto(cantidad=10.0, unidad="kg", reposicion=5.0)
        db = AsyncMock()
        resultado = await StockService.actualizar_stock(db, producto, Decimal("0"), "Ajuste")
        assert resultado.cantidad == pytest.approx(10.0)

    @pytest.mark.asyncio
    async def test_actualizar_stock_unidad_gramos(self):
        producto = MockProducto(cantidad=500.0, unidad="g", reposicion=100.0)
        db = AsyncMock()
        resultado = await StockService.actualizar_stock(db, producto, Decimal("50"), "Compra")
        assert resultado.cantidad == pytest.approx(550.0)

    @pytest.mark.asyncio
    async def test_actualizar_stock_razon_default(self):
        producto = MockProducto(cantidad=10.0, unidad="kg", reposicion=5.0)
        db = AsyncMock()
        resultado = await StockService.actualizar_stock(db, producto, Decimal("2"))
        assert resultado.cantidad == pytest.approx(12.0)


class TestVerificarAlertaStock:
    @pytest.mark.asyncio
    async def test_producto_inactivo(self):
        producto = MockProducto(esta_activo=False, cantidad=1.0, reposicion=5.0)
        db = AsyncMock()
        await StockService.verificar_alerta_stock(db, producto)
        db.commit.assert_not_called()

    @pytest.mark.asyncio
    async def test_stock_ok(self):
        producto = MockProducto(cantidad=10.0, reposicion=5.0)
        db = AsyncMock()
        await StockService.verificar_alerta_stock(db, producto)
        db.commit.assert_not_called()

    @pytest.mark.asyncio
    async def test_stock_bajo_sin_ultima_alerta(self):
        producto = MockProducto(cantidad=2.0, reposicion=5.0, ultima_alerta=None)
        db = AsyncMock()
        await StockService.verificar_alerta_stock(db, producto)
        assert producto.ultima_alerta is not None
        db.flush.assert_called_once()

    @pytest.mark.asyncio
    async def test_stock_bajo_cooldown_activo(self):
        hace_12_horas = datetime.now() - timedelta(hours=12)
        producto = MockProducto(cantidad=2.0, reposicion=5.0, ultima_alerta=hace_12_horas)
        db = AsyncMock()
        await StockService.verificar_alerta_stock(db, producto)
        db.commit.assert_not_called()

    @pytest.mark.asyncio
    async def test_stock_bajo_cooldown_expired(self):
        hace_25_horas = datetime.now() - timedelta(hours=25)
        producto = MockProducto(cantidad=2.0, reposicion=5.0, ultima_alerta=hace_25_horas)
        db = AsyncMock()
        await StockService.verificar_alerta_stock(db, producto)
        assert producto.ultima_alerta is not None
        db.flush.assert_called_once()

    @pytest.mark.asyncio
    async def test_stock_igual_al_minimo(self):
        """Stock == reposicion debe disparar alerta (o no, según tu lógica)"""
        producto = MockProducto(cantidad=5.0, reposicion=5.0, ultima_alerta=None)
        db = AsyncMock()
        await StockService.verificar_alerta_stock(db, producto)
        assert producto.ultima_alerta is not None
        db.flush.assert_called_once()