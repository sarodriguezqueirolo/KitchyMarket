---
type: community
members: 19
---

# Scheduler & Admin Alerts

**Members:** 19 nodes

## Members
- [[AdminDep]] - code
- [[Ejecuta una coroutine en background de forma segura - Mantiene referencia…]] - rationale - src/services/scheduler.py
- [[Envía email recordatorio de pago próximo.]] - rationale - src/services/scheduler.py
- [[Fuerza manualmente una verificación de stock y envío de alertas en background.…]] - rationale - src/routers/admin_alertas.py
- [[Fuerza una verificación manual de alertas (para pruebas).]] - rationale - src/services/scheduler.py
- [[Inicia el scheduler de tareas periódicas.]] - rationale - src/services/scheduler.py
- [[Revisa suscripciones por transferencia cada 24h - Si proximo_pago ya pasó →…]] - rationale - src/services/scheduler.py
- [[Scheduler de tareas periódicas - Verificación de stock bajo cada 24h -…]] - rationale - src/services/scheduler.py
- [[_enviar_recordatorio_pago()]] - code - src/services/scheduler.py
- [[_verificar_y_alertar_productos()]] - code - src/services/scheduler.py
- [[_verificar_y_alertar_rendimientos()]] - code - src/services/scheduler.py
- [[forzar_alertas()]] - code - src/routers/admin_alertas.py
- [[forzar_verificacion()]] - code - src/services/scheduler.py
- [[post]] - code
- [[run_background_task()]] - code - src/services/scheduler.py
- [[scheduler.py]] - code - src/services/scheduler.py
- [[start_scheduler()]] - code - src/services/scheduler.py
- [[verificar_stock_todos_productos()]] - code - src/services/scheduler.py
- [[verificar_suscripciones_transferencia()]] - code - src/services/scheduler.py

## Live Query (requires Dataview plugin)

```dataview
TABLE source_file, type FROM #community/Scheduler__Admin_Alerts
SORT file.name ASC
```

## Connections to other communities
- 10 edges to [[_COMMUNITY_FastAPI App Bootstrap]]
- 5 edges to [[_COMMUNITY_Order & Dish Models]]
- 1 edge to [[_COMMUNITY_DB Schema & Seeds]]
- 1 edge to [[_COMMUNITY_Product & Order Management]]
- 1 edge to [[_COMMUNITY_Alert & Email Service]]
- 1 edge to [[_COMMUNITY_Auth & Login Security]]

## Top bridge nodes
- [[scheduler.py]] - degree 22, connects to 5 communities
- [[forzar_verificacion()]] - degree 8, connects to 2 communities
- [[start_scheduler()]] - degree 6, connects to 1 community
- [[forzar_alertas()]] - degree 5, connects to 1 community