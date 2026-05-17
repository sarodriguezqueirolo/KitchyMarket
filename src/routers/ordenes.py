import structlog
from fastapi import APIRouter, Depends, HTTPException, status as http_status
from sqlalchemy import select, func
from sqlalchemy.orm import selectinload

from src.db.connection import SessionDep, get_current_user, RoleChecker
from src.db.models import Orden, Plato, PlatoIngrediente, Producto, OrdenDetalle, Usuario, RendimientoAlimento  # ← añadido
from src.schemas.schemas import OrdenCreate, OrdenOut, OrdenUpdate, ReportesOut
from src.utils.conversiones import convertir_a_base
from typing import List, Optional, Annotated, Dict, Any
from decimal import Decimal
from datetime import date
from src.services.stock import StockService

logger = structlog.get_logger()

router = APIRouter(
    prefix="/ordenes",
    tags=["Órdenes"]
)

# ─── HELPERS ─────────────────────────────────────────────────────────────────

async def _cargar_orden_completa(orden_id: int, db: SessionDep) -> Orden:
    res = await db.execute(
        select(Orden)
        .options(
            selectinload(Orden.items)
            .selectinload(OrdenDetalle.plato)
            .selectinload(Plato.grupo),  # ← agregar esto
            selectinload(Orden.items)
            .selectinload(OrdenDetalle.plato)
            .selectinload(Plato.ingredientes)
            .selectinload(PlatoIngrediente.producto),
            selectinload(Orden.items)
            .selectinload(OrdenDetalle.plato)
            .selectinload(Plato.ingredientes)
            .selectinload(PlatoIngrediente.rendimiento)
            .selectinload(RendimientoAlimento.producto)
        )
        .where(Orden.id == orden_id)
    )
    orden = res.scalar_one_or_none()
    if not orden:
        raise HTTPException(status_code=http_status.HTTP_404_NOT_FOUND, detail="Orden no encontrada")
    return orden


async def _obtener_plato(db, plato_id: int):
    """
    Carga el plato con sus ingredientes.
    """
    res = await db.execute(
        select(Plato)
        .options(
            selectinload(Plato.ingredientes)
            .selectinload(PlatoIngrediente.producto),
            selectinload(Plato.ingredientes)
            .selectinload(PlatoIngrediente.rendimiento)
            .selectinload(RendimientoAlimento.producto),
            selectinload(Plato.grupo)
        )
        .where(Plato.id == plato_id)
    )
    plato = res.scalar_one_or_none()
    if not plato:
        raise HTTPException(status_code=http_status.HTTP_404_NOT_FOUND, detail="Plato no existe")
    return plato


def _procesar_ingredientes(plato, item, acumulador_bruto, acumulador_trabajado):
    """
    Clasifica los ingredientes en dos acumuladores según usen producto bruto o trabajado.

    acumulador_bruto:    { producto_id:    [Producto,            Decimal(cantidad)] }
    acumulador_trabajado: { rendimiento_id: [RendimientoAlimento, Decimal(cantidad)] }
    """
    for receta in plato.ingredientes:

        # ── NUEVO: detectar rendimiento huérfano ─────────────────────────────
        if receta.rendimiento_id and not receta.rendimiento:
            raise HTTPException(
                status_code=http_status.HTTP_400_BAD_REQUEST,
                detail=(
                    f"El plato '{plato.nombre}' tiene un ingrediente con un rendimiento "
                    f"eliminado. Actualiza la receta antes de realizar la venta."
                )
            )

        # ── Ingrediente usa producto TRABAJADO (nuevo flujo) ──────────────────
        if receta.rendimiento_id and receta.rendimiento:
            rendimiento = receta.rendimiento
            cantidad_base = convertir_a_base(
                cantidad=receta.cantidad,
                unidad_origen=receta.unidad_receta,
                unidad_base=rendimiento.producto.unidad  # misma unidad que el bruto
            )
            total = cantidad_base * Decimal(str(item.cantidad))

            if rendimiento.id not in acumulador_trabajado:
                acumulador_trabajado[rendimiento.id] = [rendimiento, Decimal("0")]
            acumulador_trabajado[rendimiento.id][1] += total

        # ── Ingrediente usa producto BRUTO (flujo original, sin cambios) ──────
        else:
            producto = receta.producto
            cantidad_base = convertir_a_base(
                cantidad=receta.cantidad,
                unidad_origen=receta.unidad_receta,
                unidad_base=producto.unidad
            )
            total = cantidad_base * Decimal(str(item.cantidad))

            if producto.id not in acumulador_bruto:
                acumulador_bruto[producto.id] = [producto, Decimal("0")]
            acumulador_bruto[producto.id][1] += total


