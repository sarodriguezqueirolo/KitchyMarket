import structlog
from fastapi import APIRouter, Depends, HTTPException, status as http_status
from sqlalchemy import select, func, and_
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

# ── Helpers ───────────────────────────────────────────────────────────────────

async def _cargar_orden_completa(orden_id: int, db: SessionDep) -> Orden:
    """Carga una orden con todos sus items y platos (eager loading)."""
    res = await db.execute(
        select(Orden)
        .options(selectinload(Orden.items).selectinload(OrdenDetalle.plato))
        .where(Orden.id == orden_id)
    )
    orden = res.scalar_one_or_none()
    if not orden:
        raise HTTPException(status_code=http_status.HTTP_404_NOT_FOUND, detail="Orden no encontrada")
    return orden


async def _calcular_stock_orden(orden: Orden, db: SessionDep) -> dict[int, tuple[Producto, Decimal]]:
    """
    Calcula el stock total a afectar por una orden, con conversión de unidades.
    """
    acumulador: dict[int, list] = {}

    for detalle in orden.items:
        res = await db.execute(
            select(Plato)
            .options(
                selectinload(Plato.ingredientes)
                .selectinload(PlatoIngrediente.producto)
            )
            .where(Plato.id == detalle.plato_id)
        )
        plato = res.scalar_one_or_none()
        if not plato:
            continue

        for receta_item in plato.ingredientes:
            producto = receta_item.producto
            try:
                cantidad_base = convertir_a_base(
                    cantidad=receta_item.cantidad,
                    unidad_origen=receta_item.unidad_receta,
                    unidad_base=producto.unidad
                )
            except ValueError as e:
                raise HTTPException(status_code=http_status.HTTP_400_BAD_REQUEST, detail=str(e))

            total = cantidad_base * Decimal(str(detalle.cantidad))
            if producto.id not in acumulador:
                acumulador[producto.id] = [producto, Decimal("0")]
            acumulador[producto.id][1] += total

    return acumulador


def _aplicar_filtros_orden(query, status=None, fecha_inicio=None, fecha_fin=None):
    """Aplica filtros de estado y rango de fechas a una consulta de Orden."""
    if status:
        query = query.where(Orden.status == status)
    if fecha_inicio:
        query = query.where(func.date(Orden.creado_en) >= fecha_inicio)
    if fecha_fin:
        query = query.where(func.date(Orden.creado_en) <= fecha_fin)
    return query


# ── Endpoints ─────────────────────────────────────────────────────────────────

@router.get("/", response_model=List[OrdenOut])
async def listar_ordenes(
    db: SessionDep, 
    user: Annotated[Usuario, Depends(get_current_user)],
    status: Optional[str] = None,
    fecha_inicio: Optional[date] = None,
    fecha_fin: Optional[date] = None
):
    """Retorna el historial de ventas, opcionalmente filtrado por estado y fechas."""
    query = select(Orden).options(selectinload(Orden.items).selectinload(OrdenDetalle.plato))
    query = _aplicar_filtros_orden(query, status, fecha_inicio, fecha_fin)

    resultado = await db.execute(query.order_by(Orden.creado_en.desc()))
    return resultado.scalars().all()


