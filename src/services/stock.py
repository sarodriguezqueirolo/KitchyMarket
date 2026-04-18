from datetime import datetime, timedelta
from sqlalchemy.ext.asyncio import AsyncSession
from src.db.models import Producto
from src.services.alerts import AlertService
from src.utils.conversiones import normalizar_cantidad
from decimal import Decimal

class StockService:
    """
    Servicio centralizado para gestionar movimientos de inventario y alertas.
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
            razon: Descripción del movimiento (ej: 'Venta', 'Compra').
        """
        # Calcular nuevo stock usando Decimal para precisión
        stock_actual = Decimal(str(producto.cantidad))
        nuevo_stock = stock_actual + cantidad_delta
        
        # Normalizar y asignar
        producto.cantidad = float(normalizar_cantidad(nuevo_stock, producto.unidad))
        
        print(f"📦 Stock '{producto.nombre}': {stock_actual} -> {producto.cantidad} ({razon})")
        
        # Verificar si se debe disparar alerta
        await StockService.verificar_alerta_stock(db, producto)
        
        return producto

    @staticmethod
    async def verificar_alerta_stock(db: AsyncSession, producto: Producto):
        """
        Comprueba si el stock está por debajo del mínimo y envía alertas si 
        ha pasado suficiente tiempo desde la última.
        """
        if not producto.esta_activo:
            return

        # Condición 1: Stock por debajo del punto de reposición
        if producto.cantidad <= producto.reposicion:
            
            # Condición 2: Anti-spam (24 horas de cooldown)
            ahora = datetime.now()
            puede_enviar = False
            
            if producto.ultima_alerta is None:
                puede_enviar = True
            else:
                diferencia = ahora - producto.ultima_alerta
                if diferencia >= timedelta(hours=24):
                    puede_enviar = True
            
            if puede_enviar:
                # Actualizar timestamp antes de enviar para evitar race conditions si fuera asíncrono paralelo
                producto.ultima_alerta = ahora
                # Disparar notificaciones (pueden ser offloaded a un task queue como Celery en el futuro)
                AlertService.notificar_stock_bajo(producto)
            else:
                print(f"⏳ Alerta de '{producto.nombre}' omitida (cooldown activo).")
