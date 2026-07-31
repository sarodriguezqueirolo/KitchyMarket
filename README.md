# Sistema de Gestión de Inventario Gastronómico

Sistema de gestión de inventario especializado para restaurantes, bares y dark kitchens. Controla tu stock, recetas, ventas y alertas desde un solo lugar.

---

## Funcionalidades

- **Gestión de productos** — control de stock con unidades personalizadas, soft-delete y borrado total.
- **Recetas y platos** — composición de platos a partir de ingredientes con conversión de unidades (kg ↔ g) y validaciones preventivas (alerta de precio 0). Soporte para soft-delete y borrado físico (hard delete).
- **Órdenes y ventas** — ciclo completo de venta con estados (pendiente → pagado | cancelado) y reversión automática de stock.
- **Filtrado y Exportación** — buscador avanzado de ventas por estado y rango de fechas (lógica centralizada) con exportación nativa a **Excel (.xlsx)**.
- **Dashboard de analytics** — gráfico de ventas por fecha con ingresos, unidades vendidas y mejor plato, utilizando componentes de filtrado reutilizables.
- **Alertas proactivas de Stock** — notificaciones batch cada 24h por email y WhatsApp (CallMeBot) cuando el stock (bruto o trabajado/rendimiento) baja del umbral crítico, acumulando todos los productos bajo mínimo en un solo mensaje.
- **Email transaccionales con React Email** — verificación de cuenta, recuperación de contraseña y alertas de stock con diseño HTML profesional renderizado server-side. Los templates incluyen el logo de Kitchy, tipografía Roboto y diseño moderno con acentos visuales. Envío via Brevo API con fallback a texto plano.
- **Autenticación JWT** — sistema seguro con tres roles: `admin`, `manager` y `cajero`.
- **Validación de formularios con Zod + React Hook Form** — validación en tiempo real que replica las reglas Pydantic del backend. Schemas centralizados para productos, platos y auth. Feedback visual conFieldError reusable.
- **Control de Rendimientos y Merma** — Registro del aprovechamiento de productos brutos (ej: Papa -> Papa Pelada al 75%). Permite "procesar" stock bruto para generar stock trabajado independiente.
- **Costeo Preciso con Merma** — Las recetas calculan automáticamente el costo real basándose en el producto bruto necesario para obtener la cantidad neta trabajada. Incluye resumen de costos y margen en tiempo real durante la edición.
- **Aislamiento y Filtrado Jerárquico** — Sistema de filtros "Manager → Negocio" en Inventario, Menú y Rendimientos con animaciones suaves y visibilidad condicional.
- **Logging estructurado** — trazabilidad completa de eventos del sistema con structlog.
- **Dark Mode** — tema oscuro conmutador con `useDarkMode` hook, detección automática y estilos dinámicos.
- **Inducción Interactiva por Rol (Tutorial)** — Sistema de onboarding guiado paso a paso diferenciado para `manager` y `cajero`. Incluye popovers arrastrables, resaltado dinámico y progresión basada en eventos de negocio. La persistencia del progreso es independiente por rol.
- **Animaciones optimizadas** — Framer Motion con `layout` prop para evitar re-animaciones innecesarias en listas.
- **Efecto hover escalado** — Componente `AnimatedHoverWrapper` con escala 20% en hover (tarjetas de Dashboard y Platos).
- **Reposición Inteligente de Merma** — Al eliminar un rendimiento con stock trabajado, el sistema ofrece un modal interactivo para decidir el destino del inventario: reconvertir (aplicando la inversa del porcentaje para recuperar el bruto), reponer directamente, o descartar el stock.
- **Tutorial Interactivo Resiliente** — Onboarding paso a paso con asignación dinámica de selectores DOM (evita race conditions causadas por el reordenamiento automático de PostgreSQL tras soft-deletes).
- **Botón "Generar"** — Filtro de fechas con botón manual para generar reportes (evita múltiples peticiones durante cambios).
- **Sistema de Planes** — Los managers tienen planes asignados (básico: 2 cajeros, profesional: 4, enterprise: 10) que definen el límite de cajeros activos y grupos de stock (1, 2, 5 respectivamente).
- **Gestión Completa de Cajeros** — CRUD integral para cajeros (crear, editar perfil/contraseña, asignar grupo de stock y eliminar físicamente) con validación de límites según el plan del manager.
- **Identificación de Cajeros Huérfanos** — Indicadores visuales claros (`⚠ Sin grupo asignado`) para cajeros que no tienen una sede vinculada, facilitando la organización del staff.
- **Indicadores Visuales** — Badges de colores en las vistas de cajeros: verde (<75%), naranja (75-99%), rojo (100%).
- **Desactivación de Usuarios** — El admin puede activar/desactivar usuarios (manager/cajero). El sistema bloquea automáticamente acceso a usuarios desactivados y a cajeros cuyo manager está desactivado.
- **Desactivación en Cascada** — Al desactivar un manager, todos sus cajeros también se desactivan automáticamente (bulk update).
- **Listado Jerárquico** — Vista de árbol mostrando managers con sus cajeros indentados.
- **Grupos de Stock** — Organización de productos y platos en grupos personalizados. Límites según plan (básico: 1, profesional: 2, enterprise: 5). Los managers pueden crear, editar y eliminar sus grupos.
- **Configuración de Alertas por Manager** — Cada manager configura sus propias alertas de stock (email/WhatsApp) y filtra por grupo de stock específico.
- **Autoregistro de Managers** — Flujo completo de creación de cuenta para managers con verificación obligatoria por email (token JWT de 30 min).
- **Recuperación de Contraseña** — Sistema seguro de reseteo de contraseña por email mediante tokens JWT de un solo uso con expiración.
- **Borrado Total de Managers** — Lógica de eliminación en cascada manual que garantiza la integridad referencial borrando jerárquicamente cajeros, platos, productos y rendimientos vinculados.
- **Calidad de Código y A11y** — Refactorización para estándares de accesibilidad (W3C), tipado moderno en backend con `Annotated` y eliminación de código duplicado en frontend.
- **Logging Estructurado** — Registro de excepciones no controladas con structlog y middleware de logging en FastAPI.
- **Preparado para Producción (Deploy)** — Contenedores optimizados (`Dockerfile.prod` usando `debian-slim` y `nginx:alpine`), inyección de configuración mediante `DATABASE_URL` y `VITE_API_URL` en build-time, y `entrypoint.sh` automatizado.
- **Consultas Optimizadas** — Uso exhaustivo de `selectinload` en las consultas SQLAlchemy (incluyendo relaciones profundas como `grupo`, `ingredientes` y `rendimiento`) para evitar problemas de lazy-loading y maximizar la concurrencia.
- **Membresías y Pagos (Stripe + Transferencia)** — Sistema completo de suscripciones SaaS con planes (Básico 9.99€, Profesional 19.99€, Enterprise 49.99€/mes). Integración con Stripe Checkout para pagos con tarjeta, webhooks para ciclo de vida de suscripciones (activas, morosas, canceladas), y soporte para transferencia bancaria manual con expiración a 30 días y recordatorio por email. Los planes se sincronizan automáticamente como Productos/Prices en Stripe. Frontend completo: pricing page con detección de plan actual (`/suscripciones`), badge de plan activo en Navbar, alerta de suscripción en Dashboard, página de transferencia bancaria (`/suscripcion/transferencia`), detalle de suscripción con upgrade/downgrade y cancelación (`/suscripcion/mi-plan`), historial de pagos (`/pagos/historial`), panel admin de suscripciones (`/admin/suscripciones`), y páginas de retorno Stripe (éxito/cancelación). **Panel admin de suscripciones:** cancelar suscripciones desde el panel de admin y ver pagos filtrados por manager.
- **Panel admin de suscripciones** — Botones "Cancelar" y "Ver pagos" por manager desde `AdminSuscripciones.jsx`. Historial de pagos filtrable por `manager_id` desde la vista admin.
- **Observabilidad** — Logging middleware (request_id, duración, JSON estructurado), health checks (liveness `/health` + readiness `/health/ready` con DB, Brevo, Stripe), log level configurable vía `LOG_LEVEL`, cobertura de tests 82%.
- **Email de recibo automático al cobrar** — Cada pago (Stripe por tarjeta o transferencia confirmada) genera un email de recibo automático con el template React Email `PaymentReceiptEmail` (link a la factura Stripe o recibo manual). Reenvío manual desde el historial de pagos vía `POST /pagos/{id}/reenviar-factura`.
- **Onboarding no-invasivo** — Tarjeta de bienvenida en el Dashboard con checklist de progreso real (productos, platos, órdenes), guía interactiva a demanda y manual de usuario completo en-app en `/manual` (9 secciones, espejado en `docs/MANUAL.md`).
- **Autenticación con Google (OAuth2)** — Login y registro con cuenta de Google, auto-link por email existente. Usuarios OAuth sin contraseña. Protección anti-CSRF con estado JWT + cookie httponly.
- **Rate limiting y bloqueo de login** — Protección contra fuerza bruta: 10 req/min en endpoints de auth, bloqueo de 15 min tras 5 intentos fallidos por email.
- **Refresh tokens JWT (renovación automática)** — Access token 15 min + refresh token 7 días con rotación en cada uso. Interceptor axios con auto-refresh transparente.
- **Inicialización Automática** — Script `migrations/seeds.py` integrado en el entrypoint para auto-poblar el sistema con Planes y el usuario admin principal al desplegar.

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