@router.post("/", response_model=OrdenOut, status_code=http_status.HTTP_201_CREATED)
async def crear_orden(
    data: OrdenCreate, 
    db: SessionDep, 
    user: Annotated[Usuario, Depends(get_current_user)]
):
    """Crea una orden en estado 'pending' y descuenta el stock como reserva."""
    if not data.items:
        raise HTTPException(
            status_code=http_status.HTTP_400_BAD_REQUEST,
            detail="La orden debe contener al menos un plato"
        )

    productos_a_descontar: dict[int, list] = {}
    detalles_orden = []

    for item in data.items:
        res = await db.execute(
            select(Plato)
            .options(
                selectinload(Plato.ingredientes)
                .selectinload(PlatoIngrediente.producto)
            )
            .where(Plato.id == item.plato_id)
        )
        plato = res.scalar_one_or_none()
        if not plato:
            raise HTTPException(
                status_code=http_status.HTTP_404_NOT_FOUND,
                detail=f"El plato con ID {item.plato_id} no existe"
            )

        for receta_item in plato.ingredientes:
            producto = receta_item.producto
            try:
                cantidad_base = convertir_a_base(
                    cantidad=receta_item.cantidad,
                    unidad_origen=receta_item.unidad_receta,
                    unidad_base=producto.unidad
                )
            except ValueError as e:
                raise HTTPException(status_code=http_status.HTTP_400_BAD_REQUEST,
                                    detail=f"Error de conversión en '{producto.nombre}': {e}")

            total = cantidad_base * Decimal(str(item.cantidad))
            if producto.id not in productos_a_descontar:
                productos_a_descontar[producto.id] = [producto, Decimal("0")]
            productos_a_descontar[producto.id][1] += total

            if Decimal(str(producto.cantidad)) < productos_a_descontar[producto.id][1]:
                raise HTTPException(
                    status_code=http_status.HTTP_400_BAD_REQUEST,
                    detail=f"Stock insuficiente de '{producto.nombre}'."
                )

        detalles_orden.append(OrdenDetalle(
            plato_id=item.plato_id, 
            cantidad=item.cantidad,
            precio_unitario=plato.precio_venta
        ))

    for prod_id, (producto, cantidad_total) in productos_a_descontar.items():
        await StockService.actualizar_stock(db, producto, -cantidad_total, razon=f"Reserva Orden New")

    total_orden = sum(d.cantidad * d.precio_unitario for d in detalles_orden)
    
    nueva_orden = Orden(status="pending", total=total_orden)
    nueva_orden.items = detalles_orden
    db.add(nueva_orden)
    await db.commit()
    await db.refresh(nueva_orden)

    logger.info("order_created", order_id=nueva_orden.id, total=float(total_orden), items_count=len(detalles_orden), user=user.email)

    return await _cargar_orden_completa(nueva_orden.id, db)


@router.patch("/{orden_id}/pagar", response_model=OrdenOut)
async def pagar_orden(
    orden_id: int, 
    db: SessionDep, 
    user: Annotated[Usuario, Depends(get_current_user)]
):
    """Marca una orden como 'paid'."""
    orden = await _cargar_orden_completa(orden_id, db)

    if orden.status == "paid":
        raise HTTPException(status_code=http_status.HTTP_400_BAD_REQUEST, detail="Ya pagada.")
    if orden.status == "cancelled":
        raise HTTPException(status_code=http_status.HTTP_400_BAD_REQUEST, detail="Cancelada.")

    orden.status = "paid"
    await db.commit()
    
    logger.info("order_paid", order_id=orden_id, user=user.email)
    
    return await _cargar_orden_completa(orden_id, db)


@router.patch("/{orden_id}/cancelar", response_model=OrdenOut)
async def cancelar_orden(
    orden_id: int, 
    db: SessionDep, 
    user: Annotated[Usuario, Depends(get_current_user)]
):
    """Cancela una orden y devuelve el stock."""
    orden = await _cargar_orden_completa(orden_id, db)

    if orden.status == "cancelled":
        raise HTTPException(status_code=http_status.HTTP_400_BAD_REQUEST, detail="Esta orden ya está cancelada.")

    acumulador = await _calcular_stock_orden(orden, db)
    for prod_id, (producto, cantidad_a_devolver) in acumulador.items():
        await StockService.actualizar_stock(db, producto, cantidad_a_devolver, razon=f"Cancelación {orden_id}")

    orden.status = "cancelled"
    await db.commit()
    
    logger.info("order_cancelled", order_id=orden_id, user=user.email)
    
    return await _cargar_orden_completa(orden_id, db)


@router.delete("/{orden_id}", status_code=http_status.HTTP_204_NO_CONTENT)
async def eliminar_orden(
    orden_id: int, 
    db: SessionDep, 
    user: Annotated[Usuario, Depends(get_current_user)]
):
    """Cancela una orden y devuelve stock (alias de cancelar)."""
    orden = await _cargar_orden_completa(orden_id, db)
    if orden.status == "cancelled":
        return

    acumulador = await _calcular_stock_orden(orden, db)
    for prod_id, (producto, cantidad_a_devolver) in acumulador.items():
        await StockService.actualizar_stock(db, producto, cantidad_a_devolver, razon=f"Eliminación {orden_id}")

    orden.status = "cancelled"
    await db.commit()
    
    logger.info("order_deleted_and_cancelled", order_id=orden_id, user=user.email)


