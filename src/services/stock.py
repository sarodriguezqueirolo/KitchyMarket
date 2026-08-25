"""
Servicio centralizado para gestionar movimientos de inventario.
Maneja actualizaciones de stock y verificación de alertas.
"""
from datetime import datetime, timedelta
from sqlalchemy import update, func, cast, Numeric
from sqlalchemy.ext.asyncio import AsyncSession
from src.db.models import Producto, RendimientoAlimento
from src.utils.conversiones import normalizar_cantidad, precision_unidad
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
            await db.flush()
            logger.info("alert_triggering", product=producto.nombre)
        else:
            logger.info("alert_skipped_cooldown", product=producto.nombre, ultima_alerta=producto.ultima_alerta)

    @staticmethod
    async def descontar_stock_trabajado(
        db: AsyncSession,
        rendimiento: RendimientoAlimento,
        cantidad_delta: Decimal,
        razon: str = "Uso en receta"
    ) -> RendimientoAlimento:
        """
        Descuenta stock del producto YA TRABAJADO (limpio/pelado/fileteado).
        Se llama cuando una orden usa un ingrediente con rendimiento_id.

        Args:
            db: Sesión de base de datos.
            rendimiento: Instancia de RendimientoAlimento.
            cantidad_delta: Valor NEGATIVO a restar (ej: Decimal("-0.2") para 200g).
            razon: Descripción del movimiento.

        Raises:
            ValueError: Si el stock trabajado es insuficiente.
        """
        stock_actual = Decimal(str(rendimiento.stock_trabajado))
        nuevo_stock = stock_actual + cantidad_delta  # delta es negativo

        if nuevo_stock < 0:
            raise ValueError(
                f"Stock trabajado insuficiente para '{rendimiento.nombre_trabajado}'. "
                f"Disponible: {float(stock_actual)}, requerido: {float(abs(cantidad_delta))}"
            )

        rendimiento.stock_trabajado = float(round(nuevo_stock, 4))

        logger.info(
            "stock_trabajado_updated",
            rendimiento=rendimiento.nombre_trabajado,
            anterior=float(stock_actual),
            nuevo=rendimiento.stock_trabajado,
            motivo=razon
        )

        await StockService.verificar_alerta_stock_trabajado(db, rendimiento)
        return rendimiento

    @staticmethod
    async def descontar_stock_atomico(
        db: AsyncSession, producto: Producto, cantidad: Decimal
    ) -> bool:
        """Descuenta stock atómicamente: UPDATE ... SET cantidad = cantidad - :d
        WHERE id = :id AND cantidad >= :d. Retorna True si descontó, False si insuficiente.

        El cast a NUMERIC es obligatorio: PostgreSQL solo define round(numeric, integer),
        y la columna es Float (double precision). SQLite lo tolera por tipado dinámico."""
        precision = precision_unidad(producto.unidad)
        res = await db.execute(
            update(Producto)
            .where(Producto.id == producto.id, Producto.cantidad >= float(cantidad))
            .values(cantidad=func.round(cast(Producto.cantidad - float(cantidad), Numeric), precision))
        )
        if res.rowcount == 1:
            await db.refresh(producto)          # el identity map quedó stale tras el UPDATE Core
            await StockService.verificar_alerta_stock(db, producto)  # preserva efecto secundario
        return res.rowcount == 1

    @staticmethod
    async def descontar_stock_trabajado_atomico(
        db: AsyncSession, rendimiento: RendimientoAlimento, cantidad: Decimal
    ) -> bool:
        """Ídem para stock_trabajado. Sin verificación de alerta: verificar_alerta_stock_trabajado
        solo loguea (sin efectos de escritura). Retorna True si descontó, False si insuficiente.

        El cast a NUMERIC es obligatorio: PostgreSQL solo define round(numeric, integer),
        y la columna es Float (double precision). SQLite lo tolera por tipado dinámico."""
        unidad = rendimiento.producto.unidad if rendimiento.producto else ""
        precision = precision_unidad(unidad)
        res = await db.execute(
            update(RendimientoAlimento)
            .where(RendimientoAlimento.id == rendimiento.id,
                   RendimientoAlimento.stock_trabajado >= float(cantidad))
            .values(stock_trabajado=func.round(cast(RendimientoAlimento.stock_trabajado - float(cantidad), Numeric), precision))
        )
        if res.rowcount == 1:
            await db.refresh(rendimiento)   # el identity map quedó stale tras el UPDATE Core
        return res.rowcount == 1

    @staticmethod
    async def incrementar_stock_atomico(
        db: AsyncSession, producto: Producto, cantidad: Decimal
    ) -> None:
        """Suma stock atómicamente (devolución por cancelación).

        El cast a NUMERIC es obligatorio: PostgreSQL solo define round(numeric, integer),
        y la columna es Float (double precision). SQLite lo tolera por tipado dinámico."""
        precision = precision_unidad(producto.unidad)
        await db.execute(
            update(Producto)
            .where(Producto.id == producto.id)
            .values(cantidad=func.round(cast(Producto.cantidad + float(cantidad), Numeric), precision))
        )
        await db.refresh(producto)
        await StockService.verificar_alerta_stock(db, producto)

    @staticmethod
    async def incrementar_stock_trabajado_atomico(
        db: AsyncSession, rendimiento: RendimientoAlimento, cantidad: Decimal
    ) -> None:
        """Suma stock_trabajado atómicamente (devolución por cancelación).

        El cast a NUMERIC es obligatorio: PostgreSQL solo define round(numeric, integer),
        y la columna es Float (double precision). SQLite lo tolera por tipado dinámico."""
        unidad = rendimiento.producto.unidad if rendimiento.producto else ""
        precision = precision_unidad(unidad)
        await db.execute(
            update(RendimientoAlimento)
            .where(RendimientoAlimento.id == rendimiento.id)
            .values(stock_trabajado=func.round(cast(RendimientoAlimento.stock_trabajado + float(cantidad), Numeric), precision))
        )
        await db.refresh(rendimiento)   # el identity map quedó stale tras el UPDATE Core

    @staticmethod
    async def verificar_alerta_stock_trabajado(
        db: AsyncSession,
        rendimiento: RendimientoAlimento
    ):
        """
        Verifica si el stock trabajado bajó del mínimo configurado.
        Misma lógica de cooldown que verificar_alerta_stock.
        Solo actúa si reposicion_trabajado > 0 (opcional por diseño).
        """
        # Si no configuró umbral, no hay alerta
        if rendimiento.reposicion_trabajado <= 0:
            return

        if rendimiento.stock_trabajado > rendimiento.reposicion_trabajado:
            logger.info(
                "alert_trabajado_skipped_stock_ok",
                rendimiento=rendimiento.nombre_trabajado,
                stock=rendimiento.stock_trabajado,
                reposicion=rendimiento.reposicion_trabajado
            )
            return

        logger.info(
            "alert_trabajado_triggering",
            rendimiento=rendimiento.nombre_trabajado,
            stock=rendimiento.stock_trabajado,
            reposicion=rendimiento.reposicion_trabajado
        )