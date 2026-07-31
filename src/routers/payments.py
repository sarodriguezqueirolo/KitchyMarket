import stripe
import structlog
import os
from datetime import datetime, timedelta, timezone
from fastapi import APIRouter, Depends, HTTPException, Request, status
from typing import Annotated
from sqlalchemy import select
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import selectinload
from src.db.connection import SessionDep, require_rol
from src.db.models import Plan, Suscripcion, Usuario, Pago
from src.schemas.schemas import PlanOut, SuscripcionOut, SuscripcionAdminOut, PagoOut
from src.config import CONFIG
from src.services.alerts import AlertService
from src.services.payments.stripe_service import (
    create_checkout_session,
    cancel_subscription,
    update_subscription_plan,
    construct_webhook_event,
    parse_subscription_data,
    grace_period_expired,
    GRACE_PERIOD_HOURS,
)

MSG_SUSCRIPCION_NO_ENCONTRADA = "No tienes una suscripción activa"

logger = structlog.get_logger()

router = APIRouter(tags=["Pagos"])
AdminDep = Annotated[Usuario, Depends(require_rol("admin"))]
ManagerDep = Annotated[Usuario, Depends(require_rol("manager"))]


async def _get_active_subscription(usuario_id: int, db) -> Suscripcion | None:
    result = await db.execute(
        select(Suscripcion)
        .options(selectinload(Suscripcion.plan))
        .where(
            Suscripcion.usuario_id == usuario_id,
            Suscripcion.estado.in_(["active", "past_due"]),
        )
        .order_by(Suscripcion.creado_en.desc())
        .limit(1)
    )
    return result.scalar_one_or_none()


async def _desactivar_usuario_por_grace_period(usuario_id: int, db) -> None:
    result = await db.execute(select(Usuario).where(Usuario.id == usuario_id))
    usuario = result.scalar_one_or_none()
    if usuario:
        usuario.esta_activo = False
        await db.commit()
        logger.info("usuario_desactivado_grace_expired", usuario_id=usuario_id)


@router.get("/planes", response_model=list[PlanOut])
async def listar_planes_publicos(db: SessionDep):
    result = await db.execute(select(Plan))
    return result.scalars().all()


@router.get("/suscripcion/mi-suscripcion", response_model=SuscripcionOut)
async def mi_suscripcion(db: SessionDep, current_user: ManagerDep):
    suscripcion = await _get_active_subscription(current_user.id, db)

    if not suscripcion and current_user.plan_id:
        result = await db.execute(select(Plan).where(Plan.id == current_user.plan_id))
        plan = result.scalar_one_or_none()
        if plan:
            ahora = datetime.now(timezone.utc)
            return SuscripcionOut(
                id=0,
                usuario_id=current_user.id,
                plan_id=current_user.plan_id,
                metodo="manual",
                estado="active",
                fecha_inicio=ahora,
                creado_en=ahora,
                plan=plan,
            )

    if not suscripcion:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=MSG_SUSCRIPCION_NO_ENCONTRADA,
        )

    if suscripcion.estado == "past_due":
        if grace_period_expired(suscripcion.actualizado_en):
            suscripcion.estado = "expired"
            await db.commit()
            await _desactivar_usuario_por_grace_period(current_user.id, db)
            raise HTTPException(
                status_code=status.HTTP_402_PAYMENT_REQUIRED,
                detail="Suscripción vencida. El período de gracia ha expirado.",
            )

    return suscripcion


@router.post("/suscripcion/cancelar")
async def cancelar_mi_suscripcion(
    db: SessionDep,
    current_user: ManagerDep,
) -> dict:
    suscripcion = await _get_active_subscription(current_user.id, db)
    if not suscripcion:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=MSG_SUSCRIPCION_NO_ENCONTRADA,
        )

    if suscripcion.metodo == "stripe" and suscripcion.gateway_suscripcion_id:
        ok = await cancel_subscription(suscripcion.gateway_suscripcion_id)
        if not ok:
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="Error al cancelar la suscripción en Stripe",
            )

    suscripcion.estado = "cancelled"
    suscripcion.fecha_fin = None
    await db.commit()

    current_user.esta_activo = False
    current_user.plan_id = None
    await db.commit()

    logger.info("suscripcion_cancelada_por_usuario", usuario_id=current_user.id)
    return {"detail": "Suscripción cancelada correctamente"}


