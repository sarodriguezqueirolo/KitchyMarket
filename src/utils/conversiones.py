"""
Módulo centralizado de conversión de unidades para el sistema de inventario gastronómico.

Principio de diseño:
  - Todo el stock se almacena en la UNIDAD BASE del producto (ej: kg, l).
  - Las recetas pueden especificar cantidades en UNIDADES DERIVADAS (ej: g, ml).
  - Este módulo convierte siempre hacia la unidad base antes de descontar stock.
  - Se utiliza Decimal para evitar errores de precisión de punto flotante.

Tabla de conversiones soportadas:
  Masa:     g  ↔ kg  |  oz ↔ g  |  oz ↔ kg
  Volumen:  ml ↔ l
  Sin conv: und (unidades sin equivalencia)
"""

from typing import Optional, Union
from decimal import Decimal, ROUND_HALF_UP


# ─── CONFIGURACIÓN DE PRECISIÓN ──────────────────────────────────────────────
# Define cuántos decimales se mantienen para cada unidad
_PRECISION_UNITARIA = {
    "kg": 3,   # 1.234 kg (precisión de gramo)
    "l": 3,    # 1.234 l  (precisión de mililitro)
    "g": 0,    # 500 g    (entero)
    "ml": 0,   # 250 ml   (entero)
    "und": 0,  # 3 und    (entero)
    "oz": 4,   # 1.2345 oz
}


def precision_unidad(unidad: str) -> int:
    """Devuelve la precisión decimal de una unidad (para ROUND() en SQL atómico)."""
    u = unidad.strip().lower()
    return _PRECISION_UNITARIA.get(u, 2)


def normalizar_cantidad(cantidad: Union[float, Decimal, str], unidad: str) -> Decimal:
    """
    Redondea una cantidad según las reglas de negocio de su unidad.
    
    Ejemplos:
        1.23456 kg -> 1.235 kg
        500.7 g    -> 501 g
    """
    if cantidad is None:
        return Decimal("0")
    
    u = unidad.strip().lower()
    decimales = _PRECISION_UNITARIA.get(u, 2) # Por defecto 2 si no se conoce
    
    # Crear el exponente para el redondeo (ej: 3 -> "0.001")
    if decimales > 0:
        exp = Decimal("10") ** -decimales
    else:
        exp = Decimal("1")
        
    return Decimal(str(cantidad)).quantize(exp, rounding=ROUND_HALF_UP)


# ─── MAPA DE FACTORES DE CONVERSIÓN ─────────────────────────────────────────
# Estructura: (unidad_origen, unidad_destino) → factor_multiplicador

_FACTORES: dict[tuple[str, str], Decimal] = {
    # Masa: gramos ↔ kilogramos
    ("g", "kg"): Decimal("0.001"),
    ("kg", "g"): Decimal("1000"),

    # Masa: onzas ↔ gramos / kilogramos
    ("oz", "g"): Decimal("28.3495"),
    ("g", "oz"): Decimal("1") / Decimal("28.3495"),
    ("oz", "kg"): Decimal("0.0283495"),
    ("kg", "oz"): Decimal("1") / Decimal("0.0283495"),

    # Volumen: mililitros ↔ litros
    ("ml", "l"): Decimal("0.001"),
    ("l", "ml"): Decimal("1000"),

    # Gramos ↔ Mililitros (equivalencia aproximada para líquidos de densidad 1)
    ("ml", "g"): Decimal("1"),
    ("g", "ml"): Decimal("1"),
}

# Unidades que pertenecen a cada familia para validación
_FAMILIA_MASA    = {"kg", "g", "oz"}
_FAMILIA_VOLUMEN = {"l", "ml"}
_FAMILIA_UNIDAD  = {"und"}


def convertir_a_base(
    cantidad: Union[float, Decimal, str],
    unidad_origen: Optional[str],
    unidad_base: str,
) -> Decimal:
    """
    Convierte una cantidad desde la unidad de receta a la unidad base del producto
    y devuelve el resultado normalizado según la unidad base.

    Returns:
        La cantidad convertida y normalizada como Decimal.
    """
    val_decimal = Decimal(str(cantidad)) if cantidad is not None else Decimal("0")

    # Sin conversión si la unidad origen no está definida o es igual a la base
    if not unidad_origen or unidad_origen.strip() == unidad_base.strip():
        return normalizar_cantidad(val_decimal, unidad_base)

    origen = unidad_origen.strip().lower()
    base   = unidad_base.strip().lower()

    # Buscar factor directo en el mapa
    factor = _FACTORES.get((origen, base))
    if factor is not None:
        return normalizar_cantidad(val_decimal * factor, base)

    # Validar compatibilidad de familia antes de lanzar error descriptivo
    familia_origen = _get_familia(origen)
    familia_base   = _get_familia(base)

    if familia_origen and familia_base and familia_origen != familia_base:
        raise ValueError(
            f"Conversión incompatible: '{unidad_origen}' (familia {familia_origen}) "
            f"no puede convertirse a '{unidad_base}' (familia {familia_base})."
        )

    raise ValueError(
        f"No existe conversión definida de '{unidad_origen}' a '{unidad_base}'."
    )


def _get_familia(unidad: str) -> Optional[str]:
    """Retorna la familia a la que pertenece una unidad para validación cruzada."""
    if unidad in _FAMILIA_MASA:
        return "masa"
    if unidad in _FAMILIA_VOLUMEN:
        return "volumen"
    if unidad in _FAMILIA_UNIDAD:
        return "unidad"
    return None


def unidades_compatibles(unidad_a: str, unidad_b: str) -> bool:
    """Verifica si dos unidades son compatibles (misma familia o idénticas)."""
    if unidad_a == unidad_b:
        return True
    familia_a = _get_familia(unidad_a.strip().lower())
    familia_b = _get_familia(unidad_b.strip().lower())
    return familia_a is not None and familia_a == familia_b


# ─── CONSTANTES EXPORTADAS ───────────────────────────────────────────────────
UNIDADES_DISPONIBLES = ["kg", "g", "oz", "l", "ml", "und"]
