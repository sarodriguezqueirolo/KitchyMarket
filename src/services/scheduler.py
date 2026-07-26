"""
Scheduler de tareas periódicas:
  - Verificación de stock bajo cada 24h
  - Verificación de suscripciones por transferencia (vencimiento + recordatorios)
"""
from datetime import datetime, timedelta, timezone
import asyncio

from apscheduler.schedulers.asyncio import AsyncIOScheduler
from apscheduler.triggers.interval import IntervalTrigger
from sqlalchemy import select
from sqlalchemy.orm import selectinload
import structlog

from src.db.connection import AsyncSessionLocal
from src.db.models import Producto, Suscripcion, Usuario, RendimientoAlimento
from src.services.alerts import AlertService

logger = structlog.get_logger()

scheduler = AsyncIOScheduler()

# Mantiene referencias a tareas en segundo plano
background_tasks = set()

# Evita ejecuciones concurrentes (inicializado en el primer uso para
# garantizar que pertenece al event loop activo de APScheduler)
_lock = None


async def _verificar_y_alertar_productos(manager, db, ahora):
    query = select(Producto).where(
        Producto.esta_activo.is_(True),
        Producto.created_by_id == manager.id
    )

    if manager.alerta_grupo_id is not None:
        query = query.where(Producto.grupo_id == manager.alerta_grupo_id)

    resultado_productos = await db.execute(query)
    productos = resultado_productos.scalars().all()

    productos_con_stock_bajo = []
    for producto in productos:
        if producto.cantidad <= producto.reposicion:
            productos_con_stock_bajo.append(producto)
            producto.ultima_alerta = ahora
            logger.info(
                "producto_con_stock_bajo",
                manager_id=manager.id,
                nombre=producto.nombre,
                stock=producto.cantidad,
                reposicion=producto.reposicion
            )

    if productos_con_stock_bajo:
        logger.info("enviando_alerta_batch", manager_id=manager.id, cantidad=len(productos_con_stock_bajo))
        await asyncio.to_thread(
            AlertService.enviar_alerta_batch_manager,
            productos_con_stock_bajo,
            manager
        )
    else:
        logger.info("sin_productos_bajo_stock", manager_id=manager.id)


async def _verificar_y_alertar_rendimientos(manager, db):
    query_rendimientos = (
        select(RendimientoAlimento)
        .options(selectinload(RendimientoAlimento.producto))
        .where(RendimientoAlimento.created_by_id == manager.id)
        .where(RendimientoAlimento.reposicion_trabajado > 0)
    )

    if manager.alerta_grupo_id is not None:
        query_rendimientos = query_rendimientos.where(
            RendimientoAlimento.grupo_id == manager.alerta_grupo_id
        )

    resultado_rendimientos = await db.execute(query_rendimientos)
    rendimientos = resultado_rendimientos.scalars().all()

    rendimientos_con_stock_bajo = []
    for rendimiento in rendimientos:
        if rendimiento.stock_trabajado <= rendimiento.reposicion_trabajado:
            rendimientos_con_stock_bajo.append(rendimiento)
            logger.info(
                "rendimiento_con_stock_trabajado_bajo",
                manager_id=manager.id,
                nombre=rendimiento.nombre_trabajado,
                stock=rendimiento.stock_trabajado,
                reposicion=rendimiento.reposicion_trabajado
            )

    if rendimientos_con_stock_bajo:
        logger.info(
            "enviando_alerta_rendimientos_batch",
            manager_id=manager.id,
            cantidad=len(rendimientos_con_stock_bajo)
        )
        await asyncio.to_thread(
            AlertService.enviar_alerta_rendimientos_batch_manager,
            rendimientos_con_stock_bajo,
            manager
        )
    else:
        logger.info("sin_rendimientos_bajo_stock_trabajado", manager_id=manager.id)


async def verificar_stock_todos_productos():
    global _lock
    if _lock is None:
        _lock = asyncio.Lock()
    async with _lock:
        logger.info("scheduled_stock_check_starting")
        ahora = datetime.now()

        async with AsyncSessionLocal() as db:
            resultado = await db.execute(
                select(Usuario).where(
                    Usuario.rol == "manager",
                    Usuario.esta_activo.is_(True)
                )
            )
            managers = resultado.scalars().all()

            for manager in managers:
                await _verificar_y_alertar_productos(manager, db, ahora)
                await db.commit()
                await _verificar_y_alertar_rendimientos(manager, db)

        logger.info("scheduled_stock_check_completed")