@router.post("/admin/suscripciones/{suscripcion_id}/cancelar")
async def cancelar_suscripcion_admin(
    suscripcion_id: int,
    db: SessionDep,
    current_user: AdminDep,
) -> dict:
    """Admin cancela cualquier suscripción (Stripe, transferencia o manual)."""
    result = await db.execute(
        select(Suscripcion)
        .options(selectinload(Suscripcion.usuario))
        .where(Suscripcion.id == suscripcion_id)
    )
    suscripcion = result.scalar_one_or_none()
    if not suscripcion:
        raise HTTPException(status_code=404, detail="Suscripción no encontrada")

    if suscripcion.estado == "cancelled":
        raise HTTPException(status_code=400, detail="La suscripción ya está cancelada")

    # Cancelar en Stripe si aplica
    if suscripcion.metodo == "stripe" and suscripcion.gateway_suscripcion_id:
        ok = await cancel_subscription(suscripcion.gateway_suscripcion_id)
        if not ok:
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="Error al cancelar la suscripción en Stripe",
            )

    suscripcion.estado = "cancelled"
    suscripcion.fecha_fin = datetime.now(timezone.utc).replace(tzinfo=None)
    await db.commit()

    # Desactivar usuario y quitar plan
    if suscripcion.usuario:
        suscripcion.usuario.esta_activo = False
        suscripcion.usuario.plan_id = None
        await db.commit()

    logger.info(
        "suscripcion_cancelada_por_admin",
        suscripcion_id=suscripcion_id,
        admin_id=current_user.id,
    )
    return {"detail": "Suscripción cancelada correctamente"}


@router.post("/suscripcion/cambiar-plan")
async def cambiar_plan(
    plan_id: int,
    db: SessionDep,
    current_user: ManagerDep,
):
    suscripcion = await _get_active_subscription(current_user.id, db)
    if not suscripcion:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No tienes una suscripción activa",
        )

    result = await db.execute(select(Plan).where(Plan.id == plan_id))
    nuevo_plan = result.scalar_one_or_none()
    if not nuevo_plan:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Plan no encontrado"
        )

    if suscripcion.plan_id == plan_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Ya tienes este plan activo",
        )

    if suscripcion.metodo == "stripe" and suscripcion.gateway_suscripcion_id:
        if not nuevo_plan.stripe_price_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="El plan seleccionado no tiene un precio configurado en Stripe",
            )
        ok = await update_subscription_plan(
            suscripcion.gateway_suscripcion_id,
            nuevo_plan.stripe_price_id,
        )
        if not ok:
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="Error al actualizar el plan en Stripe",
            )

    suscripcion.plan_id = plan_id
    current_user.plan_id = plan_id
    await db.commit()

    await db.refresh(suscripcion)
    logger.info(
        "plan_cambiado",
        usuario_id=current_user.id,
        plan_id=plan_id,
    )
    return suscripcion


@router.post("/checkout/session")
async def crear_checkout_session(
    plan_id: int,
    request: Request,
    db: SessionDep,
    current_user: ManagerDep,
) -> dict:
    if current_user.esta_activo and current_user.plan_id:
        result = await db.execute(
            select(Suscripcion).where(
                Suscripcion.usuario_id == current_user.id,
                Suscripcion.estado == "active",
            )
        )
        if result.scalar_one_or_none():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Ya tienes una suscripción activa",
            )

    result = await db.execute(select(Plan).where(Plan.id == plan_id))
    plan = result.scalar_one_or_none()
    if not plan:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Plan no encontrado"
        )

    frontend_url = os.getenv("FRONTEND_URL", str(request.base_url).rstrip("/"))

    try:
        checkout_url = await create_checkout_session(
            plan_id=plan.id,
            plan_nombre=plan.nombre,
            precio=plan.precio,
            moneda=plan.moneda,
            intervalo=plan.intervalo,
            stripe_price_id=plan.stripe_price_id,
            usuario_email=current_user.email,
            usuario_id=current_user.id,
            frontend_url=frontend_url,
        )
    except stripe.StripeError as e:
        logger.error("checkout_router_error", error=str(e))
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Error de Stripe: {e.user_message or 'Error al procesar el pago'}",
        )

    return {"url": checkout_url}