## Roles de usuario

| Rol | Permisos | Relación |
|---|---|---|
| `admin` | Control total del sistema, gestionar usuarios y planes | - |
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
│       ├── pages/     # Productos, Platos, Ordenes, Dashboard, AdminUsuarios, AdminCajeros, ManagerCajeros, ManagerAlertas, Login, ResetearPassword, Manual, HistorialPagos
│       ├── components/# DateRangeFilter, NumpadModal, ThemeToggle, AnimatedWrapper, GruposModal, PremiumSelect, AlertModal, TutorialOverlay, FieldError
│       ├── hooks/     # Hooks personalizados (usePlatos, useProductoForm, useOrdenesForm, etc.)
│       ├── utils/     # conversiones, cálculos, exportación xlsx
│       ├── schemas/   # Schemas Zod para validación (producto, plato, auth)
│       ├── context/   # AuthContext, TutorialContext (gestión de estado del onboarding)
│       └── services/  # Capa de servicios API centralizada (Axios + interceptores + métodos por dominio)
├── src/               # FastAPI backend
│   ├── routers/       # productos, platos, ordenes, auth, admin_usuarios, admin_cajeros, manager_usuarios, stock_grupos, manager_alertas, payments, onboarding
│   ├── services/    # stock, alerts, auth, usuarios, payments/stripe_service
│   ├── db/        # Modelos SQLAlchemy (Producto, Plato, Orden, Usuario, Plan, Suscripcion, StockGrupo) y conexión (con rollback en errores)
│   ├── schemas/    # Validaciones Pydantic (incluye PlanOut, SuscripcionOut, StockGrupo, AlertaConfig)
│   └── utils/      # logging con structlog
├── migrations/       # Alembic (migraciones de base de datos) + seeds (seeds.py)
├── tests/            # unit, integration (test_usuarios.py) y conftest
├── Dockerfile.prod   # Dockerfile optimizado para producción (Backend)
└── entrypoint.sh     # Script que auto-crea tablas y ejecuta semillas al iniciar
```

### Componentes destacados del Frontend

| Componente/Hook | Propósito |
|---|---|
| `AdminCajeros.jsx` | Vista de gestión de cajeros para admin (tabla agrupada por manager) |
| `ManagerCajeros.jsx` | Vista de cajeros para manager (con indicador de progreso) |
| `ManagerAlertas.jsx` | Configuración de alertas de stock para manager (email/WhatsApp) |
| `GruposModal.jsx` | Modal para gestionar grupos de stock (crear/eliminar con límites de plan) |
| `ThemeToggle.jsx` | Toggle dark/light mode con hook `useDarkMode` exportable |
| `AnimatedWrapper.jsx` | Componentes animadas con Framer Motion |
| `PremiumSelect.jsx` | Select estilizado para planes y grupos con validación visual |
| `AlertModal.jsx` | Modal de alertas reutilizable (éxito/error) |
| `TutorialOverlay.jsx` | Capa visual del tutorial con resaltado SVG `even-odd` y popovers móviles |
| `TutorialContext.jsx` | Motor de estados del tutorial y lógica de navegación guiada (sin auto-arranque; solo `startTutorial`/`restartTutorial`) |
| `Manual.jsx` | Página `/manual` con el manual de usuario completo (9 secciones, espejado en `docs/MANUAL.md`) |
| `Dashboard.jsx` (tarjeta onboarding) | Tarjeta de bienvenida con checklist de progreso real para manager + botones "Iniciar guía" y "Leer manual" |
| `usePlatos.js` | Hook con actualizaciones locales para evitar refetch |
| `api.js` | Servicios centralizados (`authService`, `adminService`, `managerService`, `adminCajerosService`, `stockGruposService`, `managerAlertasService`, `rendimientosService`, `pagosService`, `onboardingService`) |
| `Rendimientos.jsx` | Gestión de merma, definición de rendimientos y procesamiento de stock bruto a trabajado |
| `ResetearPassword.jsx` | Página de recuperación de contraseña con validación de token y éxito animado |
| `Modal.jsx` | Componente de diálogo premium reutilizable para formularios y acciones de procesamiento |
| `FieldError.jsx` | Componente reutilizable para mostrar errores de validación de formularios (Zod/RHF) |
| **Accesibilidad** | Formatos de formulario con etiquetas vinculadas y navegación mejorada |

---

## Endpoints

### Admin Cajeros
| Método | Endpoint | Descripción |
|--------|---------|-----------|
| GET | `/admin/cajeros/resumen` | Lista de todos los managers con resumen de cajeros |
| GET | `/admin/cajeros/managers/{id}/cajeros` | Lista de cajeros de un manager específico |
| POST | `/admin/cajeros` | Crear cajero (requiere manager_id, valida límite) |
| PATCH | `/admin/cajeros/managers/{m_id}/cajeros/{c_id}` | Editar perfil de cajero (admin) |
| DELETE | `/admin/cajeros/managers/{m_id}/cajeros/{c_id}` | Eliminar cajero vinculado a manager |
| DELETE | `/admin/cajeros/cajeros/{c_id}` | Eliminar cajero directamente (útil para huérfanos) |

### Manager Cajeros
| Método | Endpoint | Descripción |
|--------|---------|-----------|
| GET | `/manager/usuarios/resumen` | Resumen de cajeros del manager autenticado |
| PATCH | `/manager/usuarios/{id}/editar` | Editar perfil de cajero (manager) |
| DELETE | `/manager/usuarios/{id}` | Eliminar cajero físicamente (manager) |

### Admin Usuarios
| Método | Endpoint | Descripción |
|--------|---------|-----------|
| POST | `/admin/usuarios` | Crear manager (admin) |
| PATCH | `/admin/usuarios/{id}` | Editar datos de manager (email/password) |
| DELETE | `/admin/usuarios/{id}` | Borrado total en cascada de manager y dependencias |
| PATCH | `/admin/usuarios/{id}/plan` | Asignar plan a manager |
| GET | `/admin/usuarios` | Listar todos los usuarios |
| GET | `/admin/usuarios/planes` | Listar todos los planos disponibles |
| PATCH | `/admin/usuarios/{id}/desactivar` | Desactivar usuario |
| PATCH | `/admin/usuarios/{id}/activar` | Activar usuario |
| GET | `/admin/usuarios/arbol` | Listado jerárquico (manager → cajeros) |

### Autenticación y Cuentas
| Método | Endpoint | Descripción |
|--------|---------|-----------|
| POST | `/auth/login` | Inicio de sesión y obtención de JWT |
| POST | `/auth/registro` | Autoregistro de manager (envía email de verificación) |
| GET | `/auth/verificar-email` | Valida token de registro y activa cuenta |
| POST | `/auth/recuperar-password` | Inicia flujo de recuperación (envía email) |
| POST | `/auth/reset-password` | Valida token de recuperación y cambia contraseña |
| POST | `/auth/refresh` | Renovar access token usando refresh token (rotación) |
| GET | `/auth/google/login` | Iniciar sesión con Google (redirige a OAuth consent) |
| GET | `/auth/google/callback` | Callback de Google OAuth (canjea code por tokens) |

### Platos
| Método | Endpoint | Descripción |
|--------|---------|-----------|
| GET | `/platos/` | Listar todos los platos |
| GET | `/platos/{id}` | Obtener plato por ID |
| POST | `/platos/` | Crear nuevo plato |
| PATCH | `/platos/{id}` | Actualizar plato |
| DELETE | `/platos/{id}` | Soft delete (desactivar) |
| DELETE | `/platos/{id}/hard` | Hard delete (eliminación física) |

### Stock Grupos
| Método | Endpoint | Descripción |
|--------|---------|-----------|
| GET | `/stock-grupos/` | Listar grupos (manager: solo los suyos, admin: todos) |
| POST | `/stock-grupos/` | Crear nuevo grupo (valida límite del plan) |
| PATCH | `/stock-grupos/{id}` | Actualizar grupo |
| DELETE | `/stock-grupos/{id}` | Eliminar grupo (productos quedan sin grupo) |

### Manager Alertas
| Método | Endpoint | Descripción |
|--------|---------|-----------|
| GET | `/manager/alertas/` | Obtener configuración de alertas del manager |
| PATCH | `/manager/alertas/` | Actualizar configuración (email, WhatsApp, grupo filtro) |

### Rendimientos
| Método | Endpoint | Descripción |
|--------|---------|-----------|
| GET | `/rendimientos/` | Listar rendimientos (filtro por grupo y manager) |
| POST | `/rendimientos/` | Crear definición de rendimiento |
| PATCH | `/rendimientos/{id}` | Actualizar definición |
| POST | `/rendimientos/{id}/procesar` | Descontar bruto y sumar stock trabajado |
| DELETE | `/rendimientos/{id}` | Eliminar definición |

### Pagos y Suscripciones

**Frontend (rutas protegidas para manager):**
| Ruta | Página | Descripción |
|------|--------|-------------|
| `/suscripciones` | `Suscripciones.jsx` | Pricing page con planes, Stripe Checkout y enlace a transferencia |
| `/suscripcion/mi-plan` | `MiPlan.jsx` | Detalle de suscripción activa, cambiar plan (modal) y cancelar |
| `/suscripcion/transferencia` | `TransferenciaBancaria.jsx` | Datos bancarios para pago por transferencia |
| `/suscripcion/exito` | `SuscripcionExito.jsx` | Confirmación post-pago Stripe exitoso |
| `/suscripcion/cancelar` | `SuscripcionCancelar.jsx` | Aviso de pago cancelado |

**Backend (endpoints API):**
| Método | Endpoint | Auth | Descripción |
|--------|---------|------|-------------|
| GET | `/planes` | Público | Lista todos los planes con precios |
| POST | `/checkout/session` | manager+ | Crea sesión de Stripe Checkout para suscripción |
| POST | `/webhooks/stripe` | (firma) | Webhooks de Stripe (checkout.completed, subscription.updated/deleted, invoice.*) |
| POST | `/admin/suscripciones/{id}/confirmar-transferencia` | admin | Confirma pago por transferencia (nueva o reactivación). Setea `proximo_pago = hoy + 30d` |
| POST | `/admin/suscripciones/{id}/cancelar` | admin | Cancela cualquier suscripción (Stripe, transferencia o manual). Desactiva usuario y quita plan |
| GET | `/pagos/historial` | admin/manager | Historial de pagos. Admin ve todos, manager ve los suyos. Soporta `?manager_id=` para filtrar |
| GET | `/admin/suscripciones` | admin | Lista todas las suscripciones con usuario, plan, estado, método, fechas |
| POST | `/pagos/{id}/reenviar-factura` | admin/manager | Reenvía el email de recibo de un pago. Admin: cualquiera; manager: solo los suyos (403 si ajeno) |

### Onboarding

| Método | Endpoint | Auth | Descripción |
|--------|---------|------|-------------|
| GET | `/onboarding/estado` | manager | Estado del onboarding con counts reales (productos activos, platos activos, órdenes). Devuelve `{"completo": bool, "pasos": {producto, plato, orden}}` |

**Frontend:** tarjeta de bienvenida con checklist en el Dashboard (solo manager con onboarding incompleto), botones "Iniciar guía" (TutorialContext) y "Leer manual" (ruta `/manual` con 9 secciones, espejada en `docs/MANUAL.md`).

### Health

| Método | Endpoint | Descripción |
|--------|---------|-------------|
| GET | `/health` | Liveness check — responde `{"status": "ok"}` si el proceso está vivo |
| GET | `/health/ready` | Readiness check — verifica conexión a PostgreSQL, Brevo API y Stripe config. Devuelve checks individuales |

---

## Tests

El sistema cuenta con una suite completa de tests automatizados que garantizan la integridad de la lógica de negocio y la seguridad de los endpoints.

### Pytest

```bash
# Tests unitarios (Lógica, Conversiones, Alertas)
docker compose exec app uv run python -m pytest tests/unit -v

