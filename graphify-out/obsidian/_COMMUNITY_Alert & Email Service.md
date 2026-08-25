---
type: community
members: 41
---

# Alert & Email Service

**Members:** 41 nodes

## Members
- [[dot-_enviar_email_batch_con_config()]] - code - src/services/alerts.py
- [[dot-_enviar_email_brevo()]] - code - src/services/alerts.py
- [[dot-_enviar_email_rendimientos_batch()]] - code - src/services/alerts.py
- [[dot-_enviar_whatsapp_batch_con_config()]] - code - src/services/alerts.py
- [[dot-_enviar_whatsapp_rendimientos_batch()]] - code - src/services/alerts.py
- [[dot-_get_email_config_para_manager()]] - code - src/services/alerts.py
- [[dot-_get_whatsapp_config_para_manager()]] - code - src/services/alerts.py
- [[dot-_render_email_template()]] - code - src/services/alerts.py
- [[dot-enviar_alerta_batch()]] - code - src/services/alerts.py
- [[dot-enviar_alerta_batch_manager()]] - code - src/services/alerts.py
- [[dot-enviar_alerta_rendimientos_batch_manager()]] - code - src/services/alerts.py
- [[dot-enviar_email()]] - code - src/services/alerts.py
- [[dot-enviar_email_batch()]] - code - src/services/alerts.py
- [[dot-enviar_email_reset_password()]] - code - src/services/alerts.py
- [[dot-enviar_email_verificacion()]] - code - src/services/alerts.py
- [[dot-enviar_factura_pago()]] - code - src/services/alerts.py
- [[dot-enviar_recordatorio_pago()]] - code - src/services/alerts.py
- [[dot-enviar_whatsapp()]] - code - src/services/alerts.py
- [[dot-enviar_whatsapp_batch()]] - code - src/services/alerts.py
- [[dot-notificar_stock_bajo()]] - code - src/services/alerts.py
- [[dot-test_ambos_canales_activos()]] - code - tests/unit/test_alerts.py
- [[dot-test_config_manager_fallback_a_env()]] - code - tests/unit/test_alerts.py
- [[dot-test_config_manager_fallback_a_env()_1]] - code - tests/unit/test_alerts.py
- [[dot-test_config_manager_usa_email_propio()]] - code - tests/unit/test_alerts.py
- [[dot-test_config_manager_usa_whatsapp_propio()]] - code - tests/unit/test_alerts.py
- [[dot-test_envia_con_datos_y_template_correctos()]] - code - tests/unit/test_alerts.py
- [[dot-test_fallo_de_brevo_retorna_false()]] - code - tests/unit/test_alerts.py
- [[dot-test_ningún_canal_activo_no_envía()]] - code - tests/unit/test_alerts.py
- [[dot-test_sin_email_destino_no_envia()]] - code - tests/unit/test_alerts.py
- [[dot-test_solo_email_activo()]] - code - tests/unit/test_alerts.py
- [[dot-test_solo_whatsapp_activo()]] - code - tests/unit/test_alerts.py
- [[AlertService]] - code - src/services/alerts.py
- [[Envía el recibo de pago (payment-receipt) al cliente.]] - rationale - src/services/alerts.py
- [[Envía recordatorio de pago próximo por transferencia.]] - rationale - src/services/alerts.py
- [[TestActivacionCanales]] - code - tests/unit/test_alerts.py
- [[TestEnviarFacturaPago]] - code - tests/unit/test_alerts.py
- [[TestGetEmailConfig]] - code - tests/unit/test_alerts.py
- [[TestGetWhatsappConfig]] - code - tests/unit/test_alerts.py
- [[make_manager()]] - code - tests/unit/test_alerts.py
- [[make_producto()]] - code - tests/unit/test_alerts.py
- [[unittest_alerts.py]] - code - tests/unit/test_alerts.py

## Live Query (requires Dataview plugin)

```dataview
TABLE source_file, type FROM #community/Alert__Email_Service
SORT file.name ASC
```

## Connections to other communities
- 9 edges to [[_COMMUNITY_Order & Dish Models]]
- 3 edges to [[_COMMUNITY_Payment & Subscription APIs]]
- 2 edges to [[_COMMUNITY_Authentication Endpoints]]
- 1 edge to [[_COMMUNITY_Scheduler & Admin Alerts]]
- 1 edge to [[_COMMUNITY_Auth & Login Security]]

## Top bridge nodes
- [[AlertService]] - degree 31, connects to 4 communities
- [[dot-enviar_factura_pago()]] - degree 9, connects to 1 community
- [[unittest_alerts.py]] - degree 8, connects to 1 community
- [[dot-enviar_email()]] - degree 5, connects to 1 community
- [[dot-enviar_email_batch()]] - degree 5, connects to 1 community