---
type: community
members: 41
---

# FastAPI App Bootstrap

**Members:** 41 nodes

## Members
- [[AsyncSession]] - code
- [[BaseSettings]] - code
- [[Carga y valida las variables de entorno definidas en el archivo .env. Utiliza…]] - rationale - src/config.py
- [[Configura structlog para salida JSON estructurada por stdout. Integra con el…]] - rationale - src/utils/logging.py
- [[Detiene el scheduler de alertas.]] - rationale - src/services/scheduler.py
- [[Endpoints para la gestión de grupos de stock. Solo admin y manager tienen…]] - rationale - src/routers/stock_grupos.py
- [[Endpoints para que el manager configure sus alertas de email y WhatsApp.]] - rationale - src/routers/manager_alertas.py
- [[Este módulo define los endpoints para la gestión de platos y sus recetas.]] - rationale - src/routers/platos.py
- [[Este módulo define los endpoints para la gestión de productos (materias primas).]] - rationale - src/routers/productos.py
- [[FastAPI]] - code
- [[Health check de disponibilidad verifica DB + servicios externos.]] - rationale - main.py
- [[Inicializa la base de datos con reintentos y logging estructurado.]] - rationale - src/db/connection.py
- [[Módulo centralizado de conversión de unidades para el sistema de inventario…]] - rationale - src/utils/conversiones.py
- [[SessionDep_5]] - code
- [[Settings]] - code - src/config.py
- [[Sobrescribe la dependencia get_db para usar la base de datos de tests.]] - rationale - tests/integration/conftest.py
- [[admin_alertas.py]] - code - src/routers/admin_alertas.py
- [[config.py]] - code - src/config.py
- [[connection.py]] - code - src/db/connection.py
- [[conversiones.py]] - code - src/utils/conversiones.py
- [[get]] - code
- [[get_6]] - code
- [[get_db()]] - code - src/db/connection.py
- [[health_check()]] - code - main.py
- [[health_ready()]] - code - main.py
- [[init_db()]] - code - src/db/connection.py
- [[integrationconftest.py]] - code - tests/integration/conftest.py
- [[lifespan()]] - code - main.py
- [[logging.py]] - code - src/utils/logging.py
- [[main()]] - code - main.py
- [[main.py]] - code - main.py
- [[manager_alertas.py]] - code - src/routers/manager_alertas.py
- [[obtener_estado()]] - code - src/routers/onboarding.py
- [[onboarding.py]] - code - src/routers/onboarding.py
- [[override_get_db()]] - code - tests/integration/conftest.py
- [[platos.py]] - code - src/routers/platos.py
- [[productos.py]] - code - src/routers/productos.py
- [[setup_logging()]] - code - src/utils/logging.py
- [[stock_grupos.py]] - code - src/routers/stock_grupos.py
- [[stop_scheduler()]] - code - src/services/scheduler.py
- [[test_db_connection.py]] - code - tests/unit/test_db_connection.py

## Live Query (requires Dataview plugin)

```dataview
TABLE source_file, type FROM #community/FastAPI_App_Bootstrap
SORT file.name ASC
```

## Connections to other communities
- 25 edges to [[_COMMUNITY_Order & Dish Models]]
- 14 edges to [[_COMMUNITY_DB Schema & Seeds]]
- 14 edges to [[_COMMUNITY_Pydantic Schemas & DTOs]]
- 11 edges to [[_COMMUNITY_Plato API Endpoints]]
- 10 edges to [[_COMMUNITY_Admin Cajero CRUD]]
- 10 edges to [[_COMMUNITY_Scheduler & Admin Alerts]]
- 8 edges to [[_COMMUNITY_Payment & Subscription APIs]]
- 8 edges to [[_COMMUNITY_Unit Conversion Utilities]]
- 8 edges to [[_COMMUNITY_Product & Order Management]]
- 7 edges to [[_COMMUNITY_Middleware & Observability]]
- 5 edges to [[_COMMUNITY_Auth & Login Security]]
- 4 edges to [[_COMMUNITY_Authentication Endpoints]]
- 4 edges to [[_COMMUNITY_Rendimiento API Endpoints]]
- 4 edges to [[_COMMUNITY_Stock Groups API]]
- 2 edges to [[_COMMUNITY_Manager Alert Config]]
- 2 edges to [[_COMMUNITY_Plato Output Schemas]]
- 1 edge to [[_COMMUNITY_Alembic Migration Env]]
- 1 edge to [[_COMMUNITY_Config Unit Tests]]
- 1 edge to [[_COMMUNITY_Token Refresh Tests]]
- 1 edge to [[_COMMUNITY_Stripe Plan Sync]]
- 1 edge to [[_COMMUNITY_DB Connection Unit Tests]]

## Top bridge nodes
- [[connection.py]] - degree 32, connects to 11 communities
- [[main.py]] - degree 31, connects to 9 communities
- [[productos.py]] - degree 26, connects to 7 communities
- [[platos.py]] - degree 23, connects to 6 communities
- [[FastAPI]] - degree 18, connects to 6 communities