def _crear_detalle(item, plato):
    return OrdenDetalle(
        plato_id=item.plato_id,
        cantidad=item.cantidad,
        precio_unitario=plato.precio_venta
    )


def _validar_stock(acumulador_bruto, acumulador_trabajado):
    """Valida stock bruto Y trabajado antes de tocar nada."""
    for _, (producto, cantidad) in acumulador_bruto.items():
        if Decimal(str(producto.cantidad)) < cantidad:
            raise HTTPException(
                status_code=http_status.HTTP_400_BAD_REQUEST,
                detail=f"Stock insuficiente de '{producto.nombre}'."
            )

    for _, (rendimiento, cantidad) in acumulador_trabajado.items():
        if Decimal(str(rendimiento.stock_trabajado)) < cantidad:
            raise HTTPException(
                status_code=http_status.HTTP_400_BAD_REQUEST,
                detail=f"Stock trabajado insuficiente de '{rendimiento.nombre_trabajado}'."
            )


async def _aplicar_stock(db, acumulador_bruto, acumulador_trabajado):
    """Descuenta stock bruto Y trabajado."""
    for _, (producto, cantidad) in acumulador_bruto.items():
        await StockService.actualizar_stock(
            db, producto, -cantidad, razon="Reserva Orden New"
        )

    for _, (rendimiento, cantidad) in acumulador_trabajado.items():
        await StockService.descontar_stock_trabajado(
            db, rendimiento, -cantidad, razon="Reserva Orden New"
        )


def _aplicar_filtros_orden(query, status=None, fecha_inicio=None, fecha_fin=None):
    if status:
        query = query.where(Orden.status == status)
    if fecha_inicio:
        query = query.where(func.date(Orden.creado_en) >= fecha_inicio)
    if fecha_fin:
        query = query.where(func.date(Orden.creado_en) <= fecha_fin)
    return query


# ─── ENDPOINTS ───────────────────────────────────────────────────────────────