@router.post("/webhooks/stripe")
async def stripe_webhook(request: Request, db: SessionDep) -> dict:
    payload = await request.body()
    sig_header = request.headers.get("stripe-signature")

    if not sig_header:
        raise HTTPException(status_code=400, detail="Missing stripe-signature header")

    event = construct_webhook_event(payload, sig_header)
    if not event:
        raise HTTPException(status_code=400, detail="Invalid webhook signature")

    event_type = event.get("type")
    logger.info("stripe_webhook_received", type=event_type)

    try:
        if event_type == "checkout.session.completed":
            await _handle_checkout_completed(event, db)
        elif event_type == "customer.subscription.updated":
            await _handle_subscription_updated(event, db)
        elif event_type == "customer.subscription.deleted":
            await _handle_subscription_deleted(event, db)
        elif event_type == "invoice.payment_succeeded":
            await _handle_invoice_payment_succeeded(event, db)
        elif event_type == "invoice.payment_failed":
            await _handle_invoice_payment_failed(event, db)
        else:
            logger.info("webhook_event_ignored", type=event_type)
    except (stripe.StripeError, SQLAlchemyError, HTTPException) as e:
        logger.error("webhook_handler_error", type=event_type, error=str(e))
        raise HTTPException(status_code=500, detail=f"Handler error: {str(e)}")

    return {"status": "ok"}


@router.post(
    "/admin/suscripciones/{suscripcion_id}/confirmar-transferencia",
    response_model=SuscripcionOut,
)
async def confirmar_transferencia(
    suscripcion_id: int,
    db: SessionDep,
    current_user: AdminDep,
):
    result = await db.execute(
        select(Suscripcion)
        .options(selectinload(Suscripcion.plan))
        .where(Suscripcion.id == suscripcion_id)
    )
    suscripcion = result.scalar_one_or_none()
    if not suscripcion:
        raise HTTPException(status_code=404, detail="Suscripción no encontrada")

    if suscripcion.estado not in ("pending", "past_due"):
        raise HTTPException(
            status_code=400,
            detail=f"Suscripción en estado {suscripcion.estado}, no se puede confirmar",
        )

    suscripcion.estado = "active"
    suscripcion.proximo_pago = (
        datetime.now(timezone.utc) + timedelta(days=30)
    ).replace(tzinfo=None)
    await db.commit()

    result = await db.execute(
        select(Usuario).where(Usuario.id == suscripcion.usuario_id)
    )
    usuario = result.scalar_one_or_none()
    if usuario:
        usuario.plan_id = suscripcion.plan_id
        usuario.esta_activo = True
        await db.commit()

    pago = Pago(
        usuario_id=usuario.id,
        suscripcion_id=suscripcion.id,
        plan_nombre=suscripcion.plan.nombre if suscripcion.plan else "—",
        monto=suscripcion.plan.precio if suscripcion.plan else 0,
        moneda=suscripcion.plan.moneda if suscripcion.plan else "EUR",
        metodo="transferencia",
        estado="completed",
    )
    db.add(pago)
    await db.commit()

    await _enviar_factura_pago_y_marcar(pago, usuario.email if usuario else None, db)

    await db.refresh(suscripcion)
    logger.info(
        "transferencia_confirmada",
        suscripcion_id=suscripcion_id,
        usuario_id=suscripcion.usuario_id,
    )
    return suscripcion


async def _handle_checkout_completed(event: dict, db) -> None:
    session = event["data"]["object"]
    metadata = session.get("metadata", {})
    plan_id = int(metadata.get("plan_id", 0))
    usuario_id = int(metadata.get("usuario_id", 0))
    customer_id = session.get("customer")
    subscription_id = session.get("subscription")

    result = await db.execute(select(Usuario).where(Usuario.id == usuario_id))
    usuario = result.scalar_one_or_none()
    if not usuario:
        logger.error("checkout_usuario_not_found", usuario_id=usuario_id)
        return

    result = await db.execute(select(Plan).where(Plan.id == plan_id))
    plan = result.scalar_one_or_none()
    if not plan:
        logger.error("checkout_plan_not_found", plan_id=plan_id)
        return

    subscription = stripe.Subscription.retrieve(subscription_id)
    sub_data = parse_subscription_data(subscription)

    suscripcion = Suscripcion(
        usuario_id=usuario_id,
        plan_id=plan_id,
        metodo="stripe",
        estado="active",
        gateway_suscripcion_id=sub_data["gateway_suscripcion_id"],
        gateway_cliente_id=customer_id,
        fecha_inicio=sub_data["fecha_inicio"],
        proximo_pago=sub_data["proximo_pago"],
    )
    db.add(suscripcion)

    usuario.plan_id = plan_id
    usuario.esta_activo = True
    await db.commit()

    logger.info(
        "suscripcion_activada",
        usuario_id=usuario_id,
        plan_id=plan_id,
        subscription_id=subscription_id,
    )


