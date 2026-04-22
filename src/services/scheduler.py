"""
Scheduler de alertas batch para verificación periódica de stock.
Ejecuta la verificación cada 24 horas usando APScheduler.
"""
from datetime import datetime
from apscheduler.schedulers.asyncio import AsyncIOScheduler
from apscheduler.triggers.interval import IntervalTrigger
from sqlalchemy import select
import structlog

from src.db.connection import AsyncSessionLocal
from src.db.models import Producto
from src.services.alerts import AlertService

logger = structlog.get_logger()

scheduler = AsyncIOScheduler()

background_tasks = set()


async def verificar_stock_todos_productos():
    """
    Verifica el stock de todos los productos activos y envía alertas batch.
    
    Este es el trabajo programado que se ejecuta cada 24 horas. Busca todos los
    productos con stock menor o igual al nivel de reposición, los acumula en una
    lista y envía una única alerta por email y WhatsApp con todos los productos.
    
    Flujo:
    1. Consulta todos los productos activos
    2. Filtra los que tienen stock bajo
    3. Actualizaultima_alerta de cada producto
    4. Envía batch con todos los productos juntos
    """
    logger.info("scheduled_stock_check_starting")

    productos_con_stock_bajo = []

    # Crear nueva sesión de base de datos para esta verificación
    async with AsyncSessionLocal() as db:
        # Consultar todos los productos activos
        resultado = await db.execute(
            select(Producto).where(Producto.esta_activo == True)
        )
        productos = resultado.scalars().all()

        ahora = datetime.now()

        # Verificar cada producto
        for producto in productos:
            if producto.cantidad <= producto.reposicion:
                productos_con_stock_bajo.append(producto)
                producto.ultima_alerta = ahora
                logger.info("producto_con_stock_bajo", nombre=producto.nombre, stock=producto.cantidad, reposicion=producto.reposicion)

        # Guardar cambios en base de datos
        await db.commit()

    # Enviar alertas batch si hay productos con stock bajo
    if productos_con_stock_bajo:
        logger.info("enviando_alerta_batch", cantidad=len(productos_con_stock_bajo))
        AlertService.enviar_alerta_batch(productos_con_stock_bajo)
    else:
        logger.info("sin_productos_bajo_stock")

    logger.info("scheduled_stock_check_completed", productos_verificados=len(productos), con_alerta=len(productos_con_stock_bajo))


def start_scheduler():
    """
    Inicia el scheduler de alertas periódicas.
    
    Registra el trabajo verificar_stock_todos_productos para ejecutarse
    cada 24 horas usando APScheduler.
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
    
    Crea una tarea asíncrona que ejecuta la verificación inmediatamente,
    sin esperar al próximo ciclo del scheduler.
    """
    import asyncio
    asyncio.create_task(verificar_stock_todos_productos())