# Tests de integración (Flujos de API, Seguridad, Base de Datos)
docker compose exec app uv run python -m pytest tests/integration -v

# Todos los tests
docker compose exec app uv run python -m pytest tests/ -v
```

#### Cobertura Destacada
- **Unitarios**:
  - `test_conversiones.py`: Normalización de cantidades y conversión entre unidades (kg, g, l, ml).
  - `test_rendimientos.py`: Lógica de cálculo de mermas y modos de reposición (reconvertir/reponer).
  - `test_alerts.py`: Configuración dinámica de canales de notificación (Email/WhatsApp) por manager.
  - `test_stock.py`: Validaciones de umbrales críticos.
- **Integración**:
  - `test_rendimiento.py`: Validación de permisos (403 si un manager accede a productos ajenos) y flujo completo de procesamiento de stock.
  - `test_auth_flows.py`: Ciclo de vida de tokens JWT, registro y recuperación de contraseña.
  - `test_usuarios.py`: Gestión jerárquica y límites de planes.

### SonarQube (Static Analysis)

Análisis continuo mediante SonarLint para detectar code smells, vulnerabilidades y mantener la deuda técnica bajo control.

---

## Variables de entorno

Crea un archivo `.env` en la raíz con las siguientes variables:

```env
# Base de datos
DATABASE_URL=postgresql://usuario:password@db:5432/nombre_db

# Autenticación
SECRET_KEY=tu-clave-secreta-minimo-32-caracteres
ACCESS_TOKEN_EXPIRE_MINUTES=480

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

## 📄 Licencia

Proyecto privado — todos los derechos reservados.