async def _handle_subscription_updated(event: dict, db) -> None:
    subscription = event["data"]["object"]
    gateway_id = subscription.get("id")
    status = subscription.get("status")

    result = await db.execute(
        select(Suscripcion).where(
            Suscripcion.gateway_suscripcion_id == gateway_id
        )
    )
    suscripcion = result.scalar_one_or_none()
    if not suscripcion:
        logger.warning("subscription_not_found", gateway_id=gateway_id)
        return

    sub_data = parse_subscription_data(subscription)
    nuevo_estado = _map_stripe_status(status)
    suscripcion.estado = nuevo_estado
    if sub_data.get("proximo_pago"):
        suscripcion.proximo_pago = sub_data["proximo_pago"]
    suscripcion.actualizado_en = sub_data.get("fecha_inicio")
    await db.commit()

    if status in ("past_due", "unpaid", "incomplete"):
        user_result = await db.execute(
            select(Usuario).where(Usuario.id == suscripcion.usuario_id)
        )
        usuario = user_result.scalar_one_or_none()
        if usuario and grace_period_expired(suscripcion.actualizado_en):
            usuario.esta_activo = False
            await db.commit()
    elif nuevo_estado == "active" and status not in ("past_due", "unpaid", "incomplete"):
        user_result = await db.execute(
            select(Usuario).where(Usuario.id == suscripcion.usuario_id)
        )
        usuario = user_result.scalar_one_or_none()
        if usuario and not usuario.esta_activo:
            usuario.esta_activo = True
            await db.commit()

    logger.info("subscription_updated", gateway_id=gateway_id, status=status)


async def _handle_subscription_deleted(event: dict, db) -> None:
    subscription = event["data"]["object"]
    gateway_id = subscription.get("id")

    result = await db.execute(
        select(Suscripcion).where(
            Suscripcion.gateway_suscripcion_id == gateway_id
        )
    )
    suscripcion = result.scalar_one_or_none()
    if not suscripcion:
        logger.warning("subscription_not_found", gateway_id=gateway_id)
        return

    suscripcion.estado = "cancelled"
    suscripcion.fecha_fin = parse_subscription_data(subscription).get("fecha_inicio")
    await db.commit()

    result = await db.execute(
        select(Usuario).where(Usuario.id == suscripcion.usuario_id)
    )
    usuario = result.scalar_one_or_none()
    if usuario:
        usuario.esta_activo = False
        await db.commit()

    logger.info("subscription_cancelled", gateway_id=gateway_id)


async def _handle_invoice_payment_succeeded(event: dict, db) -> None:
    invoice = event["data"]["object"]
    subscription_id = invoice.get("subscription")
    next_payment = invoice.get("next_payment_attempt")

    if not subscription_id:
        return

    result = await db.execute(
        select(Suscripcion).where(
            Suscripcion.gateway_suscripcion_id == subscription_id
        )
    )
    suscripcion = result.scalar_one_or_none()
    if not suscripcion:
        return

    suscripcion.estado = "active"
    if next_payment:
        suscripcion.proximo_pago = datetime.fromtimestamp(
            next_payment, tz=timezone.utc
        ).replace(tzinfo=None)
    await db.commit()

    user_result = await db.execute(
        select(Usuario).where(Usuario.id == suscripcion.usuario_id)
    )
    usuario = user_result.scalar_one_or_none()
    if usuario and not usuario.esta_activo:
        usuario.esta_activo = True
        await db.commit()

    pago = Pago(
        usuario_id=usuario.id,
        suscripcion_id=suscripcion.id if suscripcion else None,
        plan_nombre=suscripcion.plan.nombre if suscripcion and suscripcion.plan else "—",
        monto=invoice.get("amount_paid", 0) / 100,
        moneda=invoice.get("currency", "eur").upper(),
        metodo="stripe",
        gateway_pago_id=invoice.get("id"),
        hosted_invoice_url=invoice.get("hosted_invoice_url"),
        estado="completed",
    )
    db.add(pago)
    await db.commit()

    await _enviar_factura_pago_y_marcar(
        pago,
        usuario.email if usuario and usuario.email else None,
        db,
    )

    logger.info("invoice_payment_succeeded", subscription_id=subscription_id)


async def _handle_invoice_payment_failed(event: dict, db) -> None:
    invoice = event["data"]["object"]
    subscription_id = invoice.get("subscription")

    if not subscription_id:
        return

    result = await db.execute(
        select(Suscripcion).where(
            Suscripcion.gateway_suscripcion_id == subscription_id
        )
    )
    suscripcion = result.scalar_one_or_none()
    if not suscripcion:
        return

    suscripcion.estado = "past_due"
    suscripcion.proximo_pago = None
    await db.commit()

    logger.warning(
        "invoice_payment_failed_grace_started",
        subscription_id=subscription_id,
        grace_hours=GRACE_PERIOD_HOURS,
    )


