import pytest
from decimal import Decimal
from src.utils.conversiones import normalizar_cantidad


class TestNormalizarCantidad:
    def test_normalizar_cantidad_float(self):
        result = normalizar_cantidad(1.23456, "kg")
        assert result == Decimal("1.235")

    def test_normalizar_cantidad_decimal(self):
        result = normalizar_cantidad(Decimal("1.23456"), "kg")
        assert result == Decimal("1.235")

    def test_normalizar_cantidad_string(self):
        result = normalizar_cantidad("1.23456", "kg")
        assert result == Decimal("1.235")

    def test_normalizar_cantidad_none(self):
        result = normalizar_cantidad(None, "kg")
        assert result == Decimal("0")

    def test_normalizar_cantidad_cero(self):
        result = normalizar_cantidad(0, "kg")
        assert result == Decimal("0")

    def test_normalizar_cantidad_negativo(self):
        result = normalizar_cantidad(-5.5, "kg")
        assert result == Decimal("-5.5")

    def test_normalizar_cantidad_gramos(self):
        result = normalizar_cantidad(500.7, "g")
        assert result == Decimal("501")

    def test_normalizar_cantidad_unidad_desconocida(self):
        result = normalizar_cantidad(1.234, "unidad_rara")
        assert result == Decimal("1.23")

    def test_normalizar_cantidad_redondeo_half_up_borde_kg(self):
        assert normalizar_cantidad(1.2345, "kg") == Decimal("1.235")
        assert normalizar_cantidad(1.2344, "kg") == Decimal("1.234")
        assert normalizar_cantidad(1.23451, "kg") == Decimal("1.235")

    def test_normalizar_cantidad_redondeo_half_up_gramos(self):
        assert normalizar_cantidad(500.4, "g") == Decimal("500")
        assert normalizar_cantidad(500.5, "g") == Decimal("501")
        assert normalizar_cantidad(500.9, "g") == Decimal("501")

    def test_normalizar_cantidad_none_explicito(self):
        result = normalizar_cantidad(None, "kg")
        assert result == Decimal("0")
        result = normalizar_cantidad(None, "g")
        assert result == Decimal("0")

    def test_normalizar_unidad_cero_decimales(self):
        result = normalizar_cantidad(5, "und")
        assert result == Decimal("5")

    def test_normalizar_decimales_exacto_1(self):
        result = normalizar_cantidad(1.234, "kg")
        assert result == Decimal("1.234")
        result = normalizar_cantidad(1.235, "kg")
        assert result == Decimal("1.235")


class TestConvertirABase:
    def test_convertir_kg_a_g(self):
        from src.utils.conversiones import convertir_a_base
        result = convertir_a_base(1, "kg", "g")
        assert result == Decimal("1000")

    def test_convertir_g_a_kg(self):
        from src.utils.conversiones import convertir_a_base
        result = convertir_a_base(1000, "g", "kg")
        assert result == Decimal("1")

    def test_convertir_ml_a_l(self):
        from src.utils.conversiones import convertir_a_base
        result = convertir_a_base(1000, "ml", "l")
        assert result == Decimal("1")

    def test_convertir_sin_conversion(self):
        from src.utils.conversiones import convertir_a_base
        result = convertir_a_base(5.5, None, "kg")
        assert result == Decimal("5.5")

    def test_convertir_misma_unidad(self):
        from src.utils.conversiones import convertir_a_base
        result = convertir_a_base(2.5, "kg", "kg")
        assert result == Decimal("2.5")

    def test_convertir_incompatible(self):
        from src.utils.conversiones import convertir_a_base
        with pytest.raises(ValueError) as exc_info:
            convertir_a_base(1, "kg", "l")
        assert "incompatible" in str(exc_info.value).lower() or "no existe" in str(exc_info.value).lower()

    def test_convertir_unidad_desconocida(self):
        from src.utils.conversiones import convertir_a_base
        with pytest.raises(ValueError):
            convertir_a_base(1, "xyz", "kg")

    def test_convertir_cantidad_none_a_base(self):
        from src.utils.conversiones import convertir_a_base
        result = convertir_a_base(None, "kg", "g")
        assert result == Decimal("0")


class TestUnidadesCompatibles:
    def test_mismas_unidades(self):
        from src.utils.conversiones import unidades_compatibles
        assert unidades_compatibles("kg", "kg") is True

    def test_misma_familia(self):
        from src.utils.conversiones import unidades_compatibles
        assert unidades_compatibles("kg", "g") is True
        assert unidades_compatibles("l", "ml") is True

    def test_diferentes_familias(self):
        from src.utils.conversiones import unidades_compatibles
        assert unidades_compatibles("kg", "l") is False

    def test_espacios_blancos(self):
        from src.utils.conversiones import unidades_compatibles
        assert unidades_compatibles(" kg", "kg") is True

    def test_unidades_desconocidas_retorna_false(self):
        from src.utils.conversiones import unidades_compatibles
        assert unidades_compatibles("xyz", "abc") is False

    def test_familia_unidad(self):
        from src.utils.conversiones import unidades_compatibles
        assert unidades_compatibles("und", "und") is True
        assert unidades_compatibles("und", "xyz") is False