@router.get("/", response_model=List[OrdenOut])
async def listar_ordenes(
    db: SessionDep,
    user: Annotated[Usuario, Depends(get_current_user)],
    status: Optional[str] = None,
    fecha_inicio: Optional[date] = None,
    fecha_fin: Optional[date] = None,
    manager_id: Optional[int] = None,
    grupo_id: Optional[int] = None
):
    query = select(Orden).options(selectinload(Orden.items).selectinload(OrdenDetalle.plato).selectinload(Plato.grupo))
    query = _aplicar_filtros_orden(query, status, fecha_inicio, fecha_fin)

    if user.rol == "manager":
        cajeros_sub = select(Usuario.id).where(Usuario.manager_id == user.id)
        cajeros_res = await db.execute(cajeros_sub)
        ids_permitidos = [user.id] + list(cajeros_res.scalars().all())
        query = query.where(Orden.created_by_id.in_(ids_permitidos))
    elif user.rol == "cajero":
        query = query.where(Orden.created_by_id == user.id)
    elif user.rol == "admin" and manager_id is not None:
        cajeros_sub = select(Usuario.id).where(Usuario.manager_id == manager_id)
        cajeros_res = await db.execute(cajeros_sub)
        ids_permitidos = [manager_id] + list(cajeros_res.scalars().all())
        query = query.where(Orden.created_by_id.in_(ids_permitidos))

    # Filtro por grupo (unimos con el usuario creador)
    if grupo_id is not None:
        query = query.join(Usuario, Orden.created_by_id == Usuario.id).where(Usuario.grupo_id == grupo_id)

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

    acumulador_bruto = {}      # ← antes era solo "acumulador"
    acumulador_trabajado = {}  # ← NUEVO
    detalles = []

    for item in data.items:
        plato = await _obtener_plato(db, item.plato_id)

        if user.rol == "cajero" and user.grupo_id is not None:
            # Puede pedir platos de su grupo o platos globales (sin grupo)
            if plato.grupo_id is not None and plato.grupo_id != user.grupo_id:
                raise HTTPException(
                    status_code=http_status.HTTP_403_FORBIDDEN,
                    detail=f"El plato '{plato.nombre}' no pertenece a tu grupo"
                )

        _procesar_ingredientes(plato, item, acumulador_bruto, acumulador_trabajado)
        detalles.append(_crear_detalle(item, plato))

    _validar_stock(acumulador_bruto, acumulador_trabajado)
    await _aplicar_stock(db, acumulador_bruto, acumulador_trabajado)

    total = sum(d.cantidad * d.precio_unitario for d in detalles)

    orden = Orden(status="pending", total=total, created_by_id=user.id)
    orden.items = detalles

    db.add(orden)
    await db.commit()
    await db.refresh(orden)

    logger.info("order_created", order_id=orden.id, total=float(total), items=len(detalles), user=user.email)
    return await _cargar_orden_completa(orden.id, db)


@router.get("/reportes", response_model=ReportesOut)
async def obtener_reportes(
    db: SessionDep,
    user: Annotated[Usuario, Depends(get_current_user)],
    fecha_inicio: Optional[date] = None,
    fecha_fin: Optional[date] = None,
    manager_id: Optional[int] = None
):
    # Sin cambios — los reportes son de ventas, no de stock
    desde = fecha_inicio or date.today()
    hasta = fecha_fin or date.today()

    base_query = (
        select(
            func.date(Orden.creado_en).label("dia"),
            Plato.nombre.label("plato"),
            func.sum(OrdenDetalle.cantidad).label("unidades"),
            func.sum(OrdenDetalle.cantidad * OrdenDetalle.precio_unitario).label("ingresos")
        )
        .select_from(Orden)
        .join(OrdenDetalle, Orden.id == OrdenDetalle.orden_id)
        .join(Plato, OrdenDetalle.plato_id == Plato.id)
        .where(Orden.status == "paid")
        .where(func.date(Orden.creado_en) >= desde)
        .where(func.date(Orden.creado_en) <= hasta)
    )

    if user.rol == "manager":
        cajeros_sub = select(Usuario.id).where(Usuario.manager_id == user.id)
        cajeros_res = await db.execute(cajeros_sub)
        ids_permitidos = [user.id] + list(cajeros_res.scalars().all())
        base_query = base_query.where(Orden.created_by_id.in_(ids_permitidos))
    elif user.rol == "cajero":
        base_query = base_query.where(Orden.created_by_id == user.id)
    elif user.rol == "admin" and manager_id is not None:
        cajeros_sub = select(Usuario.id).where(Usuario.manager_id == manager_id)
        cajeros_res = await db.execute(cajeros_sub)
        ids_permitidos = [manager_id] + list(cajeros_res.scalars().all())
        base_query = base_query.where(Orden.created_by_id.in_(ids_permitidos))

    resultado = await db.execute(
        base_query
        .group_by(func.date(Orden.creado_en), Plato.nombre)
        .order_by(func.date(Orden.creado_en), Plato.nombre)
    )
    filas = resultado.all()

    if not filas:
        return ReportesOut(datos_grafico=[], resumen_platos=[], platos_disponibles=[])

    platos_set = set()
    dias_set = set()
    datos_platos: Dict[str, Dict[str, Any]] = {}

    for dia, plato_nombre, unidades, ingresos in filas:
        dia_str = str(dia)
        dias_set.add(dia_str)
        platos_set.add(plato_nombre)

        if plato_nombre not in datos_platos:
            datos_platos[plato_nombre] = {"dias": {}, "unidades": 0, "ingresos": 0.0}

        datos_platos[plato_nombre]["dias"][dia_str] = float(ingresos)
        datos_platos[plato_nombre]["unidades"] += int(unidades)
        datos_platos[plato_nombre]["ingresos"] += float(ingresos)

    platos_ordenados = sorted(platos_set)
    dias_ordenados = sorted(dias_set)

    datos_grafico = []
    for dia in dias_ordenados:
        punto = {"dia": dia, "total": 0.0}
        for plato in platos_ordenados:
            valor = datos_platos[plato]["dias"].get(dia, 0.0)
            punto[plato] = valor
            punto["total"] += valor
        datos_grafico.append(punto)

    resumen_platos = [
        {"plato": p, "unidades": datos_platos[p]["unidades"], "ingresos": datos_platos[p]["ingresos"]}
        for p in platos_ordenados
    ]

    return ReportesOut(
        datos_grafico=datos_grafico,
        resumen_platos=resumen_platos,
        platos_disponibles=platos_ordenados
    )