@router.patch("/item/{item_id}", response_model=OrdenOut)
async def actualizar_item_cantidad(
    item_id: int, 
    data: OrdenUpdate, 
    db: SessionDep, 
    user: Annotated[Usuario, Depends(get_current_user)]
):
    """Actualiza la cantidad de un plato en una orden pending."""
    resultado = await db.execute(
        select(OrdenDetalle)
        .options(
            selectinload(OrdenDetalle.plato).selectinload(Plato.ingredientes).selectinload(PlatoIngrediente.producto),
            selectinload(OrdenDetalle.orden)
        )
        .where(OrdenDetalle.id == item_id)
    )
    item = resultado.scalar_one_or_none()
    if not item:
        raise HTTPException(status_code=http_status.HTTP_404_NOT_FOUND, detail="No encontrado")

    if item.orden.status != "pending":
        raise HTTPException(status_code=400, detail="Solo órdenes pending.")

    diferencia = data.cantidad - item.cantidad
    if diferencia == 0:
        return await _cargar_orden_completa(item.orden_id, db)

    for receta_item in item.plato.ingredientes:
        producto = receta_item.producto
        cantidad_base = convertir_a_base(receta_item.cantidad, receta_item.unidad_receta, producto.unidad)
        necesidad_adicional = cantidad_base * Decimal(str(diferencia))
        
        if diferencia > 0 and Decimal(str(producto.cantidad)) < necesidad_adicional:
            raise HTTPException(status_code=400, detail="Stock insuficiente.")
        
        await StockService.actualizar_stock(db, producto, -necesidad_adicional, razon=f"Modif {item.orden_id}")

    item.cantidad = data.cantidad
    
    res_orden = await db.execute(select(OrdenDetalle).where(OrdenDetalle.orden_id == item.orden_id))
    items_orden = res_orden.scalars().all()
    item.orden.total = sum(i.cantidad * i.precio_unitario for i in items_orden)
    
    await db.commit()
    
    logger.info("order_item_updated", order_id=item.orden_id, item_id=item_id, new_quantity=data.cantidad, user=user.email)
    
    return await _cargar_orden_completa(item.orden_id, db)


@router.get("/reportes")
async def obtener_reportes_ventas(
    fecha_inicio: date,
    fecha_fin: date,
    db: SessionDep,
    user: Annotated[Usuario, Depends(RoleChecker(["admin", "manager"]))]
):
    """
    Retorna datos de ventas agrupados por día y plato para el dashboard.
    Solo accesible para administradores y gerentes.
    """
    # 1. Ejecutamos una consulta SQL con agregaciones (SUM, COUNT, etc.)
    # Unimos Orden -> Detalle -> Plato para tener nombres y precios
    query = select(
        func.date(Orden.creado_en).label("dia"),
        Plato.nombre.label("plato"),
        func.sum(OrdenDetalle.cantidad).label("unidades"),
        func.sum(OrdenDetalle.cantidad * OrdenDetalle.precio_unitario).label("ingresos")
    ).join(OrdenDetalle, Orden.id == OrdenDetalle.orden_id).join(Plato, OrdenDetalle.plato_id == Plato.id)

    # Aplicamos filtros centralizados
    query = _aplicar_filtros_orden(query, status="paid", fecha_inicio=fecha_inicio, fecha_fin=fecha_fin)

    resultado = await db.execute(
        query.group_by(func.date(Orden.creado_en), Plato.nombre)
        .order_by(func.date(Orden.creado_en).asc())
    )
    
    filas = resultado.all()
    
    # 2. Re-estructuramos los datos para que sean fáciles de consumir por Recharts (Frontend)
    # Recharts espera objetos tipo: { dia: "2024-04-18", "Pizza": 500, "Pasta": 300, total: 800 }
    reporte_diario = {}
    for dia, plato, unidades, ingresos in filas:
        dia_str = dia.isoformat()
        if dia_str not in reporte_diario:
            reporte_diario[dia_str] = {"dia": dia_str, "total": 0}
        
        # Guardamos el ingreso bruto por plato en este día específico
        reporte_diario[dia_str][plato] = float(ingresos)
        reporte_diario[dia_str]["total"] += float(ingresos)
        
    # 3. Calculamos un resumen total por plato para la tabla inferior del Dashboard
    resumen_platos = {}
    for _, plato, unidades, ingresos in filas:
        if plato not in resumen_platos:
            resumen_platos[plato] = {"plato": plato, "unidades": 0, "ingresos": 0}
        resumen_platos[plato]["unidades"] += int(unidades)
        resumen_platos[plato]["ingresos"] += float(ingresos)

    # 4. Retornamos todo el paquete de datos
    return {
        "datos_grafico": list(reporte_diario.values()),
        "resumen_platos": list(resumen_platos.values()),
        "platos_disponibles": list(resumen_platos.keys())
    }