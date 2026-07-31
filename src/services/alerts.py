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
RENDER_EMAIL_URL = os.getenv("RENDER_EMAIL_URL", "http://frontend:5173/render-email")
FRONTEND_URL = os.getenv("FRONTEND_URL", "http://localhost:5173")
LOGO_URL = f"{FRONTEND_URL}/logo_light.svg"

logger = structlog.get_logger()


class AlertService:

    @staticmethod
    def _enviar_email_brevo(email_destino: str, asunto: str, cuerpo: str, html: str | None = None):
        api_key = os.getenv("BREVO_API_KEY")
        sender = os.getenv("SMTP_USER")
        if not api_key or not sender:
            logger.warning("brevo_config_incomplete", email=email_destino)
            return False
        payload = {
            "sender": {"email": sender},
            "to": [{"email": email_destino}],
            "subject": asunto,
        }
        if html:
            payload["htmlContent"] = html
        else:
            payload["textContent"] = cuerpo
        try:
            response = requests.post(
                BREVO_API_URL,
                headers={"api-key": api_key, "Content-Type": "application/json"},
                json=payload,
            )
            if response.status_code == 201:
                return True
            logger.error("brevo_api_error", status=response.status_code, body=response.text)
            return False
        except requests.RequestException as e:
            logger.error("brevo_request_failed", error=str(e))
            return False

    @staticmethod
    def _render_email_template(template: str, props: dict) -> str | None:
        try:
            response = requests.post(
                f"{RENDER_EMAIL_URL}/{template}",
                json=props,
                timeout=10,
            )
            if response.status_code == 200:
                return response.text
            logger.error("email_render_failed", template=template, status=response.status_code, body=response.text)
            return None
        except requests.RequestException as e:
            logger.error("email_render_request_failed", template=template, error=str(e))
            return None

    @staticmethod
    def _get_email_config_para_manager(manager) -> dict:
        email_destino = manager.alerta_email or os.getenv("ALERTS_RECIPIENT")
        return {"to": email_destino}

    @staticmethod
    def _get_whatsapp_config_para_manager(manager) -> dict:
        return {
            "phone": manager.alerta_whatsapp or os.getenv("CALLMEBOT_PHONE"),
            "apikey": manager.alerta_whatsapp_key or os.getenv("CALLMEBOT_APIKEY"),
        }

    @classmethod
    def enviar_alerta_batch_manager(cls, productos: list, manager) -> None:
        logger.info("sending_batch_alert_manager", manager_id=manager.id, cantidad=len(productos))
        if manager.alerta_email_activo:
            config = cls._get_email_config_para_manager(manager)
            cls._enviar_email_batch_con_config(productos, config)
        if manager.alerta_whatsapp_activo:
            config = cls._get_whatsapp_config_para_manager(manager)
            cls._enviar_whatsapp_batch_con_config(productos, config)

    @classmethod
    def _enviar_email_batch_con_config(cls, productos: list, config: dict) -> None:
        if not config["to"]:
            logger.warning("email_batch_config_incomplete")
            return
        cantidad = len(productos)
        productos_data = [
            {"nombre": p.nombre, "actual": f"{p.cantidad:.2f}", "minimo": f"{p.reposicion:.2f}", "unidad": p.unidad}
            for p in productos
        ]
        html = cls._render_email_template("stock-alert", {"products": productos_data, "tipo": "stock", "logoUrl": LOGO_URL})
        asunto = f"ALERTA: Stock bajo en {cantidad} producto{'s' if cantidad > 1 else ''}"
        productos_texto = "\n".join([
            f"• {p.nombre}: {p.cantidad:.2f} {p.unidad} (mín: {p.reposicion:.2f} {p.unidad})"
            for p in productos
        ])
        cuerpo = (
            f"Los siguientes {cantidad} producto{'s' if cantidad > 1 else ''} "
            f"tienen stock por debajo del mínimo:\n\n{productos_texto}\n\n"
            f"Por favor, realice los pedidos correspondientes."
        )
        if cls._enviar_email_brevo(config["to"], asunto, cuerpo, html):
            logger.info("stock_alert_batch_sent", channel="email", cantidad=cantidad)

    @staticmethod
    def _enviar_whatsapp_batch_con_config(productos: list, config: dict) -> None:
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
        except requests.RequestException as e:
            logger.error("whatsapp_batch_send_failed", error=str(e))

    @classmethod
    def enviar_email(cls, producto: Producto) -> None:
        productos_data = [{"nombre": producto.nombre, "actual": f"{producto.cantidad:.2f}", "minimo": f"{producto.reposicion:.2f}", "unidad": producto.unidad}]
        html = cls._render_email_template("stock-alert", {"products": productos_data, "tipo": "stock", "logoUrl": LOGO_URL})
        asunto = f"ALERTA: Stock bajo en '{producto.nombre}'"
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
        if cls._enviar_email_brevo(destinatario, asunto, cuerpo, html):
            logger.info("stock_alert_sent", channel="email", product=producto.nombre, stock=float(producto.cantidad))

    @staticmethod
    def enviar_whatsapp(producto: Producto) -> None:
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
        except requests.RequestException as e:
            logger.error("whatsapp_send_failed", product=producto.nombre, error=str(e))

    @classmethod
    def enviar_email_batch(cls, productos: list[Producto]) -> None:
        destinatario = os.getenv("ALERTS_RECIPIENT")
        if not destinatario:
            logger.warning("email_batch_config_incomplete")
            return
        productos_data = [
            {"nombre": p.nombre, "actual": f"{p.cantidad:.2f}", "minimo": f"{p.reposicion:.2f}", "unidad": p.unidad}
            for p in productos
        ]
        html = cls._render_email_template("stock-alert", {"products": productos_data, "tipo": "stock", "logoUrl": LOGO_URL})
        cantidad = len(productos)
        asunto = f"ALERTA: Stock bajo en {cantidad} producto{'s' if cantidad > 1 else ''}"
        productos_texto = "\n".join([
            f"• {p.nombre}: {p.cantidad:.2f} {p.unidad} (mín: {p.reposicion:.2f} {p.unidad})"
            for p in productos
        ])
        cuerpo = (
            f"Los siguientes {cantidad} producto{'s' if cantidad > 1 else ''} tienen stock por debajo del mínimo:\n\n"
            f"{productos_texto}\n\nPor favor, realice los pedidos correspondientes."
        )
        if cls._enviar_email_brevo(destinatario, asunto, cuerpo, html):
            logger.info("stock_alert_batch_sent", channel="email", cantidad=cantidad)

    @staticmethod
    def enviar_whatsapp_batch(productos: list[Producto]) -> None:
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
        except requests.RequestException as e:
            logger.error("whatsapp_batch_send_failed", error=str(e))

    @classmethod
    def enviar_alerta_batch(cls, productos: list[Producto]) -> None:
        logger.info("sending_batch_alert", cantidad=len(productos))
        cls.enviar_email_batch(productos)
        cls.enviar_whatsapp_batch(productos)

    @classmethod
    def notificar_stock_bajo(cls, producto: Producto) -> None:
        cls.enviar_email(producto)
        cls.enviar_whatsapp(producto)

    @classmethod
    def enviar_alerta_rendimientos_batch_manager(cls, rendimientos: list, manager) -> None:
        logger.info("sending_rendimientos_alert_manager", manager_id=manager.id, cantidad=len(rendimientos))
        if manager.alerta_email_activo:
            config = cls._get_email_config_para_manager(manager)
            cls._enviar_email_rendimientos_batch(rendimientos, config)
        if manager.alerta_whatsapp_activo:
            config = cls._get_whatsapp_config_para_manager(manager)
            cls._enviar_whatsapp_rendimientos_batch(rendimientos, config)

    @classmethod
    def _enviar_email_rendimientos_batch(cls, rendimientos: list, config: dict) -> None:
        if not config["to"]:
            logger.warning("email_rendimientos_batch_config_incomplete")
            return
        cantidad = len(rendimientos)
        productos_data = [
            {"nombre": r.nombre_trabajado, "actual": f"{r.stock_trabajado:.2f}", "minimo": f"{r.reposicion_trabajado:.2f}", "unidad": r.producto.unidad}
            for r in rendimientos
        ]
        html = cls._render_email_template("stock-alert", {"products": productos_data, "tipo": "rendimientos", "logoUrl": LOGO_URL})
        asunto = f"ALERTA: Stock trabajado bajo en {cantidad} producto{'s' if cantidad > 1 else ''}"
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
        if cls._enviar_email_brevo(config["to"], asunto, cuerpo, html):
            logger.info("rendimientos_alert_batch_sent", channel="email", cantidad=cantidad)

    @staticmethod
    def _enviar_whatsapp_rendimientos_batch(rendimientos: list, config: dict) -> None:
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
        except requests.RequestException as e:
            logger.error("whatsapp_rendimientos_batch_send_failed", error=str(e))

    @classmethod
    def enviar_email_verificacion(cls, email_destino: str, token: str, base_url: str) -> None:
        link = f"{base_url}/verificar-email?token={token}"
        html = cls._render_email_template("verification", {"verificationLink": link, "logoUrl": LOGO_URL})
        asunto = "Verifica tu cuenta — Inventario Gastronómico"
        cuerpo = (
            f"Para activar tu cuenta, pulsa el siguiente enlace:\n\n{link}\n\n"
            f"Este enlace expira en 30 minutos.\n\n"
            f"Si no creaste esta cuenta, ignora este email."
        )
        if cls._enviar_email_brevo(email_destino, asunto, cuerpo, html):
            logger.info("email_verificacion_sent", email=email_destino)
        else:
            logger.error("email_verificacion_send_failed", email=email_destino)

    @classmethod
    def enviar_email_reset_password(cls, email_destino: str, token: str, base_url: str) -> None:
        link = f"{base_url}/resetear-password?token={token}"
        html = cls._render_email_template("reset-password", {"resetLink": link, "logoUrl": LOGO_URL})
        asunto = "Recupera tu contraseña - Inventario Gastronómico"
        cuerpo = (
            f"Pulsa el siguiente enlace para crear una nueva contraseña:\n\n{link}\n\n"
            f"Este enlace expira en 30 minutos.\n\n"
            f"Si no solicitaste este cambio, ignora este email. Tu contraseña actual sigue siendo válida."
        )
        if cls._enviar_email_brevo(email_destino, asunto, cuerpo, html):
            logger.info("email_reset_sent", email=email_destino)
        else:
            logger.error("email_reset_send_failed", email=email_destino)

    @staticmethod
    def enviar_recordatorio_pago(
        usuario,
        plan_nombre: str,
        monto: float,
        moneda: str,
        dias_restantes: int,
        proximo_pago,
    ):
        """Envía recordatorio de pago próximo por transferencia."""
        email = getattr(usuario, "email", None) or getattr(usuario, "alerta_email", None)
        if not email:
            logger.warning("recordatorio_pago_sin_email", usuario_id=usuario.id)
            return

        fecha_str = proximo_pago.strftime("%d/%m/%Y") if proximo_pago else "—"
        asunto = f"🔔 Tu suscripción vence en {dias_restantes} días — Kitchy"
        cuerpo = (
            f"Hola,\n\n"
            f"Te recordamos que tu suscripción al plan {plan_nombre} "
            f"vence el {fecha_str} (en {dias_restantes} días).\n\n"
            f"Importe: {monto:.2f} {moneda}\n\n"
            f"Realiza la transferencia a los datos bancarios que aparecen en tu panel "
            f"para evitar la desactivación de tu cuenta.\n\n"
            f"Gracias,\n"
            f"Equipo Kitchy"
        )
        html = cls._render_email_template("payment-reminder", {
            "planNombre": plan_nombre,
            "monto": f"{monto:.2f}",
            "moneda": moneda,
            "diasRestantes": str(dias_restantes),
            "fechaVencimiento": fecha_str,
            "logoUrl": LOGO_URL,
        })
        if cls._enviar_email_brevo(email, asunto, cuerpo, html):
            logger.info("recordatorio_pago_enviado", email=email, dias_restantes=dias_restantes)
        else:
            logger.error("recordatorio_pago_fallo_envio", email=email)

    @classmethod
    def enviar_factura_pago(
        cls,
        email_destino: str,
        plan_nombre: str,
        monto: float,
        moneda: str,
        fecha_pago,
        factura_url: str | None = None,
    ) -> bool:
        """Envía el recibo de pago (payment-receipt) al cliente."""
        if not email_destino:
            logger.warning("factura_pago_sin_email", plan_nombre=plan_nombre)
            return False

        fecha_str = fecha_pago.strftime("%d/%m/%Y") if fecha_pago else "—"
        asunto = "🧾 Tu recibo de pago — Kitchy"
        cuerpo = (
            f"Hola,\n\n"
            f"Te enviamos el recibo de tu pago del plan {plan_nombre}.\n\n"
            f"Importe: {monto:.2f} {moneda}\n"
            f"Fecha de pago: {fecha_str}\n\n"
            f"{'Podés ver el detalle de la factura desde el enlace incluido en este correo.' if factura_url else 'Recibo emitido para transferencia bancaria. Si tenés dudas contactanos.'}\n\n"
            f"Gracias,\n"
            f"Equipo Kitchy"
        )
        html = cls._render_email_template("payment-receipt", {
            "planNombre": plan_nombre,
            "monto": f"{monto:.2f}",
            "moneda": moneda,
            "fechaPago": fecha_str,
            "facturaUrl": factura_url,
            "logoUrl": LOGO_URL,
        })
        if cls._enviar_email_brevo(email_destino, asunto, cuerpo, html):
            logger.info("factura_pago_enviada", email=email_destino, plan_nombre=plan_nombre)
            return True
        logger.error("factura_pago_fallo_envio", email=email_destino)
        return False