# Graph Report - /home/tatin/Proyectos/Kitchy  (2026-08-10)

## Corpus Check
- 161 files · ~83,194 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 1299 nodes · 2818 edges · 81 communities (66 shown, 15 thin omitted)
- Extraction: 96% EXTRACTED · 4% INFERRED · 0% AMBIGUOUS · INFERRED: 112 edges (avg confidence: 0.56)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- DB Schema & Seeds
- Pydantic Schemas & DTOs
- Admin Cajero CRUD
- Product & Order Management
- Order & Dish Models
- Payment & Subscription APIs
- FastAPI App Bootstrap
- Alert & Email Service
- Unit Conversion Utilities
- Frontend Error Handling
- Authentication Endpoints
- Rendimiento Unit Tests
- Numpad & Modal Components
- Auth & Login Security
- Animated UI Components
- Auth Integration Tests
- Rendimiento API Endpoints
- ESLint & Linting Config
- Navigation & Date Filters
- Plato API Endpoints
- DB Connection Unit Tests
- Auth Context & Routing
- Frontend HTTP & Export Libs
- Order Management Endpoints
- Email Styles & Verification
- Form & Order Hooks
- Config Unit Tests
- Scheduler & Admin Alerts
- Authentication Forms
- Payment Receipt Emails
- Payment Reminder Emails
- Stock Alert Emails
- Token Lifecycle Tests
- Password Reset Emails
- Stock Groups API
- Product Model Unit Tests
- Middleware & Observability
- Token Refresh Tests
- Onboarding Integration Tests
- Email Server & Templates
- Frontend Build Config
- Order Model Unit Tests
- Alembic Migration Env
- User Model Unit Tests
- Manager Alert Config
- Product Integration Tests
- Plato Output Schemas
- Stripe Plan Sync
- Docker Entrypoint
- Framer Motion Dep
- React Hook Form Dep
- Prop Types Dep
- React Core Dep
- React DOM Dep
- React Router Dep
- TypeScript React Types
- Vite Plugin React
- Frontend Start Script
- Python Package Metadata

## God Nodes (most connected - your core abstractions)
1. `Usuario` - 86 edges
2. `hash_password()` - 51 edges
3. `Producto` - 45 edges
4. `useAuth()` - 39 edges
5. `AlertService` - 31 edges
6. `get_current_user()` - 25 edges
7. `Base` - 24 edges
8. `normalizar_cantidad()` - 23 edges
9. `TestProductoModel` - 21 edges
10. `Plato` - 19 edges

## Surprising Connections (you probably didn't know these)
- `TestOrdenModel` --uses--> `Base`  [INFERRED]
  tests/unit/test_db_models.py → src/db/models.py
- `TestProductoModel` --uses--> `Base`  [INFERRED]
  tests/unit/test_db_models.py → src/db/models.py
- `TestUsuarioModel` --uses--> `Base`  [INFERRED]
  tests/unit/test_db_models.py → src/db/models.py
- `TestOrdenModel` --uses--> `Producto`  [INFERRED]
  tests/unit/test_db_models.py → src/db/models.py
- `TestProductoModel` --uses--> `Producto`  [INFERRED]
  tests/unit/test_db_models.py → src/db/models.py

## Import Cycles
- None detected.

## Communities (81 total, 15 thin omitted)

### Community 0 - "DB Schema & Seeds"
Cohesion: 0.05
Nodes (65): seed(), Plan, Usuario, activar_usuario(), asignar_plan(), crear_manager(), desactivar_usuario(), editar_manager() (+57 more)

### Community 1 - "Pydantic Schemas & DTOs"
Cohesion: 0.04
Nodes (72): AlertaConfigOut, AlertaConfigUpdate, CajeroCreate, CajeroManagerCreate, CajeroOut, DiaReporte, EliminarRendimientoImpactoOut, EliminarRendimientoRequest (+64 more)

### Community 2 - "Admin Cajero CRUD"
Cohesion: 0.06
Nodes (67): crear_cajero_admin(), editar_cajero_admin(), eliminar_cajero_admin(), eliminar_cajero_directo(), listar_cajeros_de_manager(), AdminDep, delete, get (+59 more)

### Community 3 - "Product & Order Management"
Cohesion: 0.07
Nodes (42): _aplicar_stock(), Descuenta stock bruto Y trabajado., actualizar_producto(), crear_producto(), eliminar_producto(), eliminar_producto_fisico(), listar_productos(), obtener_producto() (+34 more)

