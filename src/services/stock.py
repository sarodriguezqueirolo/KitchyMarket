"""
Servicio centralizado para gestionar movimientos de inventario.
Maneja actualizaciones de stock y verificación de alertas.
"""
from datetime import datetime, timedelta
from sqlalchemy.ext.asyncio import AsyncSession
from src.db.models import Producto
from src.utils.conversiones import normalizar_cantidad
from decimal import Decimal
import structlog

logger = structlog.get_logger()


class StockService:
    """
    Servicio para gestionar el stock de productos.
    
    Responsabilidades:
    - Actualizar stock de productos (ventas, compras, ajustes)
    - Verificar si se necesita alerta de stock bajo
    - Tracking de última alerta para cooldown
    """

    @staticmethod
    async def actualizar_stock(
        db: AsyncSession, 
        producto: Producto, 
        cantidad_delta: Decimal, 
        razon: str = "Ajuste"
    ) -> Producto:
        """
        Modifica el stock de un producto y verifica si se debe disparar una alerta.
        
        Args:
            db: Sesión de base de datos.
            producto: Instancia del modelo Producto.
            cantidad_delta: Valor a sumar (positivo) o restar (negativo).
            razon: Descripción del movimiento (ej: 'Venta', 'Compra', 'Ajuste Manual').
        
        Returns:
            Producto: El producto con el stock actualizado.
        """
        stock_actual = Decimal(str(producto.cantidad))
        nuevo_stock = stock_actual + cantidad_delta
        
        producto.cantidad = float(normalizar_cantidad(nuevo_stock, producto.unidad))
        
        logger.info("stock_updated", product=producto.nombre, anterior=float(stock_actual), nuevo=producto.cantidad, motivo=razon)
        
        # Verificar si se debe marcar alerta (sin enviar, solo tracking de cooldown)
        await StockService.verificar_alerta_stock(db, producto)
        
        return producto

    @staticmethod
    async def verificar_alerta_stock(db: AsyncSession, producto: Producto):
        """
        Verifica si el stock está por debajo del mínimo y marca la alerta.
        
        Este método solo actualiza el campo ultima_alerta si el stock está bajo.
        No envía alertas instantáneas - esas se manejan por el scheduler batch.
        
        Args:
            db: Sesión de base de datos.
            producto: Instancia del modelo Producto a verificar.
        """
        logger.info(
            "alert_check_starting",
            product=producto.nombre,
            stock=producto.cantidad,
            reposicion=producto.reposicion,
            esta_activo=producto.esta_activo,
            ultima_alerta=producto.ultima_alerta
        )
        
        # Ignorar productos inactivos
        if not producto.esta_activo:
            logger.info("alert_skipped_product_inactive", product=producto.nombre)
            return

        # Verificar si el stock está bajo el mínimo
        if producto.cantidad > producto.reposicion:
            logger.info("alert_skipped_stock_ok", product=producto.nombre, stock=producto.cantidad, reposicion=producto.reposicion)
            return

        ahora = datetime.now()
        
        # Verificar cooldown de 24 horas
        if producto.ultima_alerta is None:
            puede_enviar = True
        else:
            diferencia = ahora - producto.ultima_alerta
            puede_enviar = diferencia >= timedelta(hours=24)
        
        logger.info("alert_cooldown_check", product=producto.nombre, puede_enviar=puede_enviar, ultima_alerta=producto.ultima_alerta, cooldown_horas=24)
        
        # Marcar alerta si puede enviar (para que el batch no lo incluya en las próximas 24h)
        if puede_enviar:
            producto.ultima_alerta = ahora
            await db.commit()
            logger.info("alert_triggering", product=producto.nombre)
        else:
            logger.info("alert_skipped_cooldown", product=producto.nombre, ultima_alerta=producto.ultima_alerta)