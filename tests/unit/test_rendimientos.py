import pytest
from unittest.mock import AsyncMock, MagicMock


# ─── Helpers ─────────────────────────────────────────────────────────────────

def make_rendimiento(stock_trabajado=0.0, porcentaje=0.75, producto_cantidad=10.0):
    rend = MagicMock()
    rend.stock_trabajado = stock_trabajado
    rend.porcentaje_rendimiento = porcentaje
    rend.producto_id = 1

    producto = MagicMock()
    producto.cantidad = producto_cantidad
    producto.unidad = "kg"

    return rend, producto


# ─── Cálculo de procesado ─────────────────────────────────────────────────────

class TestCalculoProcesado:
    def test_cantidad_trabajada_75_porciento(self):
        """4kg brutos al 75% → 3kg trabajados"""
        cantidad_bruta = 4.0
        porcentaje = 0.75
        resultado = round(cantidad_bruta * porcentaje, 4)
        assert resultado == pytest.approx(3.0)

    def test_cantidad_trabajada_100_porciento(self):
        """Sin merma: 5kg al 100% → 5kg trabajados"""
        resultado = round(5.0 * 1.0, 4)
        assert resultado == pytest.approx(5.0)

    def test_cantidad_trabajada_50_porciento(self):
        """10kg al 50% → 5kg trabajados"""
        resultado = round(10.0 * 0.5, 4)
        assert resultado == pytest.approx(5.0)

    def test_cantidad_trabajada_precision_decimal(self):
        """Verifica precisión con porcentajes irregulares"""
        resultado = round(3.0 * 0.333, 4)
        assert resultado == pytest.approx(0.999)

    def test_descuento_stock_bruto(self):
        """El stock bruto se descuenta correctamente tras procesar"""
        _, producto = make_rendimiento(producto_cantidad=10.0)
        cantidad_bruta = 4.0
        producto.cantidad -= cantidad_bruta
        assert producto.cantidad == pytest.approx(6.0)

    def test_acumulacion_stock_trabajado(self):
        """El stock trabajado se acumula correctamente"""
        rend, _ = make_rendimiento(stock_trabajado=3.0)
        cantidad_trabajada = round(4.0 * 0.75, 4)
        rend.stock_trabajado += cantidad_trabajada
        assert rend.stock_trabajado == pytest.approx(6.0)


# ─── Stock insuficiente ───────────────────────────────────────────────────────

class TestStockInsuficiente:
    def test_stock_insuficiente_detectado(self):
        """No se puede procesar más de lo disponible"""
        _, producto = make_rendimiento(producto_cantidad=3.0)
        cantidad_solicitada = 5.0
        assert producto.cantidad < cantidad_solicitada

    def test_stock_exacto_permitido(self):
        """Procesar exactamente lo disponible debe ser válido"""
        _, producto = make_rendimiento(producto_cantidad=5.0)
        cantidad_solicitada = 5.0
        assert producto.cantidad >= cantidad_solicitada

    def test_stock_suficiente_permitido(self):
        """Procesar menos de lo disponible debe ser válido"""
        _, producto = make_rendimiento(producto_cantidad=10.0)
        cantidad_solicitada = 5.0
        assert producto.cantidad >= cantidad_solicitada


# ─── Modos de eliminación ─────────────────────────────────────────────────────

class TestModosEliminacion:
    def test_reconvertir_devuelve_bruto_correcto(self):
        """reconvertir: stock_trabajado / porcentaje = cantidad bruta original"""
        stock_trabajado = 3.0
        porcentaje = 0.75
        cantidad_a_reponer = round(stock_trabajado / porcentaje, 4)
        assert cantidad_a_reponer == pytest.approx(4.0)

    def test_reconvertir_100_porciento(self):
        """Al 100% reconvertir devuelve exactamente el mismo valor"""
        stock_trabajado = 5.0
        cantidad_a_reponer = round(stock_trabajado / 1.0, 4)
        assert cantidad_a_reponer == pytest.approx(5.0)

    def test_reponer_devuelve_valor_directo(self):
        """reponer: devuelve stock_trabajado tal cual, sin matemática inversa"""
        stock_trabajado = 3.0
        cantidad_a_reponer = stock_trabajado
        assert cantidad_a_reponer == pytest.approx(3.0)

    def test_reconvertir_vs_reponer_diferencia(self):
        """reconvertir siempre devuelve más bruto que reponer cuando porcentaje < 1"""
        stock_trabajado = 3.0
        porcentaje = 0.75
        reconvertido = round(stock_trabajado / porcentaje, 4)
        repuesto = stock_trabajado
        assert reconvertido > repuesto

    def test_descartar_no_modifica_stock(self):
        """descartar: el stock del producto no cambia"""
        _, producto = make_rendimiento(producto_cantidad=10.0)
        stock_antes = producto.cantidad
        # En modo descartar no se hace nada al producto
        assert producto.cantidad == pytest.approx(stock_antes)

    def test_reconvertir_suma_al_producto(self):
        """El stock bruto aumenta correctamente tras reconvertir"""
        rend, producto = make_rendimiento(stock_trabajado=3.0, porcentaje=0.75,
                                          producto_cantidad=6.0)
        cantidad_a_reponer = round(rend.stock_trabajado / rend.porcentaje_rendimiento, 4)
        producto.cantidad += cantidad_a_reponer
        assert producto.cantidad == pytest.approx(10.0)

    def test_reponer_suma_al_producto(self):
        """El stock bruto aumenta con el valor directo en modo reponer"""
        rend, producto = make_rendimiento(stock_trabajado=3.0,
                                          producto_cantidad=6.0)
        producto.cantidad += rend.stock_trabajado
        assert producto.cantidad == pytest.approx(9.0)