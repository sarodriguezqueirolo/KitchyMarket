import stripe
import structlog
from datetime import datetime, timezone, timedelta
from typing import Optional
from src.config import CONFIG

logger = structlog.get_logger()

stripe.api_key = CONFIG.STRIPE_SECRET_KEY

GRACE_PERIOD_HOURS = 12


def grace_period_expired(actualizado_en: Optional[datetime]) -> bool:
    if not actualizado_en:
        return True
    return datetime.now(timezone.utc) - actualizado_en > timedelta(hours=GRACE_PERIOD_HOURS)


async def create_checkout_session(
    plan_id: int,
    plan_nombre: str,
    precio: float,
    moneda: str,
    intervalo: str,
    stripe_price_id: Optional[str],
    usuario_email: str,
    usuario_id: int,
    frontend_url: str,
) -> str:
    try:
        common_params = {
            "mode": "subscription",
            "client_reference_id": str(usuario_id),
            "customer_email": usuario_email,
            "metadata": {"plan_id": str(plan_id), "usuario_id": str(usuario_id)},
            "success_url": f"{frontend_url}/suscripcion/exito?session_id={{CHECKOUT_SESSION_ID}}",
            "cancel_url": f"{frontend_url}/suscripcion/cancelar",
            "payment_method_collection": "if_required",
            "managed_payments": {"enabled": False},
        }

        if stripe_price_id:
            session = stripe.checkout.Session.create(
                line_items=[{"price": stripe_price_id, "quantity": 1}],
                **common_params,
            )
        else:
            price_data = {
                "unit_amount": int(round(precio * 100)),
                "currency": moneda.lower(),
                "product_data": {"name": plan_nombre},
            }
            if intervalo == "monthly":
                price_data["recurring"] = {"interval": "month"}
            elif intervalo == "yearly":
                price_data["recurring"] = {"interval": "year"}

            session = stripe.checkout.Session.create(
                line_items=[{"price_data": price_data, "quantity": 1}],
                **common_params,
            )
    except stripe.StripeError as e:
        logger.error("checkout_session_failed", error=str(e), usuario_id=usuario_id)
        raise

    logger.info(
        "checkout_session_created",
        session_id=session.id,
        usuario_id=usuario_id,
        plan_id=plan_id,
    )
    return session.url


async def cancel_subscription(suscripcion_gateway_id: str) -> bool:
    try:
        stripe.Subscription.delete(suscripcion_gateway_id)
        logger.info("subscription_cancelled", subscription_id=suscripcion_gateway_id)
        return True
    except stripe.StripeError as e:
        logger.error("subscription_cancel_failed", error=str(e))
        return False


async def update_subscription_plan(
    suscripcion_gateway_id: str,
    new_stripe_price_id: str,
) -> bool:
    try:
        subscription = stripe.Subscription.retrieve(suscripcion_gateway_id)
        stripe.Subscription.modify(
            suscripcion_gateway_id,
            items=[{
                "id": subscription["items"]["data"][0]["id"],
                "price": new_stripe_price_id,
            }],
            proration_behavior="create_prorations",
        )
        logger.info(
            "subscription_plan_updated",
            subscription_id=suscripcion_gateway_id,
            new_price=new_stripe_price_id,
        )
        return True
    except stripe.StripeError as e:
        logger.error("subscription_plan_update_failed", error=str(e))
        return False


def construct_webhook_event(payload: bytes, sig_header: str) -> Optional[dict]:
    try:
        event = stripe.Webhook.construct_event(
            payload, sig_header, CONFIG.STRIPE_WEBHOOK_SECRET
        )
        return event
    except stripe.StripeError as e:
        logger.error("webhook_verification_failed", error=str(e))
        return None


def parse_subscription_data(subscription: dict) -> dict:
    return {
        "gateway_suscripcion_id": subscription.get("id"),
        "gateway_cliente_id": subscription.get("customer"),
        "estado": subscription.get("status", "unknown"),
        "proximo_pago": datetime.fromtimestamp(
            subscription.get("current_period_end", 0), tz=timezone.utc
        ).replace(tzinfo=None),
        "fecha_inicio": datetime.fromtimestamp(
            subscription.get("start_date", 0), tz=timezone.utc
        ).replace(tzinfo=None),
    }
