import structlog
from fastapi import APIRouter, Depends, HTTPException, status as http_status
from sqlalchemy import select, func
from sqlalchemy.orm import selectinload

from src.db.connection import SessionDep, get_current_user, RoleChecker
from src.db.models import Orden, Plato, PlatoIngrediente, Producto, OrdenDetalle, Usuario
from src.schemas.schemas import OrdenCreate, OrdenOut, OrdenUpdate
from src.utils.conversiones import convertir_a_base
from typing import List, Optional, Annotated
from decimal import Decimal
from datetime import date
from src.services.stock import StockService

logger = structlog.get_logger()

router = APIRouter(
    prefix="/ordenes",
    tags=["Órdenes"]
)

# ─────────────────────────────────────────────────────────────
# HELPERS
# ─────────────────────────────────────────────────────────────

async def _cargar_orden_completa(orden_id: int, db: SessionDep) -> Orden:
    res = await db.execute(
        select(Orden)
        .options(selectinload(Orden.items).selectinload(OrdenDetalle.plato))
        .where(Orden.id == orden_id)
    )
    orden = res.scalar_one_or_none()
    if not orden:
        raise HTTPException(status_code=http_status.HTTP_404_NOT_FOUND, detail="Orden no encontrada")
    return orden


async def _obtener_plato(db, plato_id: int):
    res = await db.execute(
        select(Plato)
        .options(
            selectinload(Plato.ingredientes)
            .selectinload(PlatoIngrediente.producto)
        )
        .where(Plato.id == plato_id)
    )
    plato = res.scalar_one_or_none()
    if not plato:
        raise HTTPException(status_code=http_status.HTTP_404_NOT_FOUND, detail="Plato no existe")
    return plato


def _procesar_ingredientes(plato, item, acumulador):
    for receta in plato.ingredientes:
        producto = receta.producto

        cantidad_base = convertir_a_base(
            cantidad=receta.cantidad,
            unidad_origen=receta.unidad_receta,
            unidad_base=producto.unidad
        )

        total = cantidad_base * Decimal(str(item.cantidad))

        if producto.id not in acumulador:
            acumulador[producto.id] = [producto, Decimal("0")]

        acumulador[producto.id][1] += total


def _crear_detalle(item, plato):
    return OrdenDetalle(
        plato_id=item.plato_id,
        cantidad=item.cantidad,
        precio_unitario=plato.precio_venta
    )


def _validar_stock(acumulador):
    for _, (producto, cantidad) in acumulador.items():
        if Decimal(str(producto.cantidad)) < cantidad:
            raise HTTPException(
                status_code=http_status.HTTP_400_BAD_REQUEST,
                detail=f"Stock insuficiente de '{producto.nombre}'."
            )


async def _aplicar_stock(db, acumulador):
    for _, (producto, cantidad) in acumulador.items():
        await StockService.actualizar_stock(
            db,
            producto,
            -cantidad,
            razon="Reserva Orden New"
        )


def _aplicar_filtros_orden(query, status=None, fecha_inicio=None, fecha_fin=None):
    if status:
        query = query.where(Orden.status == status)
    if fecha_inicio:
        query = query.where(func.date(Orden.creado_en) >= fecha_inicio)
    if fecha_fin:
        query = query.where(func.date(Orden.creado_en) <= fecha_fin)
    return query


# ─────────────────────────────────────────────────────────────
# ENDPOINTS
# ─────────────────────────────────────────────────────────────

@router.get("/", response_model=List[OrdenOut])
async def listar_ordenes(
    db: SessionDep,
    user: Annotated[Usuario, Depends(get_current_user)],
    status: Optional[str] = None,
    fecha_inicio: Optional[date] = None,
    fecha_fin: Optional[date] = None
):
    query = select(Orden).options(selectinload(Orden.items).selectinload(OrdenDetalle.plato))
    query = _aplicar_filtros_orden(query, status, fecha_inicio, fecha_fin)

    result = await db.execute(query.order_by(Orden.creado_en.desc()))
    return result.scalars().all()


@router.post("/", response_model=OrdenOut, status_code=http_status.HTTP_201_CREATED)
async def crear_orden(
    data: OrdenCreate,
    db: SessionDep,
    user: Annotated[Usuario, Depends(get_current_user)]
):
    if not data.items:
        raise HTTPException(
            status_code=http_status.HTTP_400_BAD_REQUEST,
            detail="La orden debe contener al menos un plato"
        )

    acumulador = {}
    detalles = []

    for item in data.items:
        plato = await _obtener_plato(db, item.plato_id)

        _procesar_ingredientes(plato, item, acumulador)
        detalles.append(_crear_detalle(item, plato))

    _validar_stock(acumulador)
    await _aplicar_stock(db, acumulador)

    total = sum(d.cantidad * d.precio_unitario for d in detalles)

    orden = Orden(status="pending", total=total)
    orden.items = detalles

    db.add(orden)
    await db.commit()
    await db.refresh(orden)

    logger.info(
        "order_created",
        order_id=orden.id,
        total=float(total),
        items=len(detalles),
        user=user.email
    )

    return await _cargar_orden_completa(orden.id, db)