---
type: community
members: 43
---

# Payment & Subscription APIs

**Members:** 43 nodes

## Members
- [[Admin cancela cualquier suscripción (Stripe, transferencia o manual).]] - rationale - src/routers/payments.py
- [[AdminDep_3]] - code
- [[Dependency para verificar que el usuario tenga uno de los roles especificados.…]] - rationale - src/db/connection.py
- [[Depends_3]] - code
- [[Esquema de salida para una suscripción (vista admin con email del usuario).]] - rationale - src/schemas/schemas.py
- [[Esquema de salida para una suscripción.]] - rationale - src/schemas/schemas.py
- [[ManagerDep_1]] - code
- [[Pago]] - code - src/db/models.py
- [[Request_2]] - code
- [[SessionDep_7]] - code
- [[SuscripcionAdminOut]] - code - src/schemas/schemas.py
- [[SuscripcionOut]] - code - src/schemas/schemas.py
- [[_desactivar_usuario_por_grace_period()]] - code - src/routers/payments.py
- [[_enviar_factura_pago_y_marcar()]] - code - src/routers/payments.py
- [[_get_active_subscription()]] - code - src/routers/payments.py
- [[_handle_checkout_completed()]] - code - src/routers/payments.py
- [[_handle_invoice_payment_failed()]] - code - src/routers/payments.py
- [[_handle_invoice_payment_succeeded()]] - code - src/routers/payments.py
- [[_handle_subscription_deleted()]] - code - src/routers/payments.py
- [[_handle_subscription_updated()]] - code - src/routers/payments.py
- [[_map_stripe_status()]] - code - src/routers/payments.py
- [[cambiar_plan()]] - code - src/routers/payments.py
- [[cancel_subscription()]] - code - src/services/payments/stripe_service.py
- [[cancelar_mi_suscripcion()]] - code - src/routers/payments.py
- [[cancelar_suscripcion_admin()]] - code - src/routers/payments.py
- [[confirmar_transferencia()]] - code - src/routers/payments.py
- [[construct_webhook_event()]] - code - src/services/payments/stripe_service.py
- [[crear_checkout_session()]] - code - src/routers/payments.py
- [[create_checkout_session()]] - code - src/services/payments/stripe_service.py
- [[get_8]] - code
- [[grace_period_expired()]] - code - src/services/payments/stripe_service.py
- [[historial_pagos()]] - code - src/routers/payments.py
- [[listar_planes_publicos()]] - code - src/routers/payments.py
- [[listar_suscripciones_admin()]] - code - src/routers/payments.py
- [[mi_suscripcion()]] - code - src/routers/payments.py
- [[parse_subscription_data()]] - code - src/services/payments/stripe_service.py
- [[payments.py]] - code - src/routers/payments.py
- [[post_6]] - code
- [[reenviar_factura()]] - code - src/routers/payments.py
- [[require_rol()]] - code - src/db/connection.py
- [[stripe_service.py]] - code - src/services/payments/stripe_service.py
- [[stripe_webhook()]] - code - src/routers/payments.py
- [[update_subscription_plan()]] - code - src/services/payments/stripe_service.py

## Live Query (requires Dataview plugin)

```dataview
TABLE source_file, type FROM #community/Payment__Subscription_APIs
SORT file.name ASC
```

## Connections to other communities
- 8 edges to [[_COMMUNITY_FastAPI App Bootstrap]]
- 7 edges to [[_COMMUNITY_Order & Dish Models]]
- 7 edges to [[_COMMUNITY_Pydantic Schemas & DTOs]]
- 5 edges to [[_COMMUNITY_DB Schema & Seeds]]
- 3 edges to [[_COMMUNITY_Auth & Login Security]]
- 3 edges to [[_COMMUNITY_Alert & Email Service]]
- 2 edges to [[_COMMUNITY_Admin Cajero CRUD]]
- 2 edges to [[_COMMUNITY_Product & Order Management]]

## Top bridge nodes
- [[payments.py]] - degree 45, connects to 6 communities
- [[require_rol()]] - degree 10, connects to 3 communities
- [[stripe_service.py]] - degree 9, connects to 2 communities
- [[reenviar_factura()]] - degree 7, connects to 2 communities
- [[grace_period_expired()]] - degree 6, connects to 2 communities