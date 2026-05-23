"""
Servicio centralizado para el envío de notificaciones de stock bajo.
Soporta Email (Brevo API) y WhatsApp (CallMeBot) en modo individual y batch.
"""
import os
import requests
import structlog
from src.db.models import Producto

CALLMEBOT_URL = "https://api.callmebot.com/whatsapp.php"
BREVO_API_URL = "https://api.brevo.com/v3/smtp/email"

logger = structlog.get_logger()


class AlertService:

    @staticmethod
    def _enviar_email_brevo(email_destino: str, asunto: str, cuerpo: str):
        api_key = os.getenv("BREVO_API_KEY")
        sender = os.getenv("SMTP_USER")
        if not api_key or not sender:
            logger.warning("brevo_config_incomplete", email=email_destino)
            return False
        try:
            response = requests.post(
                BREVO_API_URL,
                headers={"api-key": api_key, "Content-Type": "application/json"},
                json={
                    "sender": {"email": sender},
                    "to": [{"email": email_destino}],
                    "subject": asunto,
                    "textContent": cuerpo
                }
            )
            if response.status_code == 201:
                return True
            else:
                logger.error("brevo_api_error", status=response.status_code, body=response.text)
                return False
        except Exception as e:
            logger.error("brevo_request_failed", error=str(e))
            return False

    @staticmethod
    def _get_email_config_para_manager(manager):
        email_destino = manager.alerta_email or os.getenv("ALERTS_RECIPIENT")
        return {"to": email_destino}

    @staticmethod
    def _get_whatsapp_config_para_manager(manager):
        return {
            "phone": manager.alerta_whatsapp or os.getenv("CALLMEBOT_PHONE"),
            "apikey": manager.alerta_whatsapp_key or os.getenv("CALLMEBOT_APIKEY"),
        }

    @staticmethod
    def _get_email_config():
        return {
            "host": os.getenv("SMTP_HOST"),
            "port": os.getenv("SMTP_PORT"),
            "user": os.getenv("SMTP_USER"),
            "pass": os.getenv("SMTP_PASS"),
            "to": os.getenv("ALERTS_RECIPIENT"),
        }

    @staticmethod
    def _get_whatsapp_config():
        return {
            "phone": os.getenv("CALLMEBOT_PHONE"),
            "apikey": os.getenv("CALLMEBOT_APIKEY"),
        }

    @classmethod
    def enviar_alerta_batch_manager(cls, productos: list, manager):
        logger.info("sending_batch_alert_manager", manager_id=manager.id, cantidad=len(productos))
        if manager.alerta_email_activo:
            config = cls._get_email_config_para_manager(manager)
            cls._enviar_email_batch_con_config(productos, config)
        if manager.alerta_whatsapp_activo:
            config = cls._get_whatsapp_config_para_manager(manager)
            cls._enviar_whatsapp_batch_con_config(productos, config)

    @classmethod
    def _enviar_email_batch_con_config(cls, productos: list, config: dict):
        if not config["to"]:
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
            f"tienen stock por debajo del mínimo:\n\n{productos_texto}\n\n"
            f"Por favor, realice los pedidos correspondientes."
        )
        if cls._enviar_email_brevo(config["to"], asunto, cuerpo):
            logger.info("stock_alert_batch_sent", channel="email", cantidad=cantidad)

    @staticmethod
    def _enviar_whatsapp_batch_con_config(productos: list, config: dict):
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

    @classmethod
    def enviar_email(cls, producto: Producto):
        asunto = f"🚨 ALERTA: Stock bajo en '{producto.nombre}'"
        cuerpo = (
            f"El producto '{producto.nombre}' ha caído por debajo del nivel de reposición.\n\n"
            f"Stock Actual: {producto.cantidad:.2f} {producto.unidad}\n"
            f"Nivel Mínimo: {producto.reposicion:.2f} {producto.unidad}\n\n"
            f"Por favor, realice un pedido a la brevedad."
        )
        destinatario = os.getenv("ALERTS_RECIPIENT")
        if not destinatario:
            logger.warning("email_config_incomplete", product=producto.nombre)
            return
        if cls._enviar_email_brevo(destinatario, asunto, cuerpo):
            logger.info("stock_alert_sent", channel="email", product=producto.nombre, stock=float(producto.cantidad))

    @staticmethod
    def enviar_whatsapp(producto: Producto):
        config = {
            "phone": os.getenv("CALLMEBOT_PHONE"),
            "apikey": os.getenv("CALLMEBOT_APIKEY"),
        }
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
            response = requests.get(CALLMEBOT_URL, params={
                "phone": config["phone"], "text": mensaje, "apikey": config["apikey"]
            })
            if response.status_code == 200:
                logger.info("stock_alert_sent", channel="whatsapp", product=producto.nombre, stock=float(producto.cantidad))
            else:
                logger.error("whatsapp_callmebot_error", product=producto.nombre, status=response.status_code)
        except Exception as e:
            logger.error("whatsapp_send_failed", product=producto.nombre, error=str(e))

    @classmethod
    def enviar_email_batch(cls, productos: list[Producto]):
        destinatario = os.getenv("ALERTS_RECIPIENT")
        if not destinatario:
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
            f"{productos_texto}\n\nPor favor, realice los pedidos correspondientes."
        )
        if cls._enviar_email_brevo(destinatario, asunto, cuerpo):
            logger.info("stock_alert_batch_sent", channel="email", cantidad=cantidad)

    @staticmethod
    def enviar_whatsapp_batch(productos: list[Producto]):
        config = {
            "phone": os.getenv("CALLMEBOT_PHONE"),
            "apikey": os.getenv("CALLMEBOT_APIKEY"),
        }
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
            response = requests.get(CALLMEBOT_URL, params={
                "phone": config["phone"], "text": mensaje, "apikey": config["apikey"]
            })
            if response.status_code == 200:
                logger.info("stock_alert_batch_sent", channel="whatsapp", cantidad=cantidad)
            else:
                logger.error("whatsapp_batch_callmebot_error", status=response.status_code)
        except Exception as e:
            logger.error("whatsapp_batch_send_failed", error=str(e))

    @classmethod
    def enviar_alerta_batch(cls, productos: list[Producto]):
        logger.info("sending_batch_alert", cantidad=len(productos))
        cls.enviar_email_batch(productos)
        cls.enviar_whatsapp_batch(productos)

    @classmethod
    def notificar_stock_bajo(cls, producto: Producto):
        cls.enviar_email(producto)
        cls.enviar_whatsapp(producto)

    @classmethod
    def enviar_alerta_rendimientos_batch_manager(cls, rendimientos: list, manager):
        logger.info("sending_rendimientos_alert_manager", manager_id=manager.id, cantidad=len(rendimientos))
        if manager.alerta_email_activo:
            config = cls._get_email_config_para_manager(manager)
            cls._enviar_email_rendimientos_batch(rendimientos, config)
        if manager.alerta_whatsapp_activo:
            config = cls._get_whatsapp_config_para_manager(manager)
            cls._enviar_whatsapp_rendimientos_batch(rendimientos, config)

    @classmethod
    def _enviar_email_rendimientos_batch(cls, rendimientos: list, config: dict):
        if not config["to"]:
            logger.warning("email_rendimientos_batch_config_incomplete")
            return
        cantidad = len(rendimientos)
        asunto = f"⚠️ ALERTA: Stock trabajado bajo en {cantidad} producto{'s' if cantidad > 1 else ''}"
        productos_texto = "\n".join([
            f"• {r.nombre_trabajado} (de {r.producto.nombre}): "
            f"{r.stock_trabajado:.2f} {r.producto.unidad} "
            f"(mín: {r.reposicion_trabajado:.2f} {r.producto.unidad})"
            for r in rendimientos
        ])
        cuerpo = (
            f"Los siguientes {cantidad} producto{'s' if cantidad > 1 else ''} trabajados "
            f"tienen stock por debajo del nivel de reposición:\n\n{productos_texto}\n\n"
            f"Recuerda que puedes procesar más producto bruto para reponer el stock trabajado."
        )
        if cls._enviar_email_brevo(config["to"], asunto, cuerpo):
            logger.info("rendimientos_alert_batch_sent", channel="email", cantidad=cantidad)

    @staticmethod
    def _enviar_whatsapp_rendimientos_batch(rendimientos: list, config: dict):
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
            f"{productos_texto}\n\nProcesa más producto bruto para reponer."
        )
        try:
            response = requests.get(CALLMEBOT_URL, params={
                "phone": config["phone"], "text": mensaje, "apikey": config["apikey"]
            })
            if response.status_code == 200:
                logger.info("rendimientos_alert_batch_sent", channel="whatsapp", cantidad=cantidad)
            else:
                logger.error("whatsapp_rendimientos_callmebot_error", status=response.status_code)
        except Exception as e:
            logger.error("whatsapp_rendimientos_batch_send_failed", error=str(e))

    @classmethod
    def enviar_email_verificacion(cls, email_destino: str, token: str, base_url: str):
        link = f"{base_url}/verificar-email?token={token}"
        asunto = "✅ Verifica tu cuenta — Inventario Gastronómico"
        cuerpo = (
            f"¡Bienvenido a Inventario Gastronómico!\n\n"
            f"Para activar tu cuenta, pulsa el siguiente enlace:\n\n{link}\n\n"
            f"Este enlace expira en 30 minutos.\n\n"
            f"Si no creaste esta cuenta, ignora este email."
        )
        if cls._enviar_email_brevo(email_destino, asunto, cuerpo):
            logger.info("email_verificacion_sent", email=email_destino)
        else:
            logger.error("email_verificacion_send_failed", email=email_destino)

    @classmethod
    def enviar_email_reset_password(cls, email_destino: str, token: str, base_url: str):
        link = f"{base_url}/resetear-password?token={token}"
        asunto = "Recupera tu contraseña - Inventario Gastronómico"
        cuerpo = (
            f"Recibimos una solicitud para restablecer tu contraseña.\n\n"
            f"Pulsa el siguiente enlace para crear una nueva contraseña:\n\n{link}\n\n"
            f"Este enlace expira en 30 minutos.\n\n"
            f"Si no solicitaste este cambio, ignora este email. Tu contraseña actual sigue siendo válida."
        )
        if cls._enviar_email_brevo(email_destino, asunto, cuerpo):
            logger.info("email_reset_sent", email=email_destino)
        else:
            logger.error("email_reset_send_failed", email=email_destino)