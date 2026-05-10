"""
Scheduler de alertas batch para verificación periódica de stock.
Ejecuta la verificación cada 24 horas usando APScheduler.
"""
from datetime import datetime
import asyncio

from apscheduler.schedulers.asyncio import AsyncIOScheduler
from apscheduler.triggers.interval import IntervalTrigger
from sqlalchemy import select
from sqlalchemy.orm import selectinload
import structlog

from src.db.connection import AsyncSessionLocal
from src.db.models import Producto, Usuario, RendimientoAlimento
from src.services.alerts import AlertService

logger = structlog.get_logger()

scheduler = AsyncIOScheduler()

# Mantiene referencias a tareas en segundo plano
background_tasks = set()

# Evita ejecuciones concurrentes
_lock = asyncio.Lock()


async def verificar_stock_todos_productos():
    async with _lock:
        logger.info("scheduled_stock_check_starting")
        ahora = datetime.now()

        async with AsyncSessionLocal() as db:
            # Obtener todos los managers activos
            resultado = await db.execute(
                select(Usuario).where(
                    Usuario.rol == "manager",
                    Usuario.esta_activo.is_(True)
                )
            )
            managers = resultado.scalars().all()

            for manager in managers:
                # Filtrar productos del manager
                query = select(Producto).where(
                    Producto.esta_activo.is_(True),
                    Producto.created_by_id == manager.id
                )

                # Si el manager tiene grupo configurado, filtrar por grupo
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

                await db.commit()

                if productos_con_stock_bajo:
                    logger.info("enviando_alerta_batch", manager_id=manager.id, cantidad=len(productos_con_stock_bajo))
                    await asyncio.to_thread(
                        AlertService.enviar_alerta_batch_manager,
                        productos_con_stock_bajo,
                        manager
                    )
                else:
                    logger.info("sin_productos_bajo_stock", manager_id=manager.id)

                # ── NUEVO: Verificar stock trabajado de rendimientos ──────────────────────
                query_rendimientos = (
                    select(RendimientoAlimento)
                    .options(selectinload(RendimientoAlimento.producto))
                    .where(RendimientoAlimento.created_by_id == manager.id)
                    .where(RendimientoAlimento.reposicion_trabajado > 0)  # solo si tiene nivel mínimo configurado
                )

                # Filtrar por grupo si el manager tiene alerta_grupo_id configurado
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

        logger.info("scheduled_stock_check_completed")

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