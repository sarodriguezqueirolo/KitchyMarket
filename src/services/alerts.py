"""
Servicio centralizado para el envío de notificaciones de stock bajo.
Soporta Email (SMTP) y WhatsApp (CallMeBot) en modo individual y batch.
"""
import smtplib
import os
import requests
import structlog
from email.mime.text import MIMEText
from src.db.models import Producto

CALLMEBOT_URL = "https://api.callmebot.com/whatsapp.php"

logger = structlog.get_logger()


class AlertService:
    """
    Servicio de alertas de stock.
    
    Proporciona métodos para enviar notificaciones por email y WhatsApp
    cuando el stock de productos cae por debajo del nivel de reposición.
    
    Métodos principales:
    - enviar_alerta_batch(): Envía todos los productos en un solo mensaje
    - notificar_stock_bajo(): Envía alertas individuales (para uso futuro)
    """

    @staticmethod
    def _get_email_config_para_manager(manager):
        """Credenciales del manager si están configuradas, sino fallback al .env"""
        email_destino = manager.alerta_email or os.getenv("ALERTS_RECIPIENT")
        return {
            "host": os.getenv("SMTP_HOST"),
            "port": os.getenv("SMTP_PORT", 587),
            "user": os.getenv("SMTP_USER"),
            "pass": os.getenv("SMTP_PASS"),
            "to": email_destino,
    }

    @staticmethod
    def _get_whatsapp_config_para_manager(manager):
        """Credenciales del manager si están configuradas, sino fallback al .env"""
        return {
            "phone": manager.alerta_whatsapp or os.getenv("CALLMEBOT_PHONE"),
            "apikey": manager.alerta_whatsapp_key or os.getenv("CALLMEBOT_APIKEY"),
    }

    @classmethod
    def enviar_alerta_batch_manager(cls, productos: list, manager):
        """
        Envía alertas batch para un manager específico.
        Usa sus credenciales propias si las tiene, sino el .env global.
        """
        logger.info("sending_batch_alert_manager", manager_id=manager.id, cantidad=len(productos))

        if manager.alerta_email_activo:
            config = cls._get_email_config_para_manager(manager)
            cls._enviar_email_batch_con_config(productos, config)

        if manager.alerta_whatsapp_activo:
            config = cls._get_whatsapp_config_para_manager(manager)
            cls._enviar_whatsapp_batch_con_config(productos, config)

    @staticmethod
    def _enviar_email_batch_con_config(productos: list, config: dict):
        """Envía email batch con una configuración específica."""
        if not all([config["host"], config["user"], config["pass"], config["to"]]):
            logger.warning("email_batch_config_incomplete")
            return

        cantidad = len(productos)
        asunto = f"🚨 ALERTA: Stock bajo en {cantidad} producto{'s' if cantidad > 1 else ''}"
        productos_texto = "\n".join([
            f"• {p.nombre}: {p.cantidad:.2f} {p.unidad} (mín: {p.reposicion:.2f} {p.unidad})"
            for p in productos
        ])
        cuerpo = (
            f"Los siguientes {cantidad} producto{'s' if cantidad > 1 else ''} "
            f"tienen stock por debajo del mínimo:\n\n"
            f"{productos_texto}\n\n"
            f"Por favor, realice los pedidos correspondientes."
        )

        msg = MIMEText(cuerpo)
        msg["Subject"] = asunto
        msg["From"] = config["user"]
        msg["To"] = config["to"]

        try:
            with smtplib.SMTP(config["host"], int(config["port"])) as server:
                server.starttls()
                server.login(config["user"], config["pass"])
                server.send_message(msg)
            logger.info("stock_alert_batch_sent", channel="email", cantidad=cantidad)
        except Exception as e:
            logger.error("email_batch_send_failed", error=str(e))

    @staticmethod
    def _enviar_whatsapp_batch_con_config(productos: list, config: dict):
        """Envía whatsapp batch con una configuración específica."""
        if not all([config["phone"], config["apikey"]]):
            logger.warning("whatsapp_batch_config_incomplete")
            return

        cantidad = len(productos)
        productos_texto = "\n".join([
            f"• {p.nombre}: {p.cantidad:.2f} {p.unidad} (mín: {p.reposicion:.2f})"
            for p in productos
        ])
        mensaje = (
            f"🚨 *ALERTA STOCK BAJO*\n\n"
            f"Los siguientes {cantidad} producto{'s' if cantidad > 1 else ''} tienen stock bajo:\n\n"
            f"{productos_texto}"
        )

        try:
            response = requests.get(
                CALLMEBOT_URL,
                params={"phone": config["phone"], "text": mensaje, "apikey": config["apikey"]}
            )
            if response.status_code == 200:
                logger.info("stock_alert_batch_sent", channel="whatsapp", cantidad=cantidad)
            else:
                logger.error("whatsapp_batch_callmebot_error", status=response.status_code)
        except Exception as e:
            logger.error("whatsapp_batch_send_failed", error=str(e))

    @staticmethod
    def _get_email_config():
        """
        Extrae la configuración de email desde variables de entorno.
        
        Returns:
            dict: Diccionario con host, port, user, pass, to
        """
        return {
            "host": os.getenv("SMTP_HOST"),
            "port": os.getenv("SMTP_PORT", 587),
            "user": os.getenv("SMTP_USER"),
            "pass": os.getenv("SMTP_PASS"),
            "to": os.getenv("ALERTS_RECIPIENT"),
        }

    @staticmethod
    def _get_whatsapp_config():
        """
        Extrae la configuración de WhatsApp desde variables de entorno.
        
        Returns:
            dict: Diccionario con phone, apikey
        """
        return {
            "phone": os.getenv("CALLMEBOT_PHONE"),
            "apikey": os.getenv("CALLMEBOT_APIKEY"),
        }

    @staticmethod
    def enviar_email(producto: Producto):
        """
        Envía una alerta de stock bajo para un solo producto vía Email.
        
        Args:
            producto: Instancia del modelo Producto con stock bajo.
        """
        config = AlertService._get_email_config()
        if not all([config["host"], config["user"], config["pass"], config["to"]]):
            logger.warning("email_config_incomplete", product=producto.nombre)
            return

        asunto = f"🚨 ALERTA: Stock bajo en '{producto.nombre}'"
        cuerpo = (
            f"El producto '{producto.nombre}' ha caído por debajo del nivel de reposición.\n\n"
            f"Stock Actual: {producto.cantidad:.2f} {producto.unidad}\n"
            f"Nivel Mínimo: {producto.reposicion:.2f} {producto.unidad}\n\n"
            f"Por favor, realice un pedido a la brevedad."
        )

        msg = MIMEText(cuerpo)
        msg["Subject"] = asunto
        msg["From"] = config["user"]
        msg["To"] = config["to"]

        try:
            with smtplib.SMTP(config["host"], int(config["port"])) as server:
                server.starttls()
                server.login(config["user"], config["pass"])
                server.send_message(msg)
            logger.info("stock_alert_sent", channel="email", product=producto.nombre, stock=float(producto.cantidad))
        except Exception as e:
            logger.error("email_send_failed", product=producto.nombre, error=str(e))

    @staticmethod
    def enviar_whatsapp(producto: Producto):
        """
        Envía una alerta de stock bajo para un solo producto vía WhatsApp usando CallMeBot.
        
        Args:
            producto: Instancia del modelo Producto con stock bajo.
        """
        config = AlertService._get_whatsapp_config()
        if not all([config["phone"], config["apikey"]]):
            logger.warning("whatsapp_config_incomplete", product=producto.nombre)
            return

        mensaje = (
            f"🚨 *ALERTA STOCK BAJO*\n\n"
            f"Producto: *{producto.nombre}*\n"
            f"Actual: {producto.cantidad:.2f} {producto.unidad}\n"
            f"Mínimo: {producto.reposicion:.2f} {producto.unidad}"
        )

        try:
            response = requests.get(
                CALLMEBOT_URL,
                params={
                    "phone": config["phone"],
                    "text": mensaje,
                    "apikey": config["apikey"]
                }
            )
            if response.status_code == 200:
                logger.info("stock_alert_sent", channel="whatsapp", product=producto.nombre, stock=float(producto.cantidad))
            else:
                logger.error("whatsapp_callmebot_error", product=producto.nombre, status=response.status_code, error=response.text)
        except Exception as e:
            logger.error("whatsapp_send_failed", product=producto.nombre, error=str(e))

    @staticmethod
    def enviar_email_batch(productos: list[Producto]):
        """
        Envía una alerta de stock bajo con múltiples productos en un solo email.
        
        Args:
            productos: Lista de instancias del modelo Producto con stock bajo.
        """
        config = AlertService._get_email_config()
        if not all([config["host"], config["user"], config["pass"], config["to"]]):
            logger.warning("email_batch_config_incomplete")
            return

        cantidad = len(productos)
        asunto = f"🚨 ALERTA: Stock bajo en {cantidad} producto{'s' if cantidad > 1 else ''}"

        productos_texto = "\n".join([
            f"• {p.nombre}: {p.cantidad:.2f} {p.unidad} (mín: {p.reposicion:.2f} {p.unidad})"
            for p in productos
        ])

        cuerpo = (
            f"Los siguientes {cantidad} producto{'s' if cantidad > 1 else ''} tienen stock por debajo del mínimo:\n\n"
            f"{productos_texto}\n\n"
            f"Por favor, realice los pedidos correspondientes."
        )

        msg = MIMEText(cuerpo)
        msg["Subject"] = asunto
        msg["From"] = config["user"]
        msg["To"] = config["to"]

        try:
            with smtplib.SMTP(config["host"], int(config["port"])) as server:
                server.starttls()
                server.login(config["user"], config["pass"])
                server.send_message(msg)
            logger.info("stock_alert_batch_sent", channel="email", cantidad=cantidad)
        except Exception as e:
            logger.error("email_batch_send_failed", error=str(e))

    @staticmethod
    def enviar_whatsapp_batch(productos: list[Producto]):
        """
        Envía una alerta de stock bajo con múltiples productos en un solo mensaje de WhatsApp.
        
        Args:
            productos: Lista de instancias del modelo Producto con stock bajo.
        """
        config = AlertService._get_whatsapp_config()
        if not all([config["phone"], config["apikey"]]):
            logger.warning("whatsapp_batch_config_incomplete")
            return

        cantidad = len(productos)
        productos_texto = "\n".join([
            f"• {p.nombre}: {p.cantidad:.2f} {p.unidad} (mín: {p.reposicion:.2f})"
            for p in productos
        ])

        mensaje = (
            f"🚨 *ALERTA STOCK BAJO*\n\n"
            f"Los siguientes {cantidad} producto{'s' if cantidad > 1 else ''} tienen stock bajo:\n\n"
            f"{productos_texto}"
        )

        try:
            response = requests.get(
                CALLMEBOT_URL,
                params={
                    "phone": config["phone"],
                    "text": mensaje,
                    "apikey": config["apikey"]
                }
            )
            if response.status_code == 200:
                logger.info("stock_alert_batch_sent", channel="whatsapp", cantidad=cantidad)
            else:
                logger.error("whatsapp_batch_callmebot_error", status=response.status_code, error=response.text)
        except Exception as e:
            logger.error("whatsapp_batch_send_failed", error=str(e))

    @classmethod
    def enviar_alerta_batch(cls, productos: list[Producto]):
        """
        Coordina el envío de alertas batch por todos los canales activos.
        
        Args:
            productos: Lista de instancias del modelo Producto con stock bajo.
        """
        logger.info("sending_batch_alert", cantidad=len(productos))
        cls.enviar_email_batch(productos)
        cls.enviar_whatsapp_batch(productos)

    @classmethod
    def notificar_stock_bajo(cls, producto: Producto):
        """
        Coordina el envío de alertas individuales por todos los canales.
        Conservado para uso futuro si se reactivan alertas instantáneas.
        
        Args:
            producto: Instancia del modelo Producto con stock bajo.
        """
        cls.enviar_email(producto)
        cls.enviar_whatsapp(producto)

    @classmethod
    def enviar_alerta_rendimientos_batch_manager(cls, rendimientos: list, manager):
        """
        Envía alertas batch de stock trabajado bajo para un manager específico.
        Reutiliza la misma configuración de canales que las alertas de productos brutos.
        """
        logger.info("sending_rendimientos_alert_manager", manager_id=manager.id, cantidad=len(rendimientos))

        if manager.alerta_email_activo:
            config = cls._get_email_config_para_manager(manager)
            cls._enviar_email_rendimientos_batch(rendimientos, config)

        if manager.alerta_whatsapp_activo:
            config = cls._get_whatsapp_config_para_manager(manager)
            cls._enviar_whatsapp_rendimientos_batch(rendimientos, config)

    @staticmethod
    def _enviar_email_rendimientos_batch(rendimientos: list, config: dict):
        """Envía email batch para rendimientos con stock trabajado bajo."""
        if not all([config["host"], config["user"], config["pass"], config["to"]]):
            logger.warning("email_rendimientos_batch_config_incomplete")
            return

        cantidad = len(rendimientos)
        asunto = f"⚠️ ALERTA: Stock trabajado bajo en {cantidad} producto{'s' if cantidad > 1 else ''}"

        # Construir línea por rendimiento: nombre_trabajado (de producto_bruto) + stock/mínimo
        productos_texto = "\n".join([
            f"• {r.nombre_trabajado} (de {r.producto.nombre}): "
            f"{r.stock_trabajado:.2f} {r.producto.unidad} "
            f"(mín: {r.reposicion_trabajado:.2f} {r.producto.unidad})"
            for r in rendimientos
        ])

        cuerpo = (
            f"Los siguientes {cantidad} producto{'s' if cantidad > 1 else ''} trabajados "
            f"tienen stock por debajo del nivel de reposición:\n\n"
            f"{productos_texto}\n\n"
            f"Recuerda que puedes procesar más producto bruto para reponer el stock trabajado."
        )

        msg = MIMEText(cuerpo)
        msg["Subject"] = asunto
        msg["From"] = config["user"]
        msg["To"] = config["to"]

        try:
            with smtplib.SMTP(config["host"], int(config["port"])) as server:
                server.starttls()
                server.login(config["user"], config["pass"])
                server.send_message(msg)
            logger.info("rendimientos_alert_batch_sent", channel="email", cantidad=cantidad)
        except Exception as e:
            logger.error("email_rendimientos_batch_send_failed", error=str(e))

    @staticmethod
    def _enviar_whatsapp_rendimientos_batch(rendimientos: list, config: dict):
        """Envía WhatsApp batch para rendimientos con stock trabajado bajo."""
        if not all([config["phone"], config["apikey"]]):
            logger.warning("whatsapp_rendimientos_batch_config_incomplete")
            return

        cantidad = len(rendimientos)
        productos_texto = "\n".join([
            f"• {r.nombre_trabajado}: {r.stock_trabajado:.2f} {r.producto.unidad} "
            f"(mín: {r.reposicion_trabajado:.2f})"
            for r in rendimientos
        ])

        mensaje = (
            f"⚠️ *ALERTA STOCK TRABAJADO BAJO*\n\n"
            f"Los siguientes {cantidad} producto{'s' if cantidad > 1 else ''} trabajados tienen stock bajo:\n\n"
            f"{productos_texto}\n\n"
            f"Procesa más producto bruto para reponer."
        )

        try:
            response = requests.get(
                CALLMEBOT_URL,
                params={"phone": config["phone"], "text": mensaje, "apikey": config["apikey"]}
            )
            if response.status_code == 200:
                logger.info("rendimientos_alert_batch_sent", channel="whatsapp", cantidad=cantidad)
            else:
                logger.error("whatsapp_rendimientos_callmebot_error", status=response.status_code)
        except Exception as e:
            logger.error("whatsapp_rendimientos_batch_send_failed", error=str(e))

    @staticmethod
    def enviar_email_verificacion(email_destino: str, token: str, base_url: str):
        """
        Envía el email de verificación de cuenta a un nuevo manager.
        Usa el mismo SMTP configurado para las alertas de stock.
        """
        config = {
            "host": os.getenv("SMTP_HOST"),
            "port": os.getenv("SMTP_PORT", 587),
            "user": os.getenv("SMTP_USER"),
            "pass": os.getenv("SMTP_PASS"),
            "to": email_destino,
        }

        # Si falta configuración SMTP, logueamos y salimos sin lanzar excepción
        if not all([config["host"], config["user"], config["pass"]]):
            logger.warning("email_verificacion_config_incomplete", email=email_destino)
            return

        link = f"{base_url}/verificar-email?token={token}"

        asunto = "✅ Verifica tu cuenta — Inventario Gastronómico"
        cuerpo = (
            f"¡Bienvenido a Inventario Gastronómico!\n\n"
            f"Para activar tu cuenta, pulsa el siguiente enlace:\n\n"
            f"{link}\n\n"
            f"Este enlace expira en 30 minutos.\n\n"
            f"Si no creaste esta cuenta, ignora este email."
        )

        msg = MIMEText(cuerpo)
        msg["Subject"] = asunto
        msg["From"] = config["user"]
        msg["To"] = email_destino

        try:
            with smtplib.SMTP(config["host"], int(config["port"])) as server:
                server.starttls()
                server.login(config["user"], config["pass"])
                server.send_message(msg)
            logger.info("email_verificacion_sent", email=email_destino)
        except Exception as e:
            logger.error("email_verificacion_send_failed", email=email_destino, error=str(e))

    @staticmethod
    def enviar_email_reset_password(email_destino: str, token: str, base_url: str):
        """
        Envía el email de recuperación de contraseña.
        Mismo SMTP que las alertas de stock y verificación de cuenta.
        """
        config = {
            "host": os.getenv("SMTP_HOST"),
            "port": os.getenv("SMTP_PORT", 587),
            "user": os.getenv("SMTP_USER"),
            "pass": os.getenv("SMTP_PASS"),
            "to": email_destino,
        }

        # Si falta configuración SMTP, logueamos y salimos sin lanzar excepción
        if not all([config["host"], config["user"], config["pass"]]):
            logger.warning("email_reset_config_incomplete", email=email_destino)
            return

        link = f"{base_url}/resetear-password?token={token}"

        asunto = "Recupera tu contraseña - Inventario Gastronómico"
        cuerpo = (
            f"Recibimos una solicitud para restablecer tu contraseña.\n\n"
            f"Pulsa el siguiente enlace para crear una nueva contraseña:\n\n"
            f"{link}\n\n"
            f"Este enlace expira en 30 minutos.\n\n"
            f"Si no solicitaste este cambio, ignora este email. Tu contraseña actual sigue siendo válida."
        )

        msg = MIMEText(cuerpo)
        msg["Subject"] = asunto
        msg["From"] = config["user"]
        msg["To"] = email_destino

        try:
            with smtplib.SMTP(config["host"], int(config["port"])) as server:
                server.starttls()
                server.login(config["user"], config["pass"])
                server.send_message(msg)
            logger.info("email_reset_sent", email=email_destino)
        except Exception as e:
            logger.error("email_reset_send_failed", email=email_destino, error=str(e))