@router.patch("/{orden_id}/pagar", response_model=OrdenOut)
async def pagar_orden(
    orden_id: int,
    db: SessionDep,
    user: Annotated[Usuario, Depends(get_current_user)]
):
    orden = await _cargar_orden_completa(orden_id, db)
    if orden.status != "pending":
        raise HTTPException(
            status_code=http_status.HTTP_400_BAD_REQUEST,
            detail=f"No se puede pagar una orden en estado {orden.status}"
        )
    orden.status = "paid"
    await db.commit()
    logger.info("order_paid", order_id=orden.id, user=user.email)
    return await _cargar_orden_completa(orden.id, db)


@router.patch("/{orden_id}/cancelar", response_model=OrdenOut)
async def cancelar_orden(
    orden_id: int,
    db: SessionDep,
    user: Annotated[Usuario, Depends(get_current_user)]
):
    orden = await _cargar_orden_completa(orden_id, db)
    if orden.status == "cancelled":
        raise HTTPException(
            status_code=http_status.HTTP_400_BAD_REQUEST,
            detail="La orden ya está cancelada"
        )

    for item in orden.items:
        plato = await _obtener_plato(db, item.plato_id)
        for receta in plato.ingredientes:

            # ← CAMBIO: unidad_base correcta según tipo de ingrediente
            unidad_base = (
                receta.rendimiento.producto.unidad
                if receta.rendimiento_id and receta.rendimiento
                else receta.producto.unidad
            )

            cantidad_base = convertir_a_base(
                cantidad=receta.cantidad,
                unidad_origen=receta.unidad_receta,
                unidad_base=unidad_base  # ← antes era siempre receta.producto.unidad
            )
            total_devolver = cantidad_base * Decimal(str(item.cantidad))

            if receta.rendimiento_id and receta.rendimiento:
                await StockService.descontar_stock_trabajado(
                    db,
                    receta.rendimiento,
                    +total_devolver,
                    razon=f"Cancelación Orden {orden.id}"
                )
            else:
                await StockService.actualizar_stock(
                    db,
                    receta.producto,
                    +total_devolver,
                    razon=f"Cancelación Orden {orden.id}"
                )

    orden.status = "cancelled"
    await db.commit()
    logger.info("order_cancelled", order_id=orden.id, user=user.email)
    return await _cargar_orden_completa(orden.id, db)