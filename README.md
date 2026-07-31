# Kitchy — Gestión Inteligente de Restaurantes

**La mayoría de los restaurantes no sabe cuánto le cuesta realmente un plato.** Calcular «harina + huevo + aceite» es fácil. Pero cuando pelás, deshuesás, limpiás y procesás ingredientes, perdés entre un 15% y un 40% de producto. Esa merma rara vez entra en la cuenta. Kitchy la calcula automáticamente: conecta cada receta con el rendimiento real del ingrediente, y te da el costo exacto y el margen en tiempo real.

---

## Por qué importa

- **Costeo real con merma** — cada plato refleja el costo del producto bruto necesario, no solo la cantidad neta. Sin sorpresas a fin de mes.
- **Alertas proactivas de stock** — si un ingrediente baja del mínimo, te avisa por email y WhatsApp antes de que te quedes sin poder vender.
- **Multi-tenant SaaS con planes** — cada manager puede gestionar múltiples negocios (grupos de stock) con inventarios, platos y cajeros independientes, limitados por el plan contratado.
- **Cobro integrado con Stripe y transferencia** — los managers contratan y pagan su plan sin fricción. Ciclo de vida completo: activación, morosidad, cancelación y reembolso.
- **Onboarding guiado y manual de usuario** — los managers nuevos completan pasos guiados (producto → plato → orden) y tienen un manual de 9 secciones siempre disponible en `/manual`.

---

## Stack Tecnológico

| Capa | Tecnología |
|---|---|
| Frontend | React + Vite + Tailwind CSS |
| Validación Frontend | Zod + React Hook Form |
| Backend | FastAPI (Python) |
| Base de datos | PostgreSQL 16 |
| ORM | SQLAlchemy 2.0 |
| Migraciones | Alembic |
| Autenticación | JWT (python-jose + passlib) |
| Gestor de paquetes | uv |
| Contenedores | Docker + Docker Compose |

---

## Inicio rápido

### Requisitos
- Docker y Docker Compose instalados

### Instalación

```bash
# Clonar el repositorio
git clone https://github.com/sarodriguezqueirolo/inventario-restaurante.git
cd inventario-restaurante

# Configurar variables de entorno
cp .env.example .env
# Edita .env con tus credenciales

# Levantar el proyecto
docker compose up --build
```

### URLs disponibles

| Servicio | URL |
|---|---|
| Frontend | http://localhost:5173 |
| Backend API | http://localhost:8000 |
| Documentación API | http://localhost:8000/docs |

---

## Funcionalidades

### Gestión de inventario y recetas

- **Gestión de productos** — control de stock con unidades personalizadas, soft-delete y borrado total.
- **Recetas y platos** — composición de platos a partir de ingredientes con conversión de unidades (kg ↔ g) y validaciones preventivas (alerta de precio 0). Soporte para soft-delete y borrado físico.
- **Control de Rendimientos y Merma** — Registro del aprovechamiento de productos brutos (ej: Papa → Papa Pelada al 75%). Permite "procesar" stock bruto para generar stock trabajado independiente.
- **Costeo Preciso con Merma** — Las recetas calculan automáticamente el costo real basándose en el producto bruto necesario para obtener la cantidad neta trabajada. Incluye resumen de costos y margen en tiempo real durante la edición.
- **Reposición Inteligente de Merma** — Al eliminar un rendimiento con stock trabajado, el sistema ofrece un modal interactivo para decidir el destino del inventario: reconvertir, reponer, o descartar.
- **Grupos de Stock** — Organización de productos y platos en grupos personalizados. Límites según plan (básico: 1, profesional: 2, enterprise: 5).
- **Aislamiento y Filtrado Jerárquico** — Sistema de filtros "Manager → Negocio" en Inventario, Menú y Rendimientos con animaciones suaves y visibilidad condicional.
- **Consultas Optimizadas** — Uso exhaustivo de `selectinload` en SQLAlchemy (incluyendo relaciones profundas como `grupo`, `ingredientes` y `rendimiento`) para evitar lazy-loading.

### Ventas y órdenes