### Community 4 - "Order & Dish Models"
Cohesion: 0.07
Nodes (21): DeclarativeBase, Base, Orden, OrdenDetalle, Plato, PlatoIngrediente, Producto, Tabla intermedia que define la receta de cada plato. Flujo de conversión: -… (+13 more)

### Community 5 - "Payment & Subscription APIs"
Cohesion: 0.12
Nodes (41): Dependency para verificar que el usuario tenga uno de los roles especificados.…, require_rol(), Pago, cambiar_plan(), cancelar_mi_suscripcion(), cancelar_suscripcion_admin(), confirmar_transferencia(), crear_checkout_session() (+33 more)

### Community 6 - "FastAPI App Bootstrap"
Cohesion: 0.08
Nodes (28): BaseSettings, FastAPI, health_check(), health_ready(), lifespan(), main(), get, Health check de disponibilidad: verifica DB + servicios externos. (+20 more)

### Community 7 - "Alert & Email Service"
Cohesion: 0.12
Nodes (9): AlertService, Envía recordatorio de pago próximo por transferencia., Envía el recibo de pago (payment-receipt) al cliente., make_manager(), make_producto(), TestActivacionCanales, TestEnviarFacturaPago, TestGetEmailConfig (+1 more)

### Community 8 - "Unit Conversion Utilities"
Cohesion: 0.09
Nodes (12): convertir_a_base(), _get_familia(), normalizar_cantidad(), Decimal, Retorna la familia a la que pertenece una unidad para validación cruzada., Verifica si dos unidades son compatibles (misma familia o idénticas)., Redondea una cantidad según las reglas de negocio de su unidad. Ejemplos:…, Convierte una cantidad desde la unidad de receta a la unidad base del producto… (+4 more)

### Community 9 - "Frontend Error Handling"
Cohesion: 0.07
Nodes (21): App(), ErrorBoundary, AdminCajeros(), AdminSuscripciones(), estadoBadge(), HistorialPagos(), Login(), ManagerAlertas() (+13 more)

### Community 10 - "Authentication Endpoints"
Cohesion: 0.10
Nodes (35): OAuth2PasswordRequestForm, get_me(), google_callback(), google_login(), login(), BaseModel, Depends, get (+27 more)

### Community 11 - "Rendimiento Unit Tests"
Cohesion: 0.07
Nodes (20): make_rendimiento(), reconvertir siempre devuelve más bruto que reponer cuando porcentaje < 1, descartar: el stock del producto no cambia, El stock bruto aumenta correctamente tras reconvertir, El stock bruto aumenta con el valor directo en modo reponer, 4kg brutos al 75% → 3kg trabajados, Sin merma: 5kg al 100% → 5kg trabajados, 10kg al 50% → 5kg trabajados (+12 more)

### Community 12 - "Numpad & Modal Components"
Cohesion: 0.12
Nodes (22): GruposModal(), NumericNumpad(), NumpadModal(), useNumpad(), usePlatoForm(), usePlatos(), defaultValues, useProductoForm() (+14 more)

### Community 13 - "Auth & Login Security"
Cohesion: 0.12
Nodes (7): datetime, LoginBlocker, RateLimiter, verify_oauth_state(), TestLoginBlocker, TestOAuthState, TestRateLimiter

### Community 14 - "Animated UI Components"
Cohesion: 0.17
Nodes (19): AlertModal(), AnimatedCard(), AnimatedHoverRow(), AnimatedTableBody(), containerVariants, hoverRowVariants, itemVariants, PremiumSelect() (+11 more)

### Community 15 - "Auth Integration Tests"
Cohesion: 0.12
Nodes (6): asyncio, TestAuthAcceso, TestAuthLogin, TestOrdenes, TestPlatos, TestProductos

### Community 16 - "Rendimiento API Endpoints"
Cohesion: 0.18
Nodes (24): description, actualizar_rendimiento(), _check_permiso(), consultar_impacto_eliminacion(), crear_rendimiento(), eliminar_rendimiento(), _get_rendimiento_o_404(), listar_rendimientos() (+16 more)

### Community 17 - "ESLint & Linting Config"
Cohesion: 0.09
Nodes (23): eslint, @eslint/js, eslint-plugin-react-hooks, eslint-plugin-react-refresh, devDependencies, eslint, @eslint/js, eslint-plugin-react-hooks (+15 more)

### Community 18 - "Navigation & Date Filters"
Cohesion: 0.13
Nodes (15): AnimatedList(), AnimatedTableRow(), DateRangeFilter(), getClasses(), Navbar(), RestartTutorialButton(), ThemeToggle(), useDarkMode() (+7 more)