async def verificar_suscripciones_transferencia():
    """
    Revisa suscripciones por transferencia cada 24h:
      - Si proximo_pago ya pasó → marca past_due y desactiva usuario
      - Si quedan <=5 días → envía recordatorio (solo 1 vez)
    """
    global _lock
    if _lock is None:
        _lock = asyncio.Lock()
    async with _lock:
        logger.info("scheduled_transfer_check_starting")
        ahora = datetime.now(timezone.utc)

        async with AsyncSessionLocal() as db:
            result = await db.execute(
                select(Suscripcion)
                .options(selectinload(Suscripcion.usuario), selectinload(Suscripcion.plan))
                .where(
                    Suscripcion.metodo == "transferencia",
                    Suscripcion.estado.in_(["active", "past_due"]),
                )
            )
            suscripciones = result.scalars().all()

            for sub in suscripciones:
                usuario = sub.usuario
                if not usuario or not sub.proximo_pago:
                    continue

                dias_restantes = (sub.proximo_pago - ahora).days

                # ── VENCIDA ────────────────────────────────────────
                if dias_restantes < 0:
                    sub.estado = "past_due"
                    usuario.esta_activo = False
                    await db.commit()
                    logger.info(
                        "transfer_suscripcion_vencida",
                        suscripcion_id=sub.id,
                        usuario_id=usuario.id,
                        dias_excedido=abs(dias_restantes),
                    )

                # ── RECORDATORIO DÍA 25 (5 días antes) ────────────
                elif dias_restantes <= 5 and dias_restantes > 0:
                    if not getattr(sub, "_recordatorio_enviado_5d", False):
                        logger.info(
                            "transfer_recordatorio_5d",
                            suscripcion_id=sub.id,
                            usuario_id=usuario.id,
                            dias_restantes=dias_restantes,
                        )
                        await _enviar_recordatorio_pago(sub, usuario, dias_restantes)
                        sub._recordatorio_enviado_5d = True  # marca temporal en memoria

        logger.info("scheduled_transfer_check_completed")


async def _enviar_recordatorio_pago(sub, usuario, dias_restantes):
    """Envía email recordatorio de pago próximo."""
    plan_nombre = sub.plan.nombre if sub.plan else "—"
    try:
        await asyncio.to_thread(
            AlertService.enviar_recordatorio_pago,
            usuario=usuario,
            plan_nombre=plan_nombre,
            monto=sub.plan.precio if sub.plan else 0,
            moneda=sub.plan.moneda if sub.plan else "EUR",
            dias_restantes=dias_restantes,
            proximo_pago=sub.proximo_pago,
        )
    except Exception:
        logger.exception(
            "error_enviar_recordatorio_pago",
            usuario_id=usuario.id,
            suscripcion_id=sub.id,
        )


def run_background_task(coro):
    """
    Ejecuta una coroutine en background de forma segura:
    - Mantiene referencia (evita GC)
    - Captura errores
    - Limpia automáticamente al terminar
    """

    async def wrapper():
        try:
            await coro
        except Exception:
            logger.exception("background_task_error")

    task = asyncio.create_task(wrapper())
    background_tasks.add(task)
    task.add_done_callback(background_tasks.discard)


def start_scheduler():
    """
    Inicia el scheduler de tareas periódicas.
    """
    scheduler.add_job(
        verificar_stock_todos_productos,
        trigger=IntervalTrigger(hours=24),
        id="stock_alert_check",
        name="Verificación de stock bajo cada 24 horas",
        replace_existing=True
    )
    scheduler.add_job(
        verificar_suscripciones_transferencia,
        trigger=IntervalTrigger(hours=24),
        id="transfer_subscription_check",
        name="Verificación de suscripciones por transferencia cada 24 horas",
        replace_existing=True
    )
    scheduler.start()

    logger.info("scheduler_started", interval_hours=24)


def stop_scheduler():
    """Detiene el scheduler de alertas."""
    if scheduler.running:
        scheduler.shutdown()
        logger.info("scheduler_stopped")


def forzar_verificacion():
    """
    Fuerza una verificación manual de alertas (para pruebas).
    """
    run_background_task(verificar_stock_todos_productos())