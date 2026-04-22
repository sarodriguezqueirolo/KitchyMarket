"""
Scheduler de alertas batch para verificación periódica de stock.
Ejecuta la verificación cada 24 horas usando APScheduler.
"""
from datetime import datetime
import asyncio

from apscheduler.schedulers.asyncio import AsyncIOScheduler
from apscheduler.triggers.interval import IntervalTrigger
from sqlalchemy import select
import structlog

from src.db.connection import AsyncSessionLocal
from src.db.models import Producto
from src.services.alerts import AlertService

logger = structlog.get_logger()

scheduler = AsyncIOScheduler()

# Mantiene referencias a tareas en segundo plano
background_tasks = set()

# Evita ejecuciones concurrentes
_lock = asyncio.Lock()


async def verificar_stock_todos_productos():
    """
    Verifica el stock de todos los productos activos y envía alertas batch.
    """
    async with _lock:
        logger.info("scheduled_stock_check_starting")

        productos_con_stock_bajo = []

        async with AsyncSessionLocal() as db:
            resultado = await db.execute(
                select(Producto).where(Producto.esta_activo.is_(True))
            )
            productos = resultado.scalars().all()

            ahora = datetime.now()

            for producto in productos:
                if producto.cantidad <= producto.reposicion:
                    productos_con_stock_bajo.append(producto)
                    producto.ultima_alerta = ahora

                    logger.info(
                        "producto_con_stock_bajo",
                        nombre=producto.nombre,
                        stock=producto.cantidad,
                        reposicion=producto.reposicion
                    )

            await db.commit()

        if productos_con_stock_bajo:
            logger.info(
                "enviando_alerta_batch",
                cantidad=len(productos_con_stock_bajo)
            )

            # Evita bloquear el event loop si el servicio es síncrono
            await asyncio.to_thread(
                AlertService.enviar_alerta_batch,
                productos_con_stock_bajo
            )
        else:
            logger.info("sin_productos_bajo_stock")

        logger.info(
            "scheduled_stock_check_completed",
            productos_verificados=len(productos),
            con_alerta=len(productos_con_stock_bajo)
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
    Inicia el scheduler de alertas periódicas.
    """
    scheduler.add_job(
        verificar_stock_todos_productos,
        trigger=IntervalTrigger(hours=24),
        id="stock_alert_check",
        name="Verificación de stock bajo cada 24 horas",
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