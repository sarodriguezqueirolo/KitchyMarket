import smtplib
import os
import requests
import structlog
from email.mime.text import MIMEText
from src.db.models import Producto

logger = structlog.get_logger()

class AlertService:
    """
    Servicio centralizado para el envío de notificaciones de stock bajo.
    Soporta Email (SMTP) y WhatsApp (Twilio API).
    """

    @staticmethod
    def enviar_email(producto: Producto):
        """Envía una alerta de stock bajo vía Email."""
        smtp_host = os.getenv("SMTP_HOST")
        smtp_port = os.getenv("SMTP_PORT", 587)
        smtp_user = os.getenv("SMTP_USER")
        smtp_pass = os.getenv("SMTP_PASS")
        destinatario = os.getenv("ALERTS_RECIPIENT")

        if not all([smtp_host, smtp_user, smtp_pass, destinatario]):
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
        msg["From"] = smtp_user
        msg["To"] = destinatario

        try:
            with smtplib.SMTP(smtp_host, int(smtp_port)) as server:
                server.starttls()
                server.login(smtp_user, smtp_pass)
                server.send_message(msg)
            logger.info("stock_alert_sent", channel="email", product=producto.nombre, stock=float(producto.cantidad))
        except Exception as e:
            logger.error("email_send_failed", product=producto.nombre, error=str(e))

    @staticmethod
    def enviar_whatsapp(producto: Producto):
        """Envía una alerta de stock bajo vía WhatsApp usando Twilio."""
        account_sid = os.getenv("TWILIO_ACCOUNT_SID")
        auth_token = os.getenv("TWILIO_AUTH_TOKEN")
        from_whatsapp = os.getenv("TWILIO_WHATSAPP_FROM")
        to_whatsapp = os.getenv("TWILIO_WHATSAPP_TO")

        if not all([account_sid, auth_token, from_whatsapp, to_whatsapp]):
            logger.warning("whatsapp_config_incomplete", product=producto.nombre)
            return

        url = f"https://api.twilio.com/2010-04-01/Accounts/{account_sid}/Messages.json"
        
        mensaje = (
            f"🚨 *ALERTA STOCK BAJO*\n\n"
            f"Producto: *{producto.nombre}*\n"
            f"Actual: {producto.cantidad:.2f} {producto.unidad}\n"
            f"Mínimo: {producto.reposicion:.2f} {producto.unidad}"
        )

        try:
            response = requests.post(
                url,
                data={
                    "Body": mensaje,
                    "From": from_whatsapp,
                    "To": to_whatsapp
                },
                auth=(account_sid, auth_token)
            )
            if response.status_code == 201:
                logger.info("stock_alert_sent", channel="whatsapp", product=producto.nombre, stock=float(producto.cantidad))
            else:
                logger.error("whatsapp_twilio_error", product=producto.nombre, status=response.status_code, error=response.text)
        except Exception as e:
            logger.error("whatsapp_send_failed", product=producto.nombre, error=str(e))

    @classmethod
    def notificar_stock_bajo(cls, producto: Producto):
        """Ejecuta todos los canales de notificación activos."""
        logger.info("processing_stock_notifications", product=producto.nombre)
        cls.enviar_email(producto)
        cls.enviar_whatsapp(producto)