### Community 19 - "Plato API Endpoints"
Cohesion: 0.14
Nodes (23): oauth2_scheme, get_current_user(), Depends, SessionDep, actualizar_plato(), crear_plato(), eliminar_plato(), eliminar_plato_fisico() (+15 more)

### Community 20 - "DB Connection Unit Tests"
Cohesion: 0.09
Nodes (12): Verifica que DB_URL contiene postgresql, Verifica que DB_URL tiene el formato correcto, Verifica que DB_URL tiene usuario, Verifica que DB_URL no está mutado con XX, Verifica que DB_URL no termina con XX, Verifica que engine no es None, Verifica que engine tiene configurado pool, Verifica que engine.echo es False (+4 more)

### Community 21 - "Auth Context & Routing"
Cohesion: 0.18
Nodes (13): Modal(), ProtectedRoute(), AuthContext, AuthProvider(), useAuth(), useManagers(), useProductos(), OAuthCallback() (+5 more)

### Community 22 - "Frontend HTTP & Export Libs"
Cohesion: 0.10
Nodes (21): axios, exceljs, file-saver, dependencies, axios, exceljs, file-saver, lucide-react (+13 more)

### Community 23 - "Order Management Endpoints"
Cohesion: 0.16
Nodes (21): date, _aplicar_filtros_orden(), _apply_owner_filter(), cancelar_orden(), _cargar_orden_completa(), crear_orden(), listar_ordenes(), _obtener_plato() (+13 more)

### Community 24 - "Email Styles & Verification"
Cohesion: 0.12
Nodes (19): BRAND_COLOR, BRAND_LIGHT, BUTTON_BG, LOGO_URL_DEFAULT, YEAR, button, container, contentSection (+11 more)

### Community 25 - "Form & Order Hooks"
Cohesion: 0.12
Nodes (13): emptyForm, useOrdenesForm(), emptyForm, ordenItemSchema, ordenSchema, ingredienteSchema, platoSchema, api (+5 more)

### Community 26 - "Config Unit Tests"
Cohesion: 0.10
Nodes (10): Verifica que SECRET_KEY está definida, Verifica que POSTGRES_USER no está vacío, Verifica que POSTGRES_PASSWORD no está vacío, Verifica que POSTGRES_DB no está vacío, Verifica que model_config no es None, Verifica que env_file es exactamente '.env, Verifica que env_file_encoding es exactamente 'utf-8, Verifica que extra es exactamente 'ignore (+2 more)

### Community 27 - "Scheduler & Admin Alerts"
Cohesion: 0.15
Nodes (18): forzar_alertas(), AdminDep, post, Fuerza manualmente una verificación de stock y envío de alertas en background.…, _enviar_recordatorio_pago(), forzar_verificacion(), Scheduler de tareas periódicas: - Verificación de stock bajo cada 24h -…, Revisa suscripciones por transferencia cada 24h: - Si proximo_pago ya pasó →… (+10 more)

### Community 28 - "Authentication Forms"
Cohesion: 0.29
Nodes (10): FieldError(), LoginForm(), RecoverForm(), RegisterForm(), loginSchema, recuperarPasswordSchema, registerSchema, resetPasswordSchema (+2 more)

### Community 29 - "Payment Receipt Emails"
Cohesion: 0.12
Nodes (15): container, contentSection, divider, footer, footerBrand, footerText, headerBg, heading (+7 more)

### Community 30 - "Payment Reminder Emails"
Cohesion: 0.12
Nodes (15): container, contentSection, divider, footer, footerBrand, footerText, headerBg, heading (+7 more)

### Community 31 - "Stock Alert Emails"
Cohesion: 0.12
Nodes (15): container, contentSection, divider, footer, footerBrand, footerText, headerBg, heading (+7 more)

### Community 32 - "Token Lifecycle Tests"
Cohesion: 0.20
Nodes (7): create_access_token(), decode_token(), Genera un token JWT firmado de tipo access. Incluye los datos del usuario…, Verifica y decodifica un token JWT. Si el token es inválido o ha expirado,…, TestTokenCicloVida, TestCreateAccessToken, TestDecodeToken

### Community 33 - "Password Reset Emails"
Cohesion: 0.13
Nodes (14): button, container, contentSection, divider, footer, footerBrand, footerText, headerBg (+6 more)

### Community 34 - "Stock Groups API"
Cohesion: 0.18
Nodes (14): actualizar_grupo(), crear_grupo(), eliminar_grupo(), listar_grupos(), CurrentUser, DbSession, delete, get (+6 more)

### Community 36 - "Middleware & Observability"
Cohesion: 0.18
Nodes (13): observability_middleware(), Request, rate_limit_middleware(), middleware, get_client_ip(), client(), db_session(), mock_scheduler() (+5 more)

### Community 37 - "Token Refresh Tests"
Cohesion: 0.22
Nodes (7): create_refresh_token(), Decodifica y verifica que el token sea de type='access'. Retorna None si no es…, Genera un token JWT de larga duración (refresh). Incluye type='refresh' y exp…, Decodifica y verifica que el token sea de type='refresh'. Retorna None si no es…, verify_access_token(), verify_refresh_token(), TestRefreshTokens

### Community 38 - "Onboarding Integration Tests"
Cohesion: 0.44
Nodes (11): crear_usuario(), get_token(), limpiar_datos(), asyncio, Vacía las tablas de conteo para que el test sea determinista (BD compartida…, test_estado_onboarding_cajero_denegado(), test_estado_onboarding_con_datos(), test_estado_onboarding_manager() (+3 more)

### Community 39 - "Email Server & Templates"
Cohesion: 0.25
Nodes (8): app, TEMPLATES, PaymentReceiptEmail(), PaymentReminderEmail(), ResetPasswordEmail(), StockAlertEmail(), VerificationEmail(), TEMPLATES

### Community 40 - "Frontend Build Config"
Cohesion: 0.18
Nodes (10): name, private, scripts, build, dev, email:dev, lint, preview (+2 more)

### Community 42 - "Alembic Migration Env"
Cohesion: 0.28
Nodes (8): Connection, do_run_migrations(), Run migrations in 'offline' mode. This configures the context with just a URL…, In this scenario we need to create an Engine and associate a connection with…, Run migrations in 'online' mode., run_async_migrations(), run_migrations_offline(), run_migrations_online()

### Community 44 - "Manager Alert Config"
Cohesion: 0.25
Nodes (8): actualizar_config_alertas(), obtener_config_alertas(), CurrentUser, DbSession, get, patch, Retorna la configuración de alertas del manager autenticado., Actualiza la configuración de alertas del manager autenticado.

### Community 45 - "Product Integration Tests"
Cohesion: 0.40
Nodes (5): asyncio, Verifica creación de producto usando el fixture auth_headers., Verifica que no se puede acceder sin token., test_crear_producto_autorizado(), test_listar_productos_no_autorizado()

### Community 46 - "Plato Output Schemas"
Cohesion: 0.50
Nodes (4): PlatoOut, PlatoRelacionesOut, Representación básica de un plato para respuestas simples., Extiende PlatoOut para incluir la receta completa.

## Knowledge Gaps
- **135 isolated node(s):** `entrypoint.sh script`, `TEMPLATES`, `app`, `name`, `private` (+130 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **15 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Usuario` connect `DB Schema & Seeds` to `Admin Cajero CRUD`, `Product Model Unit Tests`, `Order & Dish Models`, `Payment & Subscription APIs`, `FastAPI App Bootstrap`, `Onboarding Integration Tests`, `Order Model Unit Tests`, `Authentication Endpoints`, `User Model Unit Tests`, `Rendimiento API Endpoints`, `Plato API Endpoints`, `Order Management Endpoints`, `Scheduler & Admin Alerts`?**
  _High betweenness centrality (0.099) - this node is a cross-community bridge._
- **Why does `Producto` connect `Order & Dish Models` to `DB Schema & Seeds`, `Product & Order Management`, `Product Model Unit Tests`, `FastAPI App Bootstrap`, `Alert & Email Service`, `Onboarding Integration Tests`, `Order Model Unit Tests`, `User Model Unit Tests`, `Rendimiento API Endpoints`, `Scheduler & Admin Alerts`?**
  _High betweenness centrality (0.035) - this node is a cross-community bridge._
- **Are the 11 inferred relationships involving `Usuario` (e.g. with `RefreshTokenRequest` and `TestAdminPlan`) actually correct?**
  _`Usuario` has 11 INFERRED edges - model-reasoned connections that need verification._
- **Are the 9 inferred relationships involving `Producto` (e.g. with `AlertService` and `StockService`) actually correct?**
  _`Producto` has 9 INFERRED edges - model-reasoned connections that need verification._
- **What connects `entrypoint.sh script`, `TEMPLATES`, `app` to the rest of the system?**
  _135 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `DB Schema & Seeds` be split into smaller, more focused modules?**
  _Cohesion score 0.05388151174668029 - nodes in this community are weakly interconnected._
- **Should `Pydantic Schemas & DTOs` be split into smaller, more focused modules?**
  _Cohesion score 0.0410958904109589 - nodes in this community are weakly interconnected._