- **Órdenes y ventas** — ciclo completo de venta con estados (pendiente → pagado | cancelado) y reversión automática de stock.
- **Dashboard de analytics** — gráfico de ventas por fecha con ingresos, unidades vendidas y ranking de platos, con filtros de fecha y manager.
- **Filtrado y Exportación** — buscador avanzado de ventas por estado y rango de fechas, con exportación nativa a **Excel (.xlsx)**.

### Alertas y notificaciones

- **Alertas proactivas de Stock** — notificaciones batch cada 24h por email y WhatsApp (CallMeBot) cuando el stock baja del umbral crítico, acumulando todos los productos bajo mínimo en un solo mensaje.
- **Email transaccionales con React Email** — verificación de cuenta, recuperación de contraseña, alertas de stock y recibos de pago con diseño HTML profesional (logo Kitchy, tipografía Roboto, acentos visuales). Envío vía Brevo API con fallback a texto plano.
- **Configuración de Alertas por Manager** — cada manager configura sus propias alertas (email/WhatsApp) y filtra por grupo de stock específico.
- **Email de recibo automático al cobrar** — cada pago genera un recibo con el template `PaymentReceiptEmail`. Reenvío manual desde el historial vía `POST /pagos/{id}/reenviar-factura`.

### Autenticación y seguridad

- **Autenticación JWT con tres roles** — `admin`, `manager` y `cajero`.
- **Autenticación con Google (OAuth2)** — login y registro con cuenta de Google, auto-link por email. Usuarios OAuth sin contraseña. Anti-CSRF con estado JWT + cookie httponly.
- **Refresh tokens JWT** — access token 15 min + refresh 7 días con rotación automática. Interceptor axios con auto-refresh transparente.
- **Rate limiting y bloqueo de login** — 10 req/min en endpoints de auth, bloqueo de 15 min tras 5 intentos fallidos.
- **Autoregistro de Managers** — creación de cuenta con verificación obligatoria por email (token JWT de 30 min).
- **Recuperación de Contraseña** — reseteo seguro mediante tokens JWT de un solo uso con expiración.

### Suscripciones y pagos (Stripe + Transferencia)

- **Sistema completo de suscripciones SaaS** — planes (Básico 9.99€, Profesional 19.99€, Enterprise 49.99€/mes). Stripe Checkout para tarjeta, transferencia bancaria manual con expiración a 30 días y recordatorio por email.
- **Webhooks Stripe** — ciclo de vida completo: activación, morosidad (`past_due` + 12h de gracia), cancelación y reactivación.
- **Frontend de suscripciones** — pricing page, badge de plan en Navbar, alerta en Dashboard, detalle de suscripción con upgrade/downgrade y cancelación (`/suscripcion/mi-plan`), página de transferencia, historial de pagos.
- **Panel admin de suscripciones** — vista de todas las suscripciones con botones "Cancelar" y "Ver pagos" por manager. Historial de pagos filtrable por `manager_id`.

### Panel admin y multi-tenancy

- **Gestión Completa de Cajeros** — CRUD integral con validación de límites según el plan del manager.
- **Desactivación en Cascada** — al desactivar un manager, todos sus cajeros se desactivan automáticamente.
- **Listado Jerárquico** — vista de árbol mostrando managers con sus cajeros indentados.
- **Multi-tenant vía Grupos de Stock** — managers pueden gestionar múltiples negocios independientes con inventario, platos y cajeros por grupo.
- **Borrado Total de Managers** — eliminación en cascada manual que garantiza integridad referencial (cajeros, platos, productos, rendimientos).

### Onboarding y UX

- **Onboarding no-invasivo** — tarjeta de bienvenida en Dashboard con checklist de progreso real (productos → platos → órdenes), guía interactiva a demanda, y manual completo en `/manual` (9 secciones, espejado en `docs/MANUAL.md`).
- **Tutorial Interactivo Resiliente** — popovers arrastrables, resaltado dinámico y progresión basada en eventos de negocio. Asignación dinámica de selectores DOM para evitar race conditions.
- **Dark Mode** — tema oscuro con detección automática y hook `useDarkMode`.
- **Animaciones optimizadas** — Framer Motion con `layout` prop para evitar re-animaciones innecesarias; `AnimatedHoverWrapper` con escala 20% en hover.
- **Validación de formularios con Zod + React Hook Form** — validación en tiempo real que replica las reglas Pydantic del backend. Schemas centralizados para productos, platos, órdenes y auth. Feedback visual con `FieldError` reusable.

### Observabilidad y calidad de código

- **Logging estructurado** — middleware de request (método, path, status, duración en ms, `request_id`, `client_ip`) con structlog y salida JSON. Nivel configurable vía `LOG_LEVEL`.
- **Health checks** — `/health` (liveness) y `/health/ready` (readiness: DB, Brevo, Stripe).
- **Cobertura de tests >80%** — suite completa de tests unitarios e integración con pytest + pytest-cov.
- **Accesibilidad (W3C)** — etiquetas vinculadas, `role="alert"` en errores, navegación por teclado, `ErrorBoundary` por sección.
- **Preparado para Producción** — `Dockerfile.prod` (debian-slim + nginx:alpine), inyección de `DATABASE_URL` y `VITE_API_URL` en build-time, `entrypoint.sh` con seeds automáticas.

---

## Decisiones técnicas destacadas

### Costeo real con merma (la fórmula)

Cada ingrediente de una receta puede tener un rendimiento asociado (ej: Papa → Papa Pelada al 75%). Kitchy calcula el costo real dividiendo la cantidad neta por el porcentaje de rendimiento y multiplicando por el costo unitario del producto bruto. Si no hay rendimiento, usa la cantidad neta directa. Esto significa que una receta con 200g de papa pelada a 0.80€/kg no cuesta 0.16€ — cuesta 0.21€ porque necesitás 267g de papa bruta para obtener 200g netos. El margen se calcula en tiempo real mientras editás la receta.

### JWT en localStorage (trade-off consciente)

Los tokens de acceso se almacenan en `localStorage` en lugar de cookies httpOnly. Esto fue una decisión deliberada en stage temprano: simplifica el frontend (sin necesidad de manejar CSRF en cada request mutante) y permite un refresh automático transparente con axios interceptor. La contrapartida es la exposición a XSS. Para producción a escala, la migración a cookies httpOnly con `SameSite=Strict` está planificada — el backend ya soporta refresh token vía JWT auto-contenido rotativo, lo que acota la ventana de riesgo.

### Rate limiting y bloqueo en memoria

El rate limiting (10 req/min en `/auth/login`) y el bloqueo por intentos fallidos (5 fallos → 15 min) usan dicts en memoria. Esto evita dependencias externas en desarrollo y funciona correctamente con un solo worker. Para producción multi-worker se migrará a Redis — el contrato de la clase `RateLimiter` está diseñado para que el swap sea transparente reemplazando el backend de almacenamiento.

---

## Roles de usuario

| Rol | Permisos | Relación |
|---|---|---|
| `admin` | Control total del sistema, gestionar usuarios y planes | — |
| `manager` | Gestiona sus cajeros, productos, platos, ventas | Tiene `plan_id` (FK) |
| `cajero` | Crear órdenes, marcar como pagadas o cancelar | Tiene `manager_id` (FK) |

### Sistema de Planes

| Plan | Precio | Cajeros | Grupos de Stock |
|------|--------|---------|-----------------|
| **básico** | 9.99€/mes | Máximo 2 | 1 |
| **profesional** | 19.99€/mes | Máximo 4 | 2 |
| **enterprise** | 49.99€/mes | Máximo 10 | 5 |

---

## Estructura del proyecto

```
inventario-restaurante/
├── frontend/          # React + Vite
│   └── src/
│       ├── pages/     # Productos, Platos, Ordenes, Dashboard, AdminUsuarios, AdminCajeros, ManagerCajeros, ManagerAlertas, Login, Manual, HistorialPagos, OAuthCallback
│       ├── components/# AnimatedWrapper, AlertModal, ErrorBoundary, FieldError, GruposModal, LoginForm, Navbar, NumpadModal, PremiumSelect, ProtectedRoute, RegisterForm, RecoverForm, ThemeToggle, TutorialOverlay
│       ├── hooks/     # Hooks personalizados (usePlatos, useProductoForm, useOrdenesForm, usePlatoForm, etc.)
│       ├── utils/     # conversiones, cálculos, exportación xlsx
│       ├── schemas/   # Schemas Zod para validación (producto, plato, auth, orden)
│       ├── context/   # AuthContext, TutorialContext
│       └── services/  # Capa de servicios API centralizada (Axios + interceptores + auto-refresh)
├── src/               # FastAPI backend
│   ├── routers/       # productos, platos, ordenes, auth, admin_usuarios, admin_cajeros, manager_usuarios, stock_grupos, manager_alertas, rendimientos, payments, onboarding
│   ├── services/      # stock, alerts, auth, usuarios, payments/stripe_service
│   ├── db/            # Modelos SQLAlchemy (Producto, Plato, Orden, Usuario, Plan, Suscripcion, StockGrupo, Pago) y conexión
│   ├── schemas/       # Validaciones Pydantic (incluye PlanOut, SuscripcionOut, SuscripcionAdminOut, PagoOut, StockGrupo, AlertaConfig)
│   └── utils/         # logging con structlog
├── migrations/        # Alembic + seeds.py
├── tests/             # unit, integration, conftest
├── Dockerfile.prod    # Dockerfile optimizado para producción
└── entrypoint.sh      # Script que auto-crea tablas y ejecuta semillas al iniciar
```

---

## Endpoints

### Admin Cajeros

| Método | Endpoint | Descripción |
|--------|---------|-------------|
| GET | `/admin/cajeros/resumen` | Lista de managers con resumen de cajeros |
| GET | `/admin/cajeros/managers/{id}/cajeros` | Cajeros de un manager |
| POST | `/admin/cajeros` | Crear cajero (valida límite del plan) |
| PATCH | `/admin/cajeros/managers/{m_id}/cajeros/{c_id}` | Editar cajero (admin) |
| DELETE | `/admin/cajeros/managers/{m_id}/cajeros/{c_id}` | Eliminar cajero vinculado |
| DELETE | `/admin/cajeros/cajeros/{c_id}` | Eliminar cajero huérfano |

### Manager Cajeros

| Método | Endpoint | Descripción |
|--------|---------|-------------|
| GET | `/manager/usuarios/resumen` | Cajeros del manager autenticado |
| PATCH | `/manager/usuarios/{id}/editar` | Editar cajero |
| DELETE | `/manager/usuarios/{id}` | Eliminar cajero |

### Admin Usuarios

| Método | Endpoint | Descripción |
|--------|---------|-------------|
| POST | `/admin/usuarios` | Crear manager |
| PATCH | `/admin/usuarios/{id}` | Editar manager |
| DELETE | `/admin/usuarios/{id}` | Borrado total en cascada |
| PATCH | `/admin/usuarios/{id}/plan` | Asignar plan |
| GET | `/admin/usuarios` | Listar usuarios |
| GET | `/admin/usuarios/planes` | Listar planes |
| PATCH | `/admin/usuarios/{id}/desactivar` | Desactivar usuario |
| PATCH | `/admin/usuarios/{id}/activar` | Activar usuario |
| GET | `/admin/usuarios/arbol` | Vista jerárquica (manager → cajeros) |

### Autenticación

| Método | Endpoint | Descripción |
|--------|---------|-------------|
| POST | `/auth/login` | Login y obtención de JWT |
| POST | `/auth/registro` | Autoregistro de manager |
| GET | `/auth/verificar-email` | Validar email de registro |
| POST | `/auth/recuperar-password` | Solicitar recuperación |
| POST | `/auth/reset-password` | Cambiar contraseña con token |
| POST | `/auth/refresh` | Renovar access token |
| GET | `/auth/google/login` | Login con Google (redirect OAuth) |
| GET | `/auth/google/callback` | Callback OAuth (intercambio de tokens) |

### Platos

| Método | Endpoint | Descripción |
|--------|---------|-------------|
| GET | `/platos/` | Listar platos |
| GET | `/platos/{id}` | Obtener plato |
| POST | `/platos/` | Crear plato |
| PATCH | `/platos/{id}` | Actualizar plato |
| DELETE | `/platos/{id}` | Soft delete |
| DELETE | `/platos/{id}/hard` | Hard delete |

### Stock Grupos

| Método | Endpoint | Descripción |
|--------|---------|-------------|
| GET | `/stock-grupos/` | Listar grupos |
| POST | `/stock-grupos/` | Crear grupo (valida límite del plan) |
| PATCH | `/stock-grupos/{id}` | Actualizar grupo |
| DELETE | `/stock-grupos/{id}` | Eliminar grupo |

### Manager Alertas

| Método | Endpoint | Descripción |
|--------|---------|-------------|
| GET | `/manager/alertas/` | Obtener configuración de alertas |
| PATCH | `/manager/alertas/` | Actualizar configuración (email, WhatsApp, filtro) |

### Rendimientos

| Método | Endpoint | Descripción |
|--------|---------|-------------|
| GET | `/rendimientos/` | Listar rendimientos |
| POST | `/rendimientos/` | Crear rendimiento |
| PATCH | `/rendimientos/{id}` | Actualizar rendimiento |
| POST | `/rendimientos/{id}/procesar` | Procesar stock bruto → trabajado |
| DELETE | `/rendimientos/{id}` | Eliminar rendimiento |

### Pagos y Suscripciones

| Método | Endpoint | Auth | Descripción |
|--------|---------|------|-------------|
| GET | `/planes` | Público | Listar planes con precios |
| POST | `/checkout/session` | manager+ | Crear sesión Stripe Checkout |
| POST | `/webhooks/stripe` | (firma) | Webhooks Stripe |
| POST | `/admin/suscripciones/{id}/confirmar-transferencia` | admin | Confirmar pago por transferencia |
| POST | `/admin/suscripciones/{id}/cancelar` | admin | Cancelar cualquier suscripción |
| GET | `/pagos/historial` | admin/manager | Historial de pagos. Soporta `?manager_id=` |
| GET | `/admin/suscripciones` | admin | Listar suscripciones con detalle |
| POST | `/pagos/{id}/reenviar-factura` | admin/manager | Reenviar email de recibo |

### Onboarding y Health

| Método | Endpoint | Auth | Descripción |
|--------|---------|------|-------------|
| GET | `/onboarding/estado` | manager | Estado del onboarding con counts reales |
| GET | `/health` | — | Liveness check |
| GET | `/health/ready` | — | Readiness (DB, Brevo, Stripe) |

---

## Tests

```bash
# Unitarios
docker compose exec app uv run python -m pytest tests/unit -v

# Integración
docker compose exec app uv run python -m pytest tests/integration -v

# Todos + cobertura
docker compose exec app uv run python -m pytest tests/ -v --cov=src --cov-report=term-missing
```

**Cobertura actual: 82%** (234 tests, 0 fallos).

---

## Variables de entorno

```env
# Base de datos
DATABASE_URL=postgresql://usuario:password@db:5432/nombre_db

# Autenticación
SECRET_KEY=tu-clave-secreta-minimo-32-caracteres
ACCESS_TOKEN_EXPIRE_MINUTES=15
REFRESH_TOKEN_EXPIRE_DAYS=7

# Google OAuth2
GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...
GOOGLE_REDIRECT_URI=http://localhost:8000/auth/google/callback

# CallMeBot (alertas WhatsApp)
CALLMEBOT_PHONE=+34...
CALLMEBOT_APIKEY=...

# Brevo (Email transaccional)
BREVO_API_KEY=xxxxx
SMTP_USER=tu-email@gmail.com

# Email SMTP (fallback)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_PASS=tu-contraseña-app
ALERTS_RECIPIENT=destinatario@ejemplo.com

# React Email Render Service
RENDER_EMAIL_URL=http://frontend:5173/render-email

# Stripe (suscripciones)
STRIPE_SECRET_KEY=sk_test_...
STRIPE_PUBLISHABLE_KEY=pk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...

# Frontend URL (para links en emails)
FRONTEND_URL=http://localhost:5173
```

---

## Licencia

Proyecto privado — todos los derechos reservados.