@router.get("/pagos/historial", response_model=list[PagoOut])
async def historial_pagos(
    db: SessionDep,
    current_user: Annotated[Usuario, Depends(require_rol("admin", "manager"))],
    manager_id: int | None = None,
):
    query = select(Pago).options(selectinload(Pago.usuario)).order_by(Pago.creado_en.desc())
    if current_user.rol == "manager":
        query = query.where(Pago.usuario_id == current_user.id)
    elif current_user.rol == "admin" and manager_id is not None:
        query = query.where(Pago.usuario_id == manager_id)
    result = await db.execute(query)
    return result.scalars().all()


@router.post("/pagos/{pago_id}/reenviar-factura")
async def reenviar_factura(
    pago_id: int,
    db: SessionDep,
    current_user: Annotated[Usuario, Depends(require_rol("admin", "manager"))],
) -> dict:
    result = await db.execute(
        select(Pago)
        .options(selectinload(Pago.usuario))
        .where(Pago.id == pago_id)
    )
    pago = result.scalar_one_or_none()
    if not pago:
        raise HTTPException(status_code=404, detail="Pago no encontrado")

    if current_user.rol == "manager" and pago.usuario_id != current_user.id:
        raise HTTPException(status_code=403, detail="No tenés permiso para reenviar esta factura")

    email_destino = pago.usuario.email if pago.usuario else None
    if not email_destino:
        raise HTTPException(status_code=502, detail="El usuario del pago no tiene email registrado")

    # ponytail: reenvío sin contador de envíos; solo se reusa el flag
    ok = AlertService.enviar_factura_pago(
        email_destino,
        pago.plan_nombre,
        pago.monto,
        pago.moneda,
        pago.creado_en,
        pago.hosted_invoice_url,
    )
    if not ok:
        raise HTTPException(status_code=502, detail="No se pudo enviar la factura")

    pago.email_factura_enviado = True
    await db.commit()
    return {"ok": True}


@router.get("/admin/suscripciones", response_model=list[SuscripcionAdminOut])
async def listar_suscripciones_admin(
    db: SessionDep,
    current_user: AdminDep,
):
    result = await db.execute(
        select(Suscripcion)
        .options(selectinload(Suscripcion.plan), selectinload(Suscripcion.usuario))
        .order_by(Suscripcion.creado_en.desc())
    )
    suscripciones = result.scalars().all()
    return [
        SuscripcionAdminOut(
            id=s.id,
            usuario_id=s.usuario_id,
            usuario_email=s.usuario.email if s.usuario else "",
            plan_id=s.plan_id,
            metodo=s.metodo,
            estado=s.estado,
            fecha_inicio=s.fecha_inicio,
            proximo_pago=s.proximo_pago,
            fecha_fin=s.fecha_fin,
            creado_en=s.creado_en,
            plan=s.plan,
        )
        for s in suscripciones
    ]


def _map_stripe_status(stripe_status: str) -> str:
    mapping = {
        "active": "active",
        "past_due": "past_due",
        "unpaid": "past_due",
        "canceled": "cancelled",
        "incomplete": "pending",
        "incomplete_expired": "expired",
        "trialing": "active",
        "paused": "active",
    }
    return mapping.get(stripe_status, "unknown")


async def _enviar_factura_pago_y_marcar(pago: Pago, email_destino: str, db) -> None:
    # ponytail: sin reintentos ni colas; el fallo de email nunca rompe el flujo del pago
    try:
        if pago.gateway_pago_id:
            replay = await db.execute(
                select(Pago.id).where(
                    Pago.gateway_pago_id == pago.gateway_pago_id,
                    Pago.email_factura_enviado == True,  # noqa: E712
                    Pago.id != pago.id,
                )
            )
            if replay.scalar_one_or_none():
                logger.info("factura_ya_enviada_replay", gateway_pago_id=pago.gateway_pago_id)
                return

        ok = AlertService.enviar_factura_pago(
            email_destino,
            pago.plan_nombre,
            pago.monto,
            pago.moneda,
            pago.creado_en,
            pago.hosted_invoice_url,
        )
        if ok:
            pago.email_factura_enviado = True
            await db.commit()
            logger.info("factura_pago_marcada_enviada", pago_id=pago.id)
    except Exception as e:  # noqa: BLE001
        logger.error("factura_pago_trigger_error", pago_id=pago.id, error=str(e))
