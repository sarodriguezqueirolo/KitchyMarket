---
source_file: "src/routers/payments.py"
type: "code"
community: "Payment & Subscription APIs"
location: "L1"
tags:
  - graphify/code
  - graphify/EXTRACTED
  - community/Payment__Subscription_APIs
---

# payments.py

## Connections
- [[AlertService]] - `imports` [EXTRACTED]
- [[FastAPI]] - `imports_from` [EXTRACTED]
- [[Pago]] - `imports` [EXTRACTED]
- [[PagoOut]] - `imports` [EXTRACTED]
- [[Plan]] - `imports` [EXTRACTED]
- [[PlanOut]] - `imports` [EXTRACTED]
- [[Suscripcion]] - `imports` [EXTRACTED]
- [[SuscripcionAdminOut]] - `imports` [EXTRACTED]
- [[SuscripcionOut]] - `imports` [EXTRACTED]
- [[Usuario]] - `imports` [EXTRACTED]
- [[_desactivar_usuario_por_grace_period()]] - `contains` [EXTRACTED]
- [[_enviar_factura_pago_y_marcar()]] - `contains` [EXTRACTED]
- [[_get_active_subscription()]] - `contains` [EXTRACTED]
- [[_handle_checkout_completed()]] - `contains` [EXTRACTED]
- [[_handle_invoice_payment_failed()]] - `contains` [EXTRACTED]
- [[_handle_invoice_payment_succeeded()]] - `contains` [EXTRACTED]
- [[_handle_subscription_deleted()]] - `contains` [EXTRACTED]
- [[_handle_subscription_updated()]] - `contains` [EXTRACTED]
- [[_map_stripe_status()]] - `contains` [EXTRACTED]
- [[alerts.py]] - `imports_from` [EXTRACTED]
- [[cambiar_plan()]] - `contains` [EXTRACTED]
- [[cancel_subscription()]] - `imports` [EXTRACTED]
- [[cancelar_mi_suscripcion()]] - `contains` [EXTRACTED]
- [[cancelar_suscripcion_admin()]] - `contains` [EXTRACTED]
- [[config.py]] - `imports_from` [EXTRACTED]
- [[confirmar_transferencia()]] - `contains` [EXTRACTED]
- [[connection.py]] - `imports_from` [EXTRACTED]
- [[construct_webhook_event()]] - `imports` [EXTRACTED]
- [[crear_checkout_session()]] - `contains` [EXTRACTED]
- [[create_checkout_session()]] - `imports` [EXTRACTED]
- [[datetime]] - `imports_from` [EXTRACTED]
- [[grace_period_expired()]] - `imports` [EXTRACTED]
- [[historial_pagos()]] - `contains` [EXTRACTED]
- [[listar_planes_publicos()]] - `contains` [EXTRACTED]
- [[listar_suscripciones_admin()]] - `contains` [EXTRACTED]
- [[main.py]] - `imports_from` [EXTRACTED]
- [[mi_suscripcion()]] - `contains` [EXTRACTED]
- [[models.py]] - `imports_from` [EXTRACTED]
- [[parse_subscription_data()]] - `imports` [EXTRACTED]
- [[reenviar_factura()]] - `contains` [EXTRACTED]
- [[require_rol()]] - `imports` [EXTRACTED]
- [[schemas.py]] - `imports_from` [EXTRACTED]
- [[stripe_service.py]] - `imports_from` [EXTRACTED]
- [[stripe_webhook()]] - `contains` [EXTRACTED]
- [[update_subscription_plan()]] - `imports` [EXTRACTED]

#graphify/code #graphify/EXTRACTED #community/Payment__Subscription_APIs