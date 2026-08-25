import pytest
from sqlalchemy.exc import IntegrityError

from src.db.models import Producto, RendimientoAlimento


async def test_check_constraint_cantidad_no_negativa(db_session):
    """La DB rechaza stock negativo en productos (CHECK constraint)."""
    producto = Producto(
        nombre="Stock negativo",
        cantidad=-1.0,
        unidad="kg",
        reposicion=0.0,
        costo_unitario=1.0,
    )
    db_session.add(producto)
    with pytest.raises(IntegrityError):
        await db_session.commit()
    await db_session.rollback()


async def test_check_constraint_stock_trabajado_no_negativa(db_session):
    """La DB rechaza stock_trabajado negativo en rendimientos (CHECK constraint)."""
    producto = Producto(
        nombre="Producto base",
        cantidad=10.0,
        unidad="kg",
        reposicion=0.0,
        costo_unitario=1.0,
    )
    db_session.add(producto)
    await db_session.commit()
    await db_session.refresh(producto)

    rendimiento = RendimientoAlimento(
        producto_id=producto.id,
        nombre_trabajado="Trabajado negativo",
        porcentaje_rendimiento=0.75,
        stock_trabajado=-1.0,
    )
    db_session.add(rendimiento)
    with pytest.raises(IntegrityError):
        await db_session.commit()
    await db_session.rollback()