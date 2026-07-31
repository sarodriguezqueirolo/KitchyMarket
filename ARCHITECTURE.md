# Architecture Overview: Almacén Gastronómico (Inventario)

## Estructura General del Sistema

El proyecto sigue una arquitectura clásica de cliente-servidor (N-Tiers) orientada a servicios REST, empaquetada y orquestada con Docker Compose para desarrollo local. El sistema está especializado en la gestión de inventario gastronómico, conversión de unidades y control de stock basado en recetas.

### Stack Tecnológico
- **Frontend**: React (Vite) + Vanilla CSS (en la carpeta `frontend/`).
- **Backend**: FastAPI (Python) (en la carpeta `src/`).
- **Autenticación**: JWT (JSON Web Tokens) con algoritmo HS256.
- **Base de Datos**: PostgreSQL 16 (contenedor `db`).
- **ORM & Migraciones**: SQLAlchemy 2.0 y Alembic.
- **Herramientas de Soporte**: pgAdmin4 para administración visual de base de datos.
- **Contenedores**: Docker y Docker Compose.

---

## Flujo de Autenticación (JWT Flow)

Se ha implementado un sistema de seguridad basado en tokens para proteger la integridad de los datos:

1.  **Inicio de Sesión**:
    - El usuario envía sus credenciales (`email` y `password`) desde `Login.jsx`.
    - El backend (`src/routers/auth.py`) verifica el hash de la contraseña usando `bcrypt`.
    - Si es correcto, genera un JWT firmado con una `SECRET_KEY` privada y lo devuelve al cliente.
2.  **Persistencia en el Cliente**:
    - El frontend recibe el token y lo almacena en `localStorage` mediante el `AuthContext`.
    - Los datos básicos del usuario (email, rol) se mantienen en el estado global para personalizar la UI.
3.  **Peticiones Autorizadas**:
    - Se utiliza un **interceptor de Axios** en `api.js` que adjunta automáticamente el token en la cabecera `Authorization: Bearer <token>` de cada petición HTTP.
4.  **Validación en el Servidor**:
    - Cada endpoint protegido utiliza la dependencia `get_current_user` (`src/db/connection.py`).
    - El servidor decodifica el token, verifica su firma y expiración, y recupera el objeto `Usuario` de la base de datos antes de permitir la ejecución de la lógica de negocio.
5.  **Expiración y Cierre**:
    - Si el token expira o es inválido, el backend responde con un error `401 Unauthorized`.
    - El interceptor del frontend detecta este error, limpia el `localStorage` y redirige al usuario a la página de `/login`.
6.  **Flujos Especiales de JWT**:
    - Se utilizan tokens JWT con un claim `type` para diferenciar su propósito:
        - `type='access'`: Acceso normal a la API.
        - `type='verification'`: Verificación de email tras registro (expira en 30 min).
        - `type='password_reset'`: Recuperación de contraseña (expira en 30 min).
7.  **Inyección de Dependencias Moderna**:
    - El backend utiliza el patrón `Annotated` de Python/FastAPI para inyectar dependencias y tipos de forma segura y legible, facilitando el análisis estático y evitando advertencias del IDE.

### Seguridad en Autenticación

Se han implementado varias capas de seguridad alrededor del flujo de autenticación para proteger contra ataques de fuerza bruta y mejorar la experiencia de sesión del usuario:

**Rate Limiting (Middleware en memoria):**

El sistema aplica rate limiting tipo sliding window a los endpoints sensibles de autenticación:
- Endpoints protegidos: `/auth/login`, `/auth/registro`, `/auth/recuperar-password`
- Límite: 10 peticiones por ventana de 60 segundos por IP
- Implementación: `RateLimiter` en `src/services/security.py`, dict en memoria con timestamps por IP
- Middleware en `main.py` que rechaza con `429 Too Many Requests` y header `Retry-After`

**Bloqueo de Login (`LoginBlocker`):**

Protección contra ataques de fuerza bruta por email:
- 5 intentos fallidos consecutivos → bloqueo de 15 minutos para ese email
- Implementación: `LoginBlocker` en `src/services/security.py`, dict en memoria con contador + timestamp de bloqueo
- El endpoint `POST /auth/login` verifica bloqueo antes de procesar credenciales (retorna `429`)
- `record_failure()` incrementa el contador en fallo; `reset()` lo limpia en éxito

**Refresh Tokens JWT:**

Sistema de doble token para sesiones prolongadas con seguridad:
- **Access token**: `type: "access"`, expira a los 15 minutos. Se usa para todas las peticiones a la API.
- **Refresh token**: `type: "refresh"`, expira a los 7 días. Solo se usa en `POST /auth/refresh`.
- Rotación en cada uso: cada refresh genera un nuevo par (access + refresh), invalidando el anterior
- `verify_access_token` rechaza tokens que no tengan `type: "access"` (previene uso indebido de tokens de verificación/reset)

**Interceptor Axios con Auto-Refresh (Frontend):**

El frontend implementa renovación transparente de tokens:
- El interceptor de Axios en `api.js` detecta respuestas `401 Unauthorized`
- Antes de redirigir al login, intenta `POST /auth/refresh` con el refresh token almacenado
- Si el refresh es exitoso, actualiza tokens en `AuthContext` y reintenta la petición original
- Cola de promesas anti-concurrencia: si múltiples peticiones fallan simultáneamente, solo se ejecuta un refresh
- Si el refresh falla (token expirado/inválido), se limpia la sesión y redirige al login

### Google OAuth2

El sistema soporta autenticación federada con Google OAuth2, permitiendo a los usuarios iniciar sesión o registrarse usando su cuenta de Google.

**Flujo OAuth2:**

```
[Usuario] ──Clic "Iniciar sesión con Google"──> GET /auth/google/login
                                                       │
                                         generate_oauth_state() → JWT + cookie httponly
                                         redirect → Google OAuth consent screen
                                                       │
                                         (Usuario autoriza en Google)
                                                       │
                                         Google redirect → GET /auth/google/callback?code=...&state=...
                                                       │
                                         verify_oauth_state(state) — anti-CSRF
                                         verify_google_token(code) → httpx POST token endpoint + userinfo
                                                       │
                                         ┌─────────────┴─────────────┐
                                         ▼                           ▼
                                  ¿Email existe en BD?         ¿Email nuevo?
                                         │                           │
                                    Auto-link:                 Crear Usuario:
                                    asocia oauth_provider      nombre, email, avatar_url
                                    + oauth_id al usuario      oauth_provider, oauth_id
                                    existente                  hashed_pwd = None
                                         │                     esta_activo = True
                                         └───────────┬───────────┘
                                                     ▼
                                         Genera access_token + refresh_token
                                         Redirect a /auth/callback?token=...
```

**Endpoints:**

| Método | Endpoint | Descripción |
|--------|---------|-------------|
| GET | `/auth/google/login` | Genera state anti-CSRF, setea cookie, redirige a Google OAuth |
| GET | `/auth/google/callback` | Recibe code + state de Google, verifica CSRF, canjea code por tokens, crea/víncula usuario |

**Modelo de Usuario extendido:**

| Campo | Tipo | Descripción |
|-------|------|-------------|
| `oauth_provider` | `str(20)`, nullable | Proveedor OAuth (ej. `"google"`) |
| `oauth_id` | `str(255)`, nullable | ID del usuario en el proveedor (Google `sub`) |
| `nombre` | `str(255)`, nullable | Nombre completo obtenido de Google |
| `avatar_url` | `str(500)`, nullable | URL de la foto de perfil de Google |
| `hashed_pwd` | `str`, **nullable** | Ahora nullable — usuarios OAuth no tienen contraseña |

**Índice parcial único:** `WHERE oauth_provider IS NOT NULL AND oauth_id IS NOT NULL` para garantizar unicidad sin bloquear múltiples NULLs (compatible con SQLite y PostgreSQL).

**Usuarios OAuth vs. usuarios con contraseña:**
- Usuarios OAuth puros (`hashed_pwd = NULL`): solo pueden iniciar sesión con Google. `POST /auth/login` los rechaza con mensaje claro.
- Usuarios con contraseña + OAuth vinculado (auto-link): pueden usar ambos métodos.
- `POST /auth/recuperar-password` no envía email si el usuario es OAuth puro (respuesta 200 genérica para no revelar existencia).

**State Anti-CSRF:**

Para prevenir ataques CSRF en el flujo OAuth:
- `GET /auth/google/login` genera un JWT con `type: "oauth_state"` (expira 5 min)
- Se envía como parámetro `state` en la URL de Google y como cookie `httponly` (`oauth_state`)
- `GET /auth/google/callback` verifica que el `state` del query param sea un JWT válido y coincida con la cookie
- Si la verificación falla, retorna `400 Bad Request`

**Frontend:**

| Componente | Ruta | Descripción |
|------------|------|-------------|
| `Login.jsx` | `/login` | Botón "Iniciar sesión con Google" con icono SVG oficial de Google |
| `OAuthCallback.jsx` | `/auth/callback` | Lee tokens del query param, llama a `AuthContext.login()`, redirige al dashboard |

---

## Control de Acceso Basado en Roles (RBAC)

El sistema ahora soporta diferentes niveles de acceso:
- **`admin` / `manager`**: Acceso total, incluyendo el Dashboard de reportes financieros.
- **`cajero`**: Acceso a operaciones diarias (Productos, Platos, Órdenes), pero sin acceso a reportes de ventas.

### Implementación:
1.  **Backend**: Se utiliza la clase `RoleChecker` (`src/db/connection.py`) como una dependencia inyectable en los routers de FastAPI. Si un usuario intenta acceder a un recurso sin el rol adecuado, se devuelve un error `403 Forbidden`.
2.  **Frontend**: 
    - El componente `ProtectedRoute` ha sido extendido para aceptar un array de `allowedRoles`.
    - El `Navbar` filtra dinámicamente los enlaces visibles basándose en el rol del usuario almacenado en el `AuthContext`.
    - **Indicador Visual**: Se ha implementado un distintivo (badge) de colores en el Navbar que muestra el rol activo del usuario para una confirmación visual rápida de su nivel de permisos.

---

## Módulo de Reportes y Dashboard

Se ha añadido una capa de inteligencia de negocio para visualizar el rendimiento de las ventas:

1.  **Agregación de Datos**: El endpoint `/ordenes/reportes` realiza cálculos en tiempo real en la base de datos (PostgreSQL), utilizando funciones de agregación (`SUM`, `COUNT`) y agrupamiento por fecha y producto.
2.  **Visualización**: El frontend utiliza la librería **Recharts** para renderizar un gráfico compuesto (`ComposedChart`) que combina:
    - **Barras Apiladas**: Ingresos por plato cada día.
    - **Línea de Tendencia**: Ingreso total diario.
3.  **Filtrado Dinámico**: Permite seleccionar rangos de fechas, disparando nuevas peticiones al backend para actualizar los gráficos y tablas resumen sin recargar la página. Se utiliza un componente reutilizable para garantizar la consistencia visual.
4.  **Filtrado en Historial de Ventas**: La sección de Ordenes ahora soporta filtros combinados por **Estado** y **Rango de Fechas**. La lógica de filtrado está centralizada en el backend para evitar discrepancias entre los reportes y el listado general.

---

## Exportación de Datos (Excel)

Se ha implementado una capa de exportación para facilitar la auditoría externa:
- **Tecnología**: Se utiliza la librería `xlsx` (SheetJS) en el frontend.
- **Proceso**: El sistema toma la vista actual filtrada por el usuario, aplana la estructura de datos jerárquica (Orden → Items → Platos) y genera un archivo `.xlsx` descargable.
- **Integridad**: Los archivos generados incluyen cálculos de subtotales, precios unitarios y totales de la orden para una reconciliación financiera inmediata.

---

## Flujo de Datos (Data Flow)

1. **Interacción del Usuario (UI)**: El usuario realiza una acción en `frontend/src/pages/`.
2. **Capa Inyectora (Service)**: Los componentes React llaman a `frontend/src/services/api.js`. El interceptor añade el JWT.
3. **Punto de Entrada API (FastAPI)**: La petición llega al enrutador (ej. `src/routers/ordenes.py`).
4. **Seguridad (Dependency Injection)**: FastAPI ejecuta `get_current_user`. Si el token es válido, inyecta el objeto `user` en el endpoint.
5. **Validación (Schemas)**: Pydantic valida la estructura del JSON recibido.
6. **Capa de Lógica y Transacción**: El router accede a la sesión de SQLAlchemy (`SessionDep`).
7. **Capa de Persistencia (Base de Datos)**: SQLAlchemy manda las sentencias SQL al contenedor PostgreSQL.
8. **Respuesta**: El router retorna el JSON hacia el frontend y la UI se actualiza.

---

## Módulos y Responsabilidades del Backend

El backend se organiza en una arquitectura modular por componentes de dominio dentro de `src/`:

*   **`main.py`**: Entry point. Registra CORS, middleware de logging de excepciones y vincula los routers (`productos`, `platos`, `ordenes`, `auth`, `admin_usuarios`, `admin_cajeros`, `manager_usuarios`, `stock_grupos`, `manager_alertas`, `payments`, `onboarding`). Incluye lifespan para inicializar BD y scheduler.
*   **`src/db/connection.py`**: Gestión de sesiones de DB con rollback en errores y dependencias de seguridad (`get_current_user`).
*   **`src/services/auth.py`**: Lógica centralizada de seguridad: hashing de contraseñas con `bcrypt` y generación/validación de tokens JWT.
*   **`src/db/models.py`**: Estructuras ORM. Incluye modelos `Usuario`, `StockGrupo`, `Plan` (con `max_grupos`, `precio`, `moneda`, `intervalo`, `stripe_price_id`), `Suscripcion`.
*   **`src/schemas/schemas.py`**: Definiciones Pydantic para entrada/salida de datos (incluye `PlanOut`, `SuscripcionOut`, `StockGrupoCreate/Update/Out`, `AlertaConfigUpdate/Out`).
*   **`src/routers/`**: Controladores que exponen la funcionalidad vía HTTP.
*   **`src/services/`**: Lógica de negocio (Stock, Alertas, Auth, Usuarios, Payments/Stripe).
*   **`src/services/payments/stripe_service.py`**: Integración con Stripe: creación de Checkout Sessions, cancelación de suscripciones, construcción y verificación de eventos webhook.
*   **`src/services/scheduler.py`**: Scheduler APScheduler para alertas batch cada 24h.
*   **`src/services/alerts.py`**: Servicio de envío de emails transaccionales vía Brevo API (con templates HTML renderizados con React Email) y WhatsApp (CallMeBot). Soporta verificación de email, recuperación de contraseña, alertas de stock individuales/batch y alertas de rendimientos.
*   **`src/routers/rendimientos.py`**: Gestión de control de mermas y transformación de stock bruto a trabajado.
*   **`src/routers/auth.py`**: Endpoints de login, autoregistro, verificación de email y recuperación de contraseña.
*   **`src/routers/payments.py`**: Endpoints de suscripciones: listado público de planes, creación de sesión Checkout, webhooks Stripe, confirmación de transferencias bancarias.
*   **`src/utils/logging.py`**: Configuración de structlog para logging estructurado.

---

## Sistema de Alertas y Notificaciones

El sistema implementa un mecanismo completo de notificaciones para alertar cuando el stock baja del umbral crítico y para enviar emails transaccionales con diseño profesional.

### Arquitectura de Alertas de Stock

```
[SCHEDULER (24h)] ──> [src/services/scheduler.py]
                              │
                              ▼
                    [Verifica stock de todos los productos]
                              │
                              ▼
                    [Acumula productos con stock bajo]
                              │
                              ▼
                    [AlertService.enviar_alerta_batch()]
                              │
                    ┌─────────┴─────────┐
                    ▼                   ▼
             [Email Batch]      [WhatsApp Batch]
                 (con HTML)      (CallMeBot)
```

### Email Rendering Pipeline (React Email + Brevo)

Los emails transaccionales usan React Email para generar HTML profesional renderizado desde el frontend:

```
alerts.py (backend)                     Vite dev server (frontend)
       │                                       │
       │  POST /render-email/<template>         │
       │  json:{ products, tipo, logoUrl, ... } │
       │─────────────────────────────────────>  │
       │                                       │  render(<Template props />)
       │                                       │  ──────────────→ HTML string
       │  <── 200 OK (text/html) ──────────────│
       │                                       │
       │  Enviar por Brevo API                  │
       │  payload { htmlContent, ... }          │
       │────────────────────────────────────>   │
       │  (proveedor externo)                   │
```

**Templates disponibles:**

| Template | Props | Uso |
|----------|-------|-----|
| `verification` | `{ verificationLink, logoUrl }` | Verificación de email tras registro |
| `reset-password` | `{ resetLink, logoUrl }` | Recuperación de contraseña |
| `stock-alert` | `{ products, tipo, logoUrl }` | Alertas de stock bajo (stock/rendimientos) |
| `payment-reminder` | `{ ... }` | Recordatorio de vencimiento de suscripción por transferencia (día 25 del ciclo) |
| `payment-receipt` | `{ pago, facturaUrl, logoUrl }` | Recibo de pago (automático al cobrar y reenvío manual) — ver "Email de Recibo" |

**Diseño y branding:**
- Todos los templates incluyen el **logo de Kitchy** (`/logo_light.svg`) en la cabecera, sobre fondo lila (`#f5f0ff`).
- Usan la tipografía **Roboto** (cargada vía Google Fonts con `<Font>` de React Email), con fallback a sans-serif del sistema.
- Esquema de colores: azul Kitchy (`#2563eb`) para botones y acentos, lila (`#863bff`) para la marca en footer.
- Los títulos de alertas tienen una **barra lateral azul** (`border-left: 4px solid #2563eb`) como indicador visual, sin emojis.
- Footer unificado con el nombre "Kitchy", año dinámico, y mensaje contextual.

**Mecanismo de fallback:** Si el render service no responde o devuelve error, se envía el contenido en texto plano.

### Componentes del Sistema

| Archivo | Responsabilidad |
|---------|-----------------|
| `src/services/scheduler.py` | Scheduler APScheduler, busca productos bajo mínimo, acumula y envía batch |
| `src/services/alerts.py` | Métodos batch para email y WhatsApp + render de templates React Email. Incluye `LOGO_URL` construido desde `FRONTEND_URL` |
| `src/services/stock.py` | Actualiza `ultima_alerta` para tracking de cooldown |
| `frontend/vite.config.js` | Middleware `email-render` con ruta `/render-email/:template` |
| `frontend/src/emails/*.jsx` | Templates React Email con logo Kitchy, Roboto, diseño moderno (VerificationEmail, ResetPasswordEmail, StockAlertEmail) |

### Flujo de Alertas de Stock
 
 1. **Scheduler automático**: Cada 24h verifica todos los productos activos y todos los rendimientos con `reposicion_trabajado > 0`.
 2. **Acumulación**: Incluye todos los productos con `stock <= reposicion` y rendimientos con `stock_trabajado <= reposicion_trabajado`.
 3. **Render HTML**: `_render_email_template()` POSTea al Vite middleware para obtener HTML profesional.
 4. **Envío batch**: Un solo email HTML + un solo WhatsApp por manager, consolidando tanto productos brutos como trabajados.
 5. **Cooldown**: Marca `ultima_alerta` (en productos) para evitar duplicados en la siguiente corrida.

### Alertas por Manager

Además de las alertas globales del sistema, cada **manager** puede configurar sus propias alertas:
- Campos en la tabla `usuarios`: `alerta_email`, `alerta_email_activo`, `alerta_whatsapp`, `alerta_whatsapp_key`, `alerta_whatsapp_activo`
- Filtro opcional por `alerta_grupo_id`: solo recibe alertas de productos de ese grupo
- El scheduler verifica estos campos y envía alertas individuales si están activos

### Endpoint de Prueba

```bash
POST /productos/alertas/probar
Authorization: Bearer <token>
```

### Formato del Mensaje

**Email (React Email HTML):**
```html
<!-- Templates profesionales con estilos inline, logo Kitchy y tipografía Roboto -->
Stock bajo en 3 productos
Los siguientes productos tienen stock por debajo del nivel de reposición:
• Pollo: 5.00 kg — Mínimo: 10.00 kg
• Carne: 2.00 kg — Mínimo: 5.00 kg
```

**WhatsApp:**
```
ALERTA STOCK BAJO

Los siguientes productos tienen stock bajo:

• Pollo: 5.00 kg (mín: 10.00)
• Carne: 2.00 kg (mín: 5.00)
```

### Variables de Entorno

```env
# Brevo (Email transaccional)
BREVO_API_KEY=xxxxx
SMTP_USER=tu-email@gmail.com

# CallMeBot (WhatsApp)
CALLMEBOT_PHONE=+34...
CALLMEBOT_APIKEY=...

# Email (SMTP - legacy)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_PASS=tu-contraseña-app
ALERTS_RECIPIENT=destinatario@ejemplo.com

# React Email Render Service
RENDER_EMAIL_URL=http://frontend:5173/render-email

# Frontend URL (para links y logo en emails)
FRONTEND_URL=http://localhost:5173
```

---

## Sistema de Membresías y Pagos (Stripe + Transferencia)

El sistema implementa un módulo completo de suscripciones SaaS para monetizar el acceso a la plataforma según el plan contratado. Soporta dos métodos de pago: Stripe (tarjeta, recurrente automático) y Transferencia bancaria (manual, con expiración a 30 días).

### Modelos

```
Plan (tabla: planes)
├── id: int (PK)
├── nombre: str (unique)           # básico, profesional, enterprise
├── max_cajeros: int
├── max_grupos: int
├── precio: float                  # 9.99 / 19.99 / 49.99
├── moneda: str(3)                 # EUR
├── intervalo: str(10)             # monthly
└── stripe_price_id: str(255)      # ID del Price en Stripe (nullable)

Suscripcion (tabla: suscripciones)
├── id: int (PK)
├── usuario_id: int (FK → usuarios, ON DELETE CASCADE)
├── plan_id: int (FK → planes)
├── metodo: str                    # stripe | transferencia | manual
├── estado: str                    # active | past_due | cancelled | pending | expired
├── gateway_suscripcion_id: str    # ID de Stripe Subscription (nullable)
├── gateway_cliente_id: str        # ID de Stripe Customer (nullable)
├── fecha_inicio: datetime
├── fecha_fin: datetime (nullable)
├── proximo_pago: datetime (nullable)
└── actualizado_en: datetime

Pago (tabla: pagos)
├── id: int (PK)
├── usuario_id: int (FK → usuarios, ON DELETE CASCADE)
├── suscripcion_id: int (FK → suscripciones, ON DELETE SET NULL)
├── plan_nombre: str(50)           # denormalizado para histórico
├── monto: float
├── moneda: str(10)
├── metodo: str                    # stripe | transferencia
├── gateway_pago_id: str(255)      # ID de Stripe Invoice (nullable)
├── hosted_invoice_url: str(500)   # URL de factura Stripe (nullable)
├── email_factura_enviado: bool    # idempotencia anti-replay del recibo automático (default False)
├── estado: str                    # completed
└── creado_en: datetime
```

### Integración con Stripe

Se utiliza Stripe Checkout para procesar pagos con tarjeta de crédito/débito. Los planes del sistema se sincronizan como Productos y Prices en Stripe mediante el script `sync_stripe_plans.py`.

**Servicio Stripe (`src/services/payments/stripe_service.py`):**

| Función | Propósito |
|---------|-----------|
| `create_checkout_session()` | Crea una sesión de Stripe Checkout (modo suscripción). Si el plan tiene `stripe_price_id` usa el Price existente; si no, crea Price dinámico con `price_data`. |
| `cancel_subscription()` | Cancela una suscripción en Stripe vía `stripe.Subscription.delete()`. |
| `construct_webhook_event()` | Verifica la firma del webhook con `stripe.Webhook.construct_event()` y el `STRIPE_WEBHOOK_SECRET`. |
| `parse_subscription_data()` | Extrae campos normalizados (gateway_id, estado, fechas) del objeto Subscription de Stripe. |

### Router de Pagos (`src/routers/payments.py`)

**Endpoints REST:**

| Método | Endpoint | Auth | Descripción |
|--------|---------|------|-------------|
| GET | `/planes` | Público | Lista todos los planes con precios |
| POST | `/checkout/session` | manager+ | Crea sesión Stripe Checkout y devuelve URL de pago |
| POST | `/webhooks/stripe` | (firma) | Recibe webhooks de Stripe con verificación de firma |
| POST | `/admin/suscripciones/{id}/confirmar-transferencia` | admin | Confirma pago por transferencia. Acepta `pending` (nueva) y `past_due` (reactivación). Setea `proximo_pago = hoy + 30d` |
| GET | `/pagos/historial` | admin/manager | Historial de pagos. Admin ve todos, manager ve los suyos |
| GET | `/admin/suscripciones` | admin | Lista todas las suscripciones con usuario, plan, estado, método, fechas |
| POST | `/pagos/{pago_id}/reenviar-factura` | admin/manager | Reenvía el email de recibo de un pago. Admin: cualquier pago; manager: solo los suyos (403 si ajeno) |

**Webhooks manejados:**

| Evento Stripe | Handler | Acción |
|---------------|---------|--------|
| `checkout.session.completed` | `_handle_checkout_completed` | Crea `Suscripcion` activa, obtiene datos de Stripe Subscription, asigna plan al usuario, activa usuario |
| `customer.subscription.updated` | `_handle_subscription_updated` | Actualiza estado (active/past_due/incomplete) y `proximo_pago`. Si pasó a moroso, desactiva usuario |
| `customer.subscription.deleted` | `_handle_subscription_deleted` | Marca `Suscripcion` como `cancelled`, establece `fecha_fin`, desactiva usuario |
| `invoice.payment_succeeded` | `_handle_invoice_payment_succeeded` | Actualiza estado a `active` y renueva `proximo_pago` |
| `invoice.payment_failed` | `_handle_invoice_payment_failed` | Marca como `past_due` y desactiva usuario |

### Flujo de Suscripción

```
[Usuario] ──POST /checkout/session──> [Stripe Checkout]
                                              │
                                     (Paga con tarjeta)
                                              │
                                              ▼
                              Stripe → POST /webhooks/stripe
                                       checkout.session.completed
                                              │
                                              ▼
                              _handle_checkout_completed():
                              1. Crea Suscripcion (estado=active)
                              2. Asigna plan_id al usuario
                              3. Activa usuario (esta_activo=True)
                                              │
                                     [Cobro mensual recurrente]
                                              │
                              ┌─────────────────┼─────────────────┐
                              ▼                 ▼                 ▼
                    invoice.payment    invoice.payment    subscription.
                    _succeeded         _failed            deleted
                              │                 │                 │
                              ▼                 ▼                 ▼
                    active +           past_due +          cancelled +
                    proximo_pago       usuario             usuario
                    actualizado        desactivado         desactivado
```

### Confirmación Manual (Transferencia Bancaria)

El admin puede confirmar pagos por transferencia mediante `POST /admin/suscripciones/{id}/confirmar-transferencia`:
1. Cambia `Suscripcion.estado` a `active` (acepta `pending` y `past_due`)
2. Setea `proximo_pago = hoy + 30 días`
3. Asigna `plan_id` al usuario
4. Activa al usuario (`esta_activo = True`)
5. Crea un registro en la tabla `Pago`

### Email de Recibo (Factura)

Cada `Pago` registrado dispara un email de recibo al usuario, de forma automática y/o manual:

```
[Pago creado] ── _enviar_factura_pago_y_marcar() ──> AlertService.enviar_factura_pago()
       │                                                    │
       ├─ webhook invoice.payment_succeeded                 │ render React Email (payment-receipt)
       └─ confirmar-transferencia                           ▼
                                              [Brevo API] → email al usuario
```

- **Disparo automático**: ocurre en los 2 puntos de creación de `Pago` (webhook `invoice.payment_succeeded` y `confirmar-transferencia`) vía el helper `_enviar_factura_pago_y_marcar()` en `src/routers/payments.py`. Solo envía si `Pago.email_factura_enviado == False` y lo marca a `True` tras el envío → **idempotencia anti-replay** (los webhooks duplicados de Stripe no generan emails duplicados).
- **`AlertService.enviar_factura_pago`** (`src/services/alerts.py`): renderiza el template React Email `payment-receipt` vía el middleware Vite (`/render-email/payment-receipt`) y lo envía por Brevo API. Devuelve `True`/`False` según el éxito del envío.
- **Template `PaymentReceiptEmail`** (`frontend/src/emails/PaymentReceiptEmail.jsx`, registrado como `payment-receipt` en `vite.config.js`): tiene 2 ramas según el método de pago:
  - `facturaUrl` presente (Stripe): botón/URL a la factura alojada de Stripe (`hosted_invoice_url`).
  - `facturaUrl` ausente (transferencia manual): recibo con los datos del pago (monto, plan, método, fecha).
- **Reenvío manual**: endpoint `POST /pagos/{pago_id}/reenviar-factura` (`src/routers/payments.py`). Roles `admin` (cualquier pago) y `manager` (solo los suyos; 403 si ajeno). `404` si el pago no existe, `502` si no hay email de destino o si Brevo falla. A diferencia del trigger automático, **siempre envía** (no consulta el flag) — el flag solo se escribe.
- **Frontend**: botón "Reenviar" por fila en `HistorialPagos.jsx`, que llama a `pagosService.reenviarFactura(id)` (`frontend/src/services/api.js`).

### Expiración de Suscripciones por Transferencia

El scheduler (`src/services/scheduler.py`) ejecuta cada 24h `verificar_suscripciones_transferencia()`:

```
Scheduler cada 24h:
  → Busca suscripciones transferencia activas/past_due con proximo_pago
  → Por cada una:
       ├── ¿proximo_pago < hoy?
       │      → Suscripcion.estado = "past_due"
       │      → Usuario.esta_activo = False (login bloqueado)
       │
       └── ¿quedan ≤ 5 días?
              → Envía email recordatorio (día 25 del ciclo)
```

El recordatorio se envía mediante **Brevo API** con template React Email `PaymentReminderEmail` renderizado por el middleware de Vite (`/render-email/payment-reminder`).

### Ciclo de Vida Completo (Transferencia)

```
Primer pago:
  Manager elige transferencia → datos bancarios → transfiere
  → Admin confirma (suscripción pending)
  → Suscripción active + proximo_pago = hoy+30

Día 25: 📧 Email recordatorio "vence en 5 días"
Día 30: Si no pagó → past_due + usuario desactivado

Reactivación:
  Usuario contacta al admin → hace nueva transferencia
  → Admin confirma (suscripción past_due)
  → Suscripción active + nuevo proximo_pago = hoy+30
  → Usuario reactivado ✅
```

### Frontend

| Página | Ruta | Rol | Descripción |
|--------|------|-----|-------------|
| HistorialPagos | `/pagos/historial` | admin/manager | Admin ve todos los pagos; manager solo los suyos. Columna "Usuario" visible para admin |
| AdminSuscripciones | `/admin/suscripciones` | admin | Tabla con todas las suscripciones: usuario, plan, estado (con colores), método, inicio, próximo pago |
| Navbar link Suscripciones | — | admin | Enlace en Navbar a la lista de suscripciones |
| Navbar link Pagos | — | admin/manager | Enlace en Navbar al historial de pagos |

### Panel Admin de Suscripciones

El admin puede gestionar suscripciones desde la vista `AdminSuscripciones.jsx`:

| Endpoint | Método | Auth | Descripción |
|----------|--------|------|-------------|
| `/admin/suscripciones/{id}/cancelar` | POST | admin | Cancela cualquier suscripción (Stripe, transferencia o manual). Desactiva al usuario y le quita el plan (`plan_id = NULL`) |
| `/pagos/historial` | GET | admin | Filtro `?manager_id=` permite al admin ver los pagos de un manager específico desde la vista de administración |

**Frontend:**

`AdminSuscripciones.jsx` incluye por fila:
- Botón **"Cancelar"**: llama a `POST /admin/suscripciones/{id}/cancelar` y refresca la tabla.
- Botón **"Ver pagos"**: redirige a `HistorialPagos.jsx` con query param `manager_id`.

`HistorialPagos.jsx` lee `manager_id` de los query params y lo usa para filtrar el historial desde la vista admin.

### Variables de Entorno

```env
STRIPE_SECRET_KEY=sk_test_...
STRIPE_PUBLISHABLE_KEY=pk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
```

---

## Validación de Formularios (Zod + React Hook Form)

El frontend implementa una capa de validación en tiempo real que replica las reglas de Pydantic del backend, usando **Zod** + **React Hook Form**.

### Arquitectura

```
Pydantic (backend) ← → Zod schemas (frontend)
                           │
                    @hookform/resolvers
                           │
                    React Hook Form (useForm)
                           │
              ┌────────────┼────────────┐
              │            │            │
         register()    setValue()   watch()
        (text inputs)  (Numpad /   (vista previa
                       PremiumSelect) en vivo)
```

### Schemas Zod (`frontend/src/schemas/`)

| Schema | Archivo | Validaciones clave | Equivalente Pydantic |
|--------|---------|-------------------|---------------------|
| `productoSchema` | `productoSchema.js` | nombre min 1, cantidad > 0, costo > 0, unidad enum | `ProductoCreate` |
| `platoSchema` | `platoSchema.js` | nombre min 1, precio > 0, ingredientes min 1 | `PlatoCreate` |
| `ingredienteSchema` | `platoSchema.js` | producto_id > 0, cantidad > 0 | `IngredienteReceta` |
| `loginSchema` | `authSchema.js` | email válido, password no vacío | `OAuth2` |
| `registerSchema` | `authSchema.js` | email válido, password ≥ 4, confirmación match | `ManagerRegisterRequest` |
| `resetPasswordSchema` | `authSchema.js` | token no vacío, password ≥ 4, confirmación match | `ResetPasswordRequest` |

### Integración con formularios

Los formularios migrados a React Hook Form siguen este patrón:

1. **Hook personalizado** (ej. `useProductoForm.js`) crea `useForm({ resolver: zodResolver(schema) })`
2. **Inputs de texto**: usan `{...register('campo')}` para binding automático
3. **Selects personalizados** (PremiumSelect, Numpad): usan `setValue('campo', valor)` programático
4. **Errores**: se muestran con `<FieldError message={errors.campo?.message} />`
5. **Submit**: `handleSubmit(onSubmit)` valida antes de llamar a la API

### Beneficios respecto al patrón anterior (useState crudo)

| Aspecto | Antes (useState) | Ahora (RHF + Zod) |
|---------|-----------------|-------------------|
| Validación | Solo manual en submit | Automática por campo en tiempo real |
| Feedback | Solo error genérico al enviar | Error específico al escribir |
| Binding inputs | `setForm({...form, campo: e.target.value})` | `{...register('campo')}` |
| Submit | `handleSubmit` manual con ifs | `handleSubmit(onSubmit)` con validación |
| Tipos | Ninguno | Inferidos de Zod (`z.infer`) |

## Arquitectura Frontend (React/Vite)

El frontend sigue un modelo estricto de separación de responsabilidades (UI, Hooks, Utils) para mantener los componentes principales (como `Platos`, `Productos` y `Ordenes`) limpios y escalables.

### 1. Capa de Vista (`src/pages/` y `src/components/`)
*   **`src/pages/*.jsx`**: Componentes de nivel superior que actúan exclusivamente como orquestadores. Solo importan hooks y renderizan la interfaz (JSX y Tailwind CSS), sin contener lógica compleja de negocio o estado masivo. Incluye `ManagerAlertas.jsx` para configuración de alertas.
*   **Páginas de Suscripciones**:
    *   **`Suscripciones.jsx`** — Pricing page con grid de planes, redirección a Stripe Checkout, detección del plan actual del usuario (muestra "Plan actual" deshabilitado) y enlace a transferencia bancaria.
    *   **`MiPlan.jsx`** — Detalle de suscripción activa: badge de estado (Activa/Morosa/Cancelada), plan, precio, método de pago, próximos pagos. Botones para cambiar plan (con modal de confirmación) y cancelar suscripción.
    *   **`TransferenciaBancaria.jsx`** — Página con datos bancarios (IBAN, BIC, banco, beneficiario), referencia personalizada con el email del usuario autenticado, y botones para copiar al portapapeles. Ruta: `/suscripcion/transferencia`.
    *   **`SuscripcionExito.jsx`** / **`SuscripcionCancelar.jsx`** — Páginas de retorno post-Stripe Checkout (éxito/cancelación).
*   **`src/components/ProtectedRoute.jsx`**: Componente de orden superior que envuelve las rutas privadas, redirigiendo al login si no hay un token válido.
*   **`src/components/DateRangeFilter.jsx`, `NumpadModal.jsx`, `GruposModal.jsx`, `AlertModal.jsx`, etc.**: Componentes de UI modulares y reutilizables.
*   **`src/components/ThemeToggle.jsx`**: Toggle dark/light mode con hook `useDarkMode` exportable.
*   **`src/components/AnimatedWrapper.jsx`**: Componentes animadas con Framer Motion optimizadas.
*   **`src/components/GruposModal.jsx`**: Modal para gestionar grupos de stock (crear/eliminar con límites de plan y barra de progreso).
*   **`src/components/PremiumSelect.jsx`**: Select estilizado para planes y grupos con validación visual.

### 2. Capa de Lógica de UI (`src/hooks/`)
*   **Custom Hooks (ej., `usePlatos`, `useProductoForm`, `useOrdenesFilters`)**: Encapsulan la gestión del estado de React, la interacción con la API, validaciones de formularios y reglas de interfaz. Inyectan los datos y funciones listos para usar en la capa de vista. `usePlatos` incluye `handleEliminar` (soft delete) y `handleEliminarFisico` (hard delete) con feedback visual.

### 3. Capa de Utilidades y Servicios (`src/utils/`, `src/services/`, `src/context/`, `src/schemas/`)
*   **`src/schemas/`**: Schemas Zod para validación de formularios. Reflejan las reglas de validación Pydantic del backend. Incluye `productoSchema.js`, `platoSchema.js`, `authSchema.js`.
*   **`src/utils/conversiones.js`, `calculos.js`, `exportacion.js`**: Funciones puras para manipulación de datos, cálculos financieros, conversión algorítmica de unidades y generación de archivos Excel (.xlsx), completamente independientes de React.
*   **`src/context/AuthContext.jsx`**: Provee el estado de autenticación (`user`, `token`, `login`, `logout`) a toda la aplicación. `user.plan` contiene los datos del plan activo del usuario (nombre, id, estado) y se utiliza en Navbar para mostrar el badge de plan y en Dashboard para alertas de suscripción.
*   **`src/services/api.js`**: Capa de servicios centralizada basada en Axios. Expone objetos especializados (`adminService`, `managerService`, `productosService`, `platosService`, `stockGruposService`, `managerAlertasService`, `adminCajerosService`, `rendimientosService`, `pagosService`, `onboardingService`) que encapsulan la lógica de las peticiones HTTP.
*   **`Rendimientos.jsx`**: Nueva página principal para la gestión de productos trabajados.
*   **`Modal.jsx`**: Componente de propósito general para diálogos premium.
*   **Accesibilidad (A11y)**: Todos los componentes de formulario siguen el estándar W3C, asegurando que los elementos `label` estén vinculados a sus respectivos `input` mediante `htmlFor` e `id`.

---

## Diagrama de Arquitectura Textual

```text
               [FRONTEND (React + AuthContext + TutorialContext)]
                        │
                [ProtectedRoute Check]
                        │
             [Tutorial Overlay Layer] (z-index: 9999)
                        │
            frontend/src/services/api.js
            (Interceptor: añade JWT Bearer)
                        │
                HTTP / JSON (Puerto 8000)
                        │
┌───────────────────────┼───────────────────────┐
│ FASTAPI BACKEND       │                       │
│                       ▼                       │
│  [main.py] ----> [src/routers/auth.py]        │
│                (Login -> Genera JWT)          │
│                       │                       │
│  [src/routers/*.py] <──┘                      │
│  (productos, platos, ordenes,                 │
│   admin_usuarios, admin_cajeros,              │
│   manager_usuarios, stock_grupos,             │
│   manager_alertas, payments, onboarding)      │ 
│  (Check get_current_user)                     │
│                       │                       │
│                       ▼                       │
│               Validación Pydantic             │
│                       │                       │
│              (Lógica de Negocio)              │
│          StockService / AlertService          │
│                       │                       │
│                       ▼                       │
│           src/db/connection.py (Session)      │
│       src/db/models.py (Base, Usuario,        │
│                         StockGrupo, Plan)     │
└───────────────────────┼───────────────────────┘
                        │
                        ▼
        SQL TRANSACTIONS (PostgreSQL puerto 5432)
```

---

## Sistema de Dark Mode

El sistema implementa un theme oscuro dinámico que detecta cambios en tiempo real sin recargar la página.

### Implementación (`ThemeToggle.jsx`)

```javascript
export function useDarkMode() {
    const [isDark, setIsDark] = useState(() => {
        return document.documentElement.classList.contains('dark');
    });

    useEffect(() => {
        const observer = new MutationObserver(() => {
            setIsDark(document.documentElement.classList.contains('dark'));
        });
        observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
        return () => observer.disconnect();
    }, []);

    return isDark;
}
```

###Uso en componentes

Cualquier componente puede importar y usar el hook:

```javascript
import { useDarkMode } from './components/ThemeToggle';

function MiComponente() {
    const isDark = useDarkMode();
    return <div className={isDark ? 'bg-gray-900' : 'bg-white'}>...</div>;
}
```

### DateRangeFilter

El filtro de fechas detecta automáticamente el theme y aplica estilos correspondientes. Soporta un botón "Generar" opcional para controlada manualmente la generación de reportes:

```javascript
const DateRangeFilter = ({ inicio, fin, onChange, onGenerar, variant = 'gray', showButton = false }) => {
    const isDark = useDarkMode();
    const containerClasses = isDark
        ? 'bg-gray-800 border-gray-700'
        : 'bg-white border-gray-100';
    // ...
    // Botón "Generar" (solo visible cuando showButton=true)
};
```

---

## Optimización de Animaciones (Framer Motion)

El sistema usa `layout` prop de Framer Motion para evitar re-animaciones innecesarias:

### AnimatedWrapper

```javascript
export const AnimatedList = ({ children, className = "", keyProp }) => {
    return (
        <AnimatePresence mode="popLayout">
            <motion.div
                layout
                key={keyProp}
                variants={containerVariants}
                initial="hidden"
                animate="show"
                className={className}
            >
                {children}
            </motion.div>
        </AnimatePresence>
    );
};
```

### Optimizaciones implementadas:

1. **`layout` prop**: Permite transiciones fluidas cuando elementos cambian de posición sin re-iniciar animación.
2. **`AnimatePresence`**: Envuelve listas para permitir exit animations.
3. **Stagger individual**: Las tarjetas aparecen en secuencia (`staggerChildren: 0.08`).

### Efectos Hover

El sistema implementa efectos hover específicos por tipo de elemento:

#### AnimatedHoverWrapper (Tarjetas)
- **Uso**: Dashboard (StatCards + gráfico), Platos (tarjetas de platos)
- **Efecto**: Escala 20% (`scale: 1.2`) después de 0.25s de hover
- **Transición**: 0.25s con easing `easeInOut`

```javascript
const hoverGrowVariants = {
    idle: { scale: 1 },
    hover: { scale: 1.2, transition: { duration: 0.25, delay: 0.25, ease: "easeInOut" } }
};

export const AnimatedHoverWrapper = ({ children, className = "" }) => {
    return (
        <motion.div
            variants={hoverGrowVariants}
            initial="idle"
            whileHover="hover"
            className={className}
        >
            {children}
        </motion.div>
    );
};
```

#### AnimatedHoverRow (Filas de Tabla)
- **Uso**: Órdenes, Productos (listados)
- **Efecto**: Coloramarillo en hover (`hover:bg-yellow-100 dark:hover:bg-yellow-800/50`)
- **Sin escala**: Evita desbordamiento de la tabla

```javascript
// En las páginas:
<AnimatedHoverRow className="hover:bg-yellow-100 dark:hover:bg-yellow-800/50 transition-colors">
```

#### Botón "Generar" en DateRangeFilter
- **Propósito**: Evitar múltiples peticiones durante cambios de fecha
- **Ubicación**: Solo en Dashboard (`showButton={true}`)
- **Comportamiento**: Manual, el usuario hace clic para generar reportes

```javascript
<DateRangeFilter
    showButton={true}
    onGenerar={handleGenerarReporte}
    // ...
/>
```

---

##Optimización de Datos (usePlatos)

Para evitar refetch innecesarios tras acciones CRUD, el hook usa actualizaciones locales:

```javascript
const handleEliminar = async (id) => {
    await platosService.eliminar(id);
    // Actualización local en lugar de refetch completo
    setPlatos(prev => prev.map(p =>
        p.id === id ? { ...p, esta_activo: false } : p
    ));
};
```

Esto reduce:
- Llamadas HTTP innecesarias
- Re-renders de la lista
- Re-animaciones de Framer Motion
---

## Componentes Destacados

*   **`Dashboard.jsx`**: Centraliza la visualización de datos económicos mediante Recharts.
*   **`DateRangeFilter.jsx`**: Componente reutilizable con soporte para múltiples variantes visuales (white/gray), detección automática de dark mode, y botón "Generar" opcional para controlar manualmente la generación de reportes.
*   **`NumericNumpad.jsx`**: Componente reutilizable de teclado virtual con lógica de reemplazo inteligente.
*   **`ThemeToggle.jsx`**: Toggle dark/light mode con hook `useDarkMode` exportable y MutationObserver para detección en tiempo real.
*   **`AnimatedWrapper.jsx`**: Componentes animadas con Framer Motion optimizadas (`layout` prop, `staggerChildren`). Incluye `AnimatedHoverWrapper` (efecto hover escalado 20%) y `AnimatedHoverRow` (efecto hover color para filas de tabla).
*   **`usePlatos.js`**: Hook con actualizaciones locales para evitar refetch innecesario tras mutations.
*   **`RoleChecker`**: Clase de utilidad en el backend para gestionar permisos granulares por rol de usuario.
*   **`_aplicar_filtros_orden`**: Helper en el backend que centraliza la lógica de consultas SQLAlchemy para reportes e historial de ventas.
*   **`src/services/scheduler.py`**: Scheduler APScheduler para envío de alertas batch cada 24h.
*   **`src/services/alerts.py`**: Servicio de alertas con métodos batch para email y WhatsApp (CallMeBot).

### Comparativa: Componentes de AnimatedWrapper

| Componente | Propósito | Uso |
|-----------|----------|-----|
| `AnimatedList` | Lista animada con entrada | Dashboard, Platos |
| `AnimatedCard` | Tarjeta animada con entrada | Dashboard (tabla resumen) |
| `AnimatedTableBody` | Cuerpo de tabla animado | Todas las páginas |
| `AnimatedTableRow` | Fila de tabla animada | Dashboard, Ordenes, Productos |
| `AnimatedHoverWrapper` | Escala 20% en hover + delay 0.25s | Dashboard (StatCards, gráfico), Platos (tarjetas) |
| `AnimatedHoverRow` | Color hover amarillo + sin escala | Ordenes, Productos (filas de tabla) |

---

## Estrategia de Testing y Calidad

El proyecto implementa una pirámide de pruebas robusta para asegurar la confiabilidad del sistema ante cambios y refactorizaciones.

### 1. Tests Unitarios (`tests/unit/`)
Se centran en la lógica pura de negocio, aislada de la base de datos y servicios externos mediante el uso de **Mocks**.

*   **Conversiones y Normalización**: Validación exhaustiva de redondeos (`half-up`) y transformaciones entre unidades métricas compatibles.
*   **Gestión de Rendimientos**: Pruebas de los algoritmos de cálculo de merma y la lógica inversa para la reposición de stock bruto (modos `reconvertir` vs `reponer`).
*   **Lógica de Alertas**: Verificación de la configuración dinámica de notificaciones. Asegura que los managers reciban alertas solo por los canales activos y con sus credenciales específicas.
*   **Modelos y Schemas**: Validación de las restricciones de Pydantic y comportamientos por defecto de los modelos SQLAlchemy.

### 2. Tests de Integración (`tests/integration/`)
Validan la interacción entre múltiples componentes, incluyendo la base de datos real (PostgreSQL en contenedor de test) y el sistema de autenticación.

*   **Seguridad y Aislamiento (RBAC)**: Verificación de que los usuarios solo puedan acceder y modificar recursos que les pertenecen. Pruebas de intentos de acceso cruzado (un manager intentando operar sobre productos de otro) devolviendo `403 Forbidden`.
*   **Flujos de Negocio**: Simulación de ciclos completos, desde el registro de un manager, creación de inventario, procesamiento de rendimientos hasta la venta y reversión de stock.
*   **Ciclo de Autenticación**: Validación de tokens JWT, flujos de verificación de email y recuperación de contraseña con tokens de un solo uso.
*   **Integridad Referencial**: Pruebas de borrado en cascada y preservación de datos históricos.

### 3. Herramientas de Calidad

| Herramienta | Función | Implementación |
|-------------|---------|----------------|
| **Pytest** | Framework de ejecución | Soporte para tests asíncronos (`pytest-asyncio`) |
| **SonarLint** | Análisis Estático | Integración en IDE para detección temprana de code smells y vulnerabilidades |
| **structlog** | Logging | Trazabilidad estructurada para debugging rápido en entornos de test y prod |

### 4. Cobertura por Archivo de Test

| Archivo | Nivel | Foco Principal |
|---------|-------|----------------|
| `test_conversiones.py` | Unit | Matemática de unidades y precisión decimal |
| `test_rendimientos.py` | Unit | Lógica de mermas y modos de eliminación |
| `test_alerts.py` | Unit | Configuración de notificaciones Manager/Global |
| `test_rendimiento.py` | Integration | Endpoints de rendimientos y seguridad RBAC |
| `test_auth_flows.py` | Integration | JWT, Registro, Verificación de Email, Password Reset |
| `test_usuarios.py` | Integration | Límites de planes, jerarquía Manager/Cajero |
| `test_productos.py` | Integration | CRUD de inventario y stock crítico |

---

## Sistema de Planes y Gestión de Cajeros

### Introducción

El sistema implementa un módulo de gestión de cajeros basado en planes de suscripción:
- Cada **manager** tiene un **plan** asignado ( FK `plan_id`)
- Cada **cajero** apunta a un **manager** (FK `manager_id`)
- El **plan** define el límite máximo de cajeros activos y grupos de stock permitidos
- Los **cajeros activos** = usuarios con `rol='cajero'`, `manager_id=X`, `esta_activo=True`

### Planes Disponibles

| Plan | Máximo Cajeros Activos | Máximo Grupos de Stock |
|------|------------------|---------------------|
| básico | 2 | 1 |
| profesional | 4 | 2 |
| enterprise | 10 | 5 |

### Modelos

```
Plan (tabla: planes)
├── id: int (PK)
├── nombre: str (unique)
└── max_cajeros: int

Usuario (extendida)
├── plan_id: int (FK → planes, nullable)
└── manager_id: int (FK → usuarios.id, nullable)
```

### Servicios Centralizados

```python
# src/services/usuarios.py

async def puede_crear_cajero(manager: Usuario, db: AsyncSession) -> bool:
    """
    Valida si el manager puede crear un cajero.
    - Lanza 403 si no tiene plan
    - Lanza 403 si límite alcanzado
    """
    
async def get_cajero_resumen(manager_id: int, db: AsyncSession) -> dict:
    """
    Retorna resumen de cajeros para un manager.
    Returns: { cajeros_activos, max_cajeros, plan_nombre, tiene_plan }
    """
```

### Endpoints y Resúmenes Separados

**Admin** (`/admin/cajeros/*`):
- Acceso: solo rol `admin`
- Resumen global: todos los managers con sus cajeros
- Carga lazy de listas de cajeros por manager

```
GET /admin/cajeros/resumen
[
  {
    "manager_id": 2,
    "manager_email": "manager@email.com",
    "plan_nombre": "básico",
    "max_cajeros": 2,
    "cajeros_activos": 1,
    "tiene_plan": true
  }
]
```

**Manager** (`/manager/usuarios/*`):
- Acceso: solo rol `manager` + token
- Resumen propio: solo sus cajeros

```
GET /manager/usuarios/resumen
{
  "cajeros_activos": 1,
  "max_cajeros": 2,
  "plan_nombre": "básico",
  "tiene_plan": true
}
```

### Validaciones encascade (POST /admin/cajeros)

1. Manager existe → 404
2. Tiene plan → 403
3. Límite alcanzado → 403
4. Email único → 400

### Indicadores Visuales (Frontend)

| Uso | Condición | Color |
|----|----------|-------|
| < 75% | Verde | 🟢 `bg-green-500` |
| 75-99% | Naranja | 🟠 `bg-orange-500` |
| 100% | Rojo | 🔴 `bg-red-500` |
| Sin plan | Gris | ⚫ `bg-gray-300` |

### Diagrama de Flujo

```
[Admin] ──GET /admin/cajeros/resumen──> [Lista de Managers]
                                        │
                                        ▼
                              [Expande fila] ──GET /admin/cajeros/managers/{id}/cajeros
                                        │
                                        ▼
                              [Lista de cajeros del manager]

[Admin] ──POST /admin/cajeros────> [Valida 1,2,3,4] ──> [Crea cajero]

[Manager] ──GET /manager/usuarios/resumen──> [Resumen propio]
                                        │
                                        ▼
                              [Barra de progreso + colores]

[Manager] ──POST /manager/usuarios──> [puede_crear_cajero()] ──> [Crea cajero]

### Edición y Eliminación de Cajeros (Nuevo)

Se ha implementado el ciclo de vida completo (CRUD) para cajeros:
- **Edición**: Permite actualizar email, contraseña, estado de activación y asignación de grupo. El envío de `grupo_id: 0` desde el frontend dispara la lógica para establecer el campo como `NULL` (desasignación).
- **Eliminación Física**: A diferencia de los productos (soft-delete), los cajeros pueden ser eliminados físicamente de la base de datos tras confirmación en un `AlertModal`.
- **Eliminación de Huérfanos**: Se ha habilitado un endpoint directo (`/admin/cajeros/cajeros/{id}`) para eliminar cajeros sin manager asignado, permitiendo limpiar el staff "huérfano" desde la vista jerárquica de Admin.
- **Integridad**: Tanto el Admin como el Manager validan la jurisdicción (solo operan sobre cajeros vinculados a su manager_id).
```

---

## Gestión de Platos - Soft y Hard Delete

### Introducción
El sistema implementa dos niveles de eliminación para platos:
- **Soft Delete**: Desactiva el plato (`esta_activo = False`) preservando la integridad referencial
- **Hard Delete**: Eliminación física del plato y su receta (ingredientes)

### Implementación en Backend

**Endpoints en `src/routers/platos.py`:**

| Método | Endpoint | Descripción |
|--------|---------|--------------|
| DELETE | `/platos/{id}` | Soft delete (204 No Content) |
| DELETE | `/platos/{id}/hard` | Hard delete con manejo de errores (204 No Content) |

**Manejo de Errores:**
```python
from sqlalchemy.exc import IntegrityError

except IntegrityError:
    await db.rollback()
    raise HTTPException(409, "No se puede eliminar: el plato tiene referencias")
```

### Corrección de Integridad Referencial

**Issue**: `OrdenDetalle.plato_id` no tenía `ON DELETE CASCADE`

**Fix en `src/db/models.py`:**
```python
# Antes:
plato_id: Mapped[int] = mapped_column(ForeignKey("platos.id"))

# Después:
plato_id: Mapped[int] = mapped_column(ForeignKey("platos.id", ondelete="CASCADE"))
```

**Migración Alembic**: `migrations/versions/add_cascade_plato_orden_detalle.py`

### Gestión de Sesiones de BD

**Fix en `src/db/connection.py`:**
```python
async def get_db() -> AsyncGenerator[AsyncSession, None]:
    async with AsyncSessionLocal() as db:
        try:
            yield db
        except Exception:
            await db.rollback()  # Fix: rollback en errores
            raise
        finally:
            await db.close()
```

Esto evita que errores de base de datos corrompan el pool de conexiones, permitiendo múltiples operaciones DELETE secuenciales.

### Implementación en Frontend

**Hook `frontend/src/hooks/usePlatos.js`:**
- `handleEliminar`: Soft delete con alertas de éxito/error
- `handleEliminarFisico`: Hard delete para platos inactivos

**Servicio `frontend/src/services/api.js`:**
```javascript
eliminarFisico: (id) => api.delete(`/platos/${id}/hard`)
```

**UI `frontend/src/pages/Platos.jsx`:**
- Para platos inactivos: botón de basura roja para eliminación permanente
- Feedback visual mediante `alert()` para éxito y errores (evita errores silenciados)

### Flujo de Eliminación

```
[Usuario] ──Click botón basura──> [Soft Delete: DELETE /platos/{id}]
                                         │
                                         ▼
                              [Plato: esta_activo = False]
                                         │
                        [Botón "Eliminar Permanentemente"]
                                         │
                                         ▼
                              [Hard Delete: DELETE /platos/{id}/hard]
                                         │
                                         ▼
                              [Plato + Ingredientes eliminados]
```

---

## Gestión de Borrado de Managers (Cascada Manual)

Debido a que el sistema utiliza `ondelete="SET NULL"` en varias claves foráneas para preservar la integridad histórica (ej: quién creó un producto originalmente), el borrado de un manager requiere un procedimiento manual jerárquico para limpiar dependencias sin violar restricciones de integridad referencial.

### Orden de Ejecución Obligatorio

El endpoint `DELETE /admin/usuarios/{id}` implementa el siguiente orden de borrado:

1.  **PlatoIngrediente**: Registros intermedios que vinculan platos con productos y rendimientos.
2.  **RendimientoAlimento**: Definiciones de merma y aprovechamiento.
3.  **Plato**: Menú creado por el manager.
4.  **Producto**: Inventario bruto.
5.  **StockGrupo**: Categorías de organización.
6.  **Cajeros**: Usuarios dependientes del manager.
7.  **Manager**: Finalmente se elimina el registro del manager en la tabla `usuarios`.

### Preservación de Datos
- Las **Órdenes** se conservan en la base de datos para auditoría histórica, manteniendo sus relaciones con productos y platos mediante las FKs configuradas para no bloquear el borrado.
- Los cajeros creados por el manager son eliminados físicamente para evitar usuarios huérfanos sin supervisión.

---

## Gestión de Grupos de Stock

### Introducción

El sistema permite organizar productos y platos en grupos lógicos de stock:
- Cada **manager** puede crear sus propios grupos de stock
- Los **productos** y **platos** pueden asignarse a un grupo específico
- El **plan** define el límite máximo de grupos permitidos
- Los grupos permiten filtrar alertas y organizar el inventario

### Modelo StockGrupo

```python
class StockGrupo(Base):
    __tablename__ = "stock_grupos"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    nombre: Mapped[str] = mapped_column(String(100), nullable=False)
    descripcion: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    created_by_id: Mapped[Optional[int]] = mapped_column(
        ForeignKey("usuarios.id", ondelete="SET NULL"), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())

    # Relaciones
    created_by: Mapped[Optional["Usuario"]] = relationship(foreign_keys="[StockGrupo.created_by_id]")
    productos: Mapped[List["Producto"]] = relationship(back_populates="grupo")
    usuarios: Mapped[List["Usuario"]] = relationship(back_populates="alerta_grupo")
```

### Límites por Plan

El campo `max_grupos` en el modelo `Plan` define cuántos grupos puede crear cada manager:

| Plan | Máximo Grupos |
|------|----------------|
| básico | 1 |
| profesional | 2 |
| enterprise | 5 |

### Validación en Backend

```python
# En stock_grupos.py - crear_grupo()
if user.rol == "manager":
    if not user.plan:
        raise HTTPException(403, "No tienes un plan asignado")

    resultado_count = await db.execute(
        select(func.count(StockGrupo.id)).where(StockGrupo.created_by_id == user.id)
    )
    total_grupos = resultado_count.scalar()

    if total_grupos >= user.plan.max_grupos:
        raise HTTPException(403, f"Tu plan permite máximo {user.plan.max_grupos} grupo(s)")
```

### Endpoints de Stock Grupos

| Método | Endpoint | Descripción |
|--------|---------|--------------|
| GET | `/stock-grupos/` | Listar grupos (manager: solo suyos, admin: todos con filtro `manager_id`) |
| POST | `/stock-grupos/` | Crear grupo (valida límite del plan) |
| PATCH | `/stock-grupos/{id}` | Actualizar grupo (solo creador o admin) |
| DELETE | `/stock-grupos/{id}` | Eliminar grupo (productos quedan con `grupo_id = NULL`) |

### Integración con Productos y Platos

Tanto `Producto` como `Plato` tienen un campo `grupo_id` opcional:

```python
# En Producto y Plato
grupo_id: Mapped[Optional[int]] = mapped_column(
    ForeignKey("stock_grupos.id", ondelete="SET NULL"), nullable=True, default=None
)
grupo: Mapped[Optional["StockGrupo"]] = relationship(back_populates="productos")  # o "platos"
```

### Frontend: GruposModal

El componente `GruposModal.jsx` permite gestionar grupos:
- Lista grupos existentes con barra de progreso
- Crea nuevos grupos con validación de límite
- Elimina grupos (con confirmación)
- Muestra indicador visual: verde (<75%), naranja (75-99%), rojo (100%)

```javascript
// Uso de stockGruposService
const res = await stockGruposService.listar()
setGrupos(res.data || [])

// Crear
await stockGruposService.crear({ nombre, descripcion })

// Eliminar
await stockGruposService.eliminar(id)
```

---

## Gestión de Rendimientos y Reposición Inteligente de Merma

### Concepto

Un **rendimiento** representa la transformación de un producto bruto en un producto trabajado con merma.
Ejemplo: "Papa con cáscara" (stock bruto) -> "Papa pelada" al 75% (stock trabajado).

El sistema permite "procesar" el stock bruto:
1. Se descuenta la cantidad procesada del stock bruto (`Producto.cantidad`).
2. Se acumula el producto útil en `RendimientoAlimento.stock_trabajado`.

### Reposición Interactiva al Eliminar

Cuando un usuario decide eliminar una definición de rendimiento que contiene `stock_trabajado` acumulado, el sistema NO lo descarta automáticamente para evitar pérdida de inventario. En su lugar, el frontend despliega un **Modal de Opciones de Eliminación** con 3 decisiones:

1. **RECONVERTIR (Recomendado)**: El sistema aplica la inversa del porcentaje de rendimiento (`stock_trabajado / porcentaje_rendimiento`) para calcular el peso bruto original y lo suma de vuelta a `Producto.cantidad`.
2. **REPONER DIRECTO**: El sistema toma el valor de `stock_trabajado` tal cual y lo suma a `Producto.cantidad` sin aplicar matemática inversa.
3. **DESCARTAR**: El `stock_trabajado` se elimina por completo sin devolver nada al stock bruto.

### Endpoint de Eliminación

```python
# src/routers/rendimientos.py
@router.delete("/{rendimiento_id}")
async def eliminar_rendimiento(
    rendimiento_id: int, 
    modo: str = Query(default='descartar', description="reconvertir | reponer | descartar"),
):
    # Lógica de reposición...
    if modo == 'reconvertir':
        producto.cantidad += round(rend.stock_trabajado / rend.porcentaje_rendimiento, 4)
    elif modo == 'reponer':
        producto.cantidad += rend.stock_trabajado
    
    await db.delete(rend)
```

---

## Configuración de Alertas por Manager

### Introducción

A diferencia de las alertas globales del sistema (configuradas vía variables de entorno), cada **manager** puede configurar sus propias alertas:
- Email personalizado para recibir alertas de stock bajo
- WhatsApp personalizado vía CallMeBot
- Filtro por grupo de stock específico (solo recibe alertas de ese grupo)
- Activación/desactivación independiente por canal

### Campos en Modelo Usuario

```python
class Usuario(Base):
    # Configuración de alertas (opcional por usuario)
    alerta_email: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    alerta_email_activo: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    alerta_whatsapp: Mapped[Optional[str]] = mapped_column(String(30), nullable=True)
    alerta_whatsapp_key: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    alerta_whatsapp_activo: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    alerta_grupo_id: Mapped[Optional[int]] = mapped_column(
        ForeignKey("stock_grupos.id", ondelete="SET NULL"), nullable=True
    )
    alerta_grupo: Mapped[Optional["StockGrupo"]] = relationship(
        "StockGrupo", foreign_keys="[Usuario.alerta_grupo_id]", back_populates="usuarios"
    )
```

### Endpoints de Manager Alertas

| Método | Endpoint | Descripción |
|--------|---------|--------------|
| GET | `/manager/alertas/` | Obtener configuración de alertas del manager autenticado |
| PATCH | `/manager/alertas/` | Actualizar configuración (email, WhatsApp, grupo filtro) |

### Página ManagerAlertas.jsx

La página `ManagerAlertas.jsx` permite configurar:
- **Email**: Activar/desactivar, configurar dirección destino
- **WhatsApp**: Activar/desactivar, configurar número (+34...) y API Key de CallMeBot
- **Grupo de filtro**: Selector con `PremiumSelect` para elegir grupo (o "Todos mis productos")

```javascript
// Servicio managerAlertasService
export const managerAlertasService = {
    obtener: () => api.get('/manager/alertas/'),
    actualizar: (data) => api.patch('/manager/alertas/', data)
}
```

### Diferencia con Alertas Globales

| Característica | Alertas Globales (Admin) | Alertas por Manager |
|---------------|------------------------|---------------------|
| Configuración | Variables de entorno (.env) | Base de datos (tabla usuarios) |
| Alcance | Todos los productos del sistema | Productos del manager (o grupo específico) |
| Canales | Email + WhatsApp (uno solo) | Email + WhatsApp (por manager) |
| Activación | Automática (scheduler 24h) | Solo si `alerta_*_activo = True` |
| Filtro | Ninguno | Por `alerta_grupo_id` |

---

## Sistema de Desactivación de Usuarios

### Introducción

El sistema implementa un mecanismo centralizado para activar/desactivar usuarios:
- Unadmin puede activar o desactivar cualquier usuario (manager o cajero)
- Los usuarios desactivados no pueden acceder al sistema
- Si un manager está desactivado, sus cajeros tampoco pueden acceder

### Función Centralizada

```python
# src/services/usuarios.py

async def validar_usuario_activo(user: Usuario, db: AsyncSession) -> None:
    """
    Valida que el usuario pueda acceder al sistema.
    - Lanza 403 si el usuario está desactivado
    - Lanza 403 si es cajero y su manager está desactivado
    """
    if not user.esta_activo:
        raise HTTPException(403, "Usuario desactivado")

    if user.rol == "cajero":
        manager = await db.get(Usuario, user.manager_id)
        if not manager:
            raise HTTPException(403, "Manager no encontrado")
        if not manager.esta_activo:
            raise HTTPException(403, "Manager desactivado")
```

### Integración en get_current_user

La función se ejecuta automáticamente en `src/db/connection.py` dentro de `get_current_user`:

```python
await validar_usuario_activo(user, db)
```

Esto asegura que TODOS los endpoints protegidos validen automáticamente el estado del usuario.

### Endpoints Admin

| Endpoint | Descripción |
|----------|----------|
| `PATCH /admin/usuarios/{id}/desactivar` | Desactiva usuario + cajeros en cascada (bulk update) |
| `PATCH /admin/usuarios/{id}/activar` | Activa usuario (no reactiva cajeros automáticamente) |
| `GET /admin/usuarios/arbol` | Listado jerárquico: managers con sus cajeros |

### Desactivación en Cascada

Cuando un admin desactiva un manager:
1. El manager queda inactivo (`esta_activo = False`)
2. **Bulk update** desactiva todos sus cajeros automáticamente
3. Si un cajero es desactivado, no afecta al manager

```python
# Bulk update (más eficiente que iterar)
await db.execute(
    update(Usuario)
    .where(Usuario.manager_id == user.id)
    .values(esta_activo=False)
)
```

### Listado Jerárquico (/arbol)

El endpoint `GET /admin/usuarios/arbol` retorna estructura anidada:

```json
[
  {
    "id": 1,
    "email": "manager@email.com",
    "rol": "manager",
    "esta_activo": true,
    "cajeros": [
      { "id": 2, "email": "cajero@email.com", "rol": "cajero", "esta_activo": true }
    ]
  }
]
```

Incluye cajeros huérfanos (sin manager) al final.

### Edge Cases

1. **Admin no puede desactivarse a sí mismo**: El backend valida y lanza 400
2. **Cajero con manager inactivo**: Bloqueado automáticamente por `validar_usuario_activo`
3. **Usuario reactivado**: Puede acceder inmediatamente (cajeros permanecen inactivos)
4. **Desactivación en masa**: Bulk update para mejor performance

### Tests Unitarios

| Test | Caso |
|------|------|
| `test_usuario_activo_pasa` | Usuario activo puede acceder |
| `test_usuario_desactivado_bloqueado` | Usuario inactivo → 403 |
| `test_cajero_con_manager_desactivado` | Cajero + manager inactivo → 403 |
| `test_cajero_sin_manager` | Cajero sin manager → 403 |
| `test_manager_no_existe` | Manager inexistente → 403 |
| `test_reactivacion_correcta` | Usuario reactivado puede acceder |

---

## Estándares de Calidad y Mantenibilidad

El proyecto se mantiene bajo estrictos estándares de calidad validados por SonarQube y Mutation Testing:

### 1. Backend (Python/FastAPI)
- **Annotated Type Hints**: Uso sistemático de `Annotated` para dependencias (`SessionDep`, `AdminDep`, `ManagerDep`).
- **Documentación de Errores**: Todos los endpoints documentan sus posibles excepciones (`HTTPException`) en el parámetro `responses` del decorador.
- **Constantes de Mensajes**: Centralización de literales repetidos (ej. `USER_NOT_FOUND`) para facilitar la internacionalización y evitar errores tipográficos.
- **Async Safety**: Limpieza de palabras clave `async` innecesarias en funciones puramente síncronas.

### 2. Frontend (React)
- **Servicios Centralizados**: Eliminación de instancias de Axios locales. Todo el tráfico pasa por `src/services/api.js`.
- **Modern JavaScript**: Uso de `Number.parseInt` sobre el global `parseInt`, encadenamiento opcional (`?.`) y desestructuración limpia.
- **Accesibilidad**: Validación de etiquetas de formulario y roles ARIA básicos.

### 3. Tests
- **Precisión de Flotantes**: Uso de `pytest.approx()` en todas las aserciones que involucran cálculos de stock o precios para evitar fallos por precisión decimal.
- **Semántica de Tests**: Reemplazo de `assert True` por `pytest.skip()` en funcionalidades pendientes de implementación.

---

## Logging Estructurado

### Middleware de Logging de Excepciones

El `main.py` incluye un middleware que captura excepciones no controladas y las registra con structlog:

```python
@app.middleware("http")
async def exception_logging_middleware(request: Request, call_next):
    try:
        return await call_next(request)
    except Exception as e:
        logger.error(
            "unhandled_exception",
            path=request.url.path,
            method=request.method,
            exception=str(e),
            exc_info=True  # Añade el traceback al log
        )
        return JSONResponse(
            status_code=500,
            content={"detail": "Internal Server Error"}
        )
```

### Configuración de Structlog

El archivo `src/utils/logging.py` configura structlog para:
- Formato JSON para fácil procesamiento
- Inclusión de timestamp, nivel y mensaje
- Integración con el sistema de logging estándar de Python

```python
# Ejemplo de uso en main.py
import structlog
from src.utils.logging import setup_logging

setup_logging()
logger = structlog.get_logger()

logger.info("server_startup", message="El servidor se está iniciando...")
logger.error("unhandled_exception", path="/api/test", exception="Error details")
```

---

## Observabilidad

El sistema cuenta con una capa de observabilidad para monitoreo, trazabilidad y diagnóstico en producción.

### Logging Middleware por Request

`main.py` incluye un middleware de logging que registra cada request en formato JSON estructurado:

```python
@app.middleware("http")
async def logging_middleware(request: Request, call_next):
    request_id = str(uuid.uuid4())[:8]  # uuid corto
    client_ip = request.client.host

    # Vincula al contexto de structlog para todos los logs dentro de este request
    structlog.contextvars.bind_contextvars(request_id=request_id, client_ip=client_ip)

    inicio = time.perf_counter()
    response = await call_next(request)
    duracion_ms = round((time.perf_counter() - inicio) * 1000, 2)

    logger.info(
        "request",
        method=request.method,
        path=request.url.path,
        status=response.status_code,
        duration_ms=duracion_ms,
    )

    structlog.contextvars.clear_contextvars()
    return response
```

**Campos de cada log request:** `method`, `path`, `status`, `duration_ms`, `request_id`, `client_ip`.

**Contexto automático:** `request_id` (uuid de 8 caracteres) y `client_ip` se vinculan vía `structlog.contextvars.bind_contextvars()`, por lo que cualquier log emitido durante el procesamiento del request hereda automáticamente estos campos sin pasarlos explícitamente.

### Health Checks

| Endpoint | Tipo | Checks |
|----------|------|--------|
| `GET /health` | Liveness | Responde `{"status": "ok"}` — indica que el proceso está vivo |
| `GET /health/ready` | Readiness | Verifica: conexión a PostgreSQL (`SELECT 1`), Brevo API configurada (`BREVO_API_KEY`), Stripe configurado (`STRIPE_SECRET_KEY`). Devuelve checks individuales con `ok`/`error` y status global `healthy`/`unhealthy` |

Ejemplo de respuesta `/health/ready`:
```json
{
  "status": "healthy",
  "checks": {
    "database": {"status": "ok"},
    "brevo": {"status": "ok"},
    "stripe": {"status": "ok"}
  }
}
```

### Log Level Configurable

La verbosidad del logging se controla vía variable de entorno `LOG_LEVEL` (default: `INFO`). Valores aceptados: `DEBUG`, `INFO`, `WARNING`, `ERROR`, `CRITICAL`.

```python
# En src/utils/logging.py
log_level = os.getenv("LOG_LEVEL", "INFO").upper()
logging.basicConfig(level=getattr(logging, log_level))
```

En producción se recomienda `INFO`; para debugging se puede subir a `DEBUG`.

### Cobertura de Tests

- **82% de cobertura** (`pytest-cov` instalado como dependencia de desarrollo)
- **233 tests passed**, 4 failed (pre-existentes: 3 `test_alerts.py` + 1 `test_db_connection.py`)
- Comando: `docker compose exec app uv run python -m pytest tests/ --cov=src --cov-report=term`

---

## Componentes Destacados (Nuevos)

*   **`Dashboard.jsx`**: Centraliza la visualización de datos económicos mediante Recharts.
*   **`DateRangeFilter.jsx`**: Componente reutilizable con soporte para múltiples variantes visuales (white/gray), detección automática de dark mode, y botón "Generar" opcional para controlar manualmente la generación de reportes.
*   **`NumericNumpad.jsx`**: Componente reutilizable de teclado virtual con lógica de reemplazo inteligente.
*   **`ThemeToggle.jsx`**: Toggle dark/light mode con hook `useDarkMode` exportable y MutationObserver para detección en tiempo real.
*   **`AnimatedWrapper.jsx`**: Componentes animadas con Framer Motion optimizadas (`layout` prop, `staggerChildren`). Incluye `AnimatedHoverWrapper` (efecto hover escalado 20%) y `AnimatedHoverRow` (efecto hover color para filas de tabla).
*   **`GruposModal.jsx`**: Modal para gestionar grupos de stock con barra de progreso y validación de límites de plan.
*   **`ManagerAlertas.jsx`**: Página para configurar alertas de stock por manager (email/WhatsApp/grupo filtro).
*   **`PremiumSelect.jsx`**: Select estilizado para planes y grupos con validación visual.
*   **`AlertModal.jsx`**: Modal de alertas reutilizable para mensajes de éxito/error.
*   **`usePlatos.js`**: Hook con actualizaciones locales para evitar refetch innecesario tras mutations.
*   **`RoleChecker`**: Clase de utilidad en el backend para gestionar permisos granulares por rol de usuario.
*   **`_aplicar_filtros_orden`**: Helper en el backend que centraliza la lógica de consultas SQLAlchemy para reportes e historial de ventas.
*   **`src/services/scheduler.py`**: Scheduler APScheduler para envío de alertas batch cada 24h.
*   **`src/services/alerts.py`**: Servicio de alertas con métodos batch para email y WhatsApp (CallMeBot).
*   **`src/utils/logging.py`**: Configuración de structlog para logging estructurado.

### Comparativa: Componentes de AnimatedWrapper

| Componente | Propósito | Uso |
|-----------|----------|-----|
| `AnimatedList` | Lista animada con entrada | Dashboard, Platos |
| `AnimatedCard` | Tarjeta animada con entrada | Dashboard (tabla resumen) |
| `AnimatedTableBody` | Cuerpo de tabla animado | Todas las páginas |
| `AnimatedTableRow` | Fila de tabla animada | Dashboard, Ordenes, Productos |
| `AnimatedHoverWrapper` | Escala 20% en hover + delay 0.25s | Dashboard (StatCards, gráfico), Platos (tarjetas) |
| `AnimatedHoverRow` | Color hover amarillo + sin escala | Ordenes, Productos (filas de tabla) |

---

## Sistema de Rendimientos y Control de Merma

### Introducción

El módulo de rendimientos permite gestionar la transformación de productos brutos (comprados) en productos trabajados (listos para cocina), controlando la merma y asegurando un costeo preciso.

### Modelo RendimientoAlimento

```python
class RendimientoAlimento(Base):
    __tablename__ = "rendimientos_alimentos"

    id: Mapped[int] = mapped_column(primary_key=True)
    producto_id: Mapped[int] = mapped_column(ForeignKey("productos.id", ondelete="CASCADE"))
    nombre_trabajado: str               # Ej: "Papa Pelada"
    porcentaje_rendimiento: float       # Ej: 0.75 (75%)
    stock_trabajado: float = 0.0        # Stock neto disponible
    reposicion_trabajado: float = 0.0    # Umbral de alerta para stock trabajado
    grupo_id: Optional[int]             # Asociación a Negocio/Sede
```

### Lógica de Transformación (Procesar)

El sistema permite convertir stock bruto en trabajado mediante una operación atómica:
1. **Entrada**: `cantidad_bruta` (ej: 10kg de papa con cáscara).
2. **Cálculo**: `cantidad_trabajada = cantidad_bruta * porcentaje_rendimiento` (ej: 7.5kg).
3. **Acción**:
   - Descuenta `cantidad_bruta` del `Producto.stock`.
   - Suma `cantidad_trabajada` al `RendimientoAlimento.stock_trabajado`.

### Integración con Recetas y Costeo

Las recetas (`Platos`) pueden usar ingredientes en estado bruto o trabajado:
- **Ingrediente Normal**: Usa `producto.costo_unitario` directamente.
- **Ingrediente con Rendimiento**: El sistema calcula el costo real considerando la merma.
  
**Fórmula de Costo:**
`Costo Real = (Cantidad Neta / % Rendimiento) * Costo Unitario Bruto`

Esto asegura que el precio de venta refleje el desperdicio inevitable en la preparación (ej: huesos de carne, piel de vegetales).

---

## Sistema de Filtrado Jerárquico y UX

### Filtrado Multi-Negocio
Para soportar organizaciones con múltiples sedes, se ha implementado un sistema de navegación jerárquica:
1. **Filtro Primario (Manager)**: Disponible para administradores para aislar datos de un cliente específico.
2. **Filtro Secundario (Negocio/Grupo)**: Aparece dinámicamente tras seleccionar un manager. Filtra productos, platos y rendimientos vinculados a esa sede específica.

### Mejoras de UX y Animaciones
- **Visibilidad Condicional**: Los filtros secundarios permanecen ocultos hasta que su dependencia (manager) es seleccionada, reduciendo la carga cognitiva.
- **Smooth Transitions**: Uso de `AnimatePresence` de Framer Motion para entradas/salidas suaves de componentes de filtro, evitando saltos bruscos en el layout.
- **Feedback en Tiempo Real**: El formulario de platos integra cálculos reactivos que muestran el impacto de la merma en el costo y margen bruto antes de confirmar los cambios.

---

## Sistema de Inducción Interactiva (Onboarding)

El sistema incluye un motor de tutoriales avanzado que guía a los nuevos usuarios a través de las funcionalidades críticas mediante acciones reales ("aprender haciendo").

### 1. Motor de Estados (`TutorialContext.jsx`)
- **Event-Driven Progression**: Además de clics manuales, el tutorial avanza mediante eventos personalizados (`tutorial-action`). Esto permite que el tutorial espere a que una acción de base de datos (como crear un producto) se complete con éxito antes de pasar al siguiente paso.
- **Filtrado por Rol**: El `TutorialContext` utiliza el rol del usuario (`manager`, `cajero`) para filtrar los pasos definidos en `TUTORIAL_STEPS`. Cada paso tiene un campo `role` opcional.
- **Persistencia Segmentada**: El progreso se guarda en `localStorage` usando claves dinámicas por rol (`tutorial_completed_manager`, `tutorial_completed_cajero`), permitiendo una inducción limpia para cada perfil en el mismo navegador.
- **Contenido Dinámico**: Los pasos de bienvenida y fin adaptan su título y texto en tiempo real basándose en el rol del usuario conectado.

### 2. Capa Visual (`TutorialOverlay.jsx`)
- **Resaltado Dinámico (Masking)**: Utiliza un elemento SVG que cubre toda la pantalla con una regla de relleno `even-odd`. Esto permite crear "agujeros" sobre los elementos del DOM que se quieren resaltar.
- **Passthrough de Eventos**: Gracias a la técnica de SVG `even-odd` y el uso selectivo de `pointer-events`, el usuario puede interactuar directamente con los elementos resaltados (clics reales) mientras el resto de la pantalla permanece protegida pero visible.
- **Popover Arrastrable (Drag & Drop)**: El cuadro de instrucciones utiliza física de arrastre para que el usuario pueda moverlo si bloquea algún dato importante de la interfaz.
- **Resiliencia**: Si un elemento objetivo no está presente en el DOM (ej. mientras carga una tabla), la capa se vuelve transparente a los clics automáticamente para evitar bloqueos del sistema.

### 3. Integración con el Negocio
Los `hooks` de negocio (ej. `useProductos`, `useOrdenes`) emiten eventos tras operaciones exitosas:
```javascript
window.dispatchEvent(new CustomEvent('tutorial-action', { detail: { action: 'product-created' } }));
```
El `TutorialContext` escucha estos eventos para validar que el usuario ha realizado la tarea requerida antes de permitirle avanzar.

---

## Preparación para Producción (Deploy)

El proyecto ha sido configurado para ser desplegado en entornos productivos garantizando estabilidad, seguridad y rendimiento.

### 1. Optimizaciones en Contenedores (Docker)
- **Backend (`Dockerfile.prod`)**: Migrado a una imagen base ligera (`debian-slim`) junto con `uv` para reducir drásticamente el tamaño y tiempo de build. Se han ajustado los permisos y estructurado como contenedor de producción.
- **Frontend (`frontend/Dockerfile.prod`)**: Proceso Multi-Stage. La primera etapa compila la aplicación Vite inyectando la configuración de la API a través del argumento `VITE_API_URL` (para no hardcodear IPs). La segunda etapa sirve los archivos estáticos usando `nginx:alpine` para máxima eficiencia y ruteo SPA.

### 2. Inicialización Automática de Base de Datos
- **`entrypoint.sh`**: Orquesta el arranque del backend.
  1. Utiliza SQLAlchemy (`Base.metadata.create_all`) para crear las tablas automáticamente si no existen (útil para nuevos despliegues).
  2. Ejecuta el script **`seeds.py`** que inyecta información vital inicial (los `Planes` del sistema y el `admin` principal).
  3. Ejecuta `alembic stamp head` para marcar las migraciones como actualizadas sin generar conflictos.
  4. Levanta Uvicorn (FastAPI) de forma estable.

### 3. Configuración Dinámica
- La cadena de conexión a base de datos (`DB_URL`) ahora utiliza `os.environ.get("DATABASE_URL")` como fuente primaria tanto en `src/db/connection.py` como en el entorno de Alembic (`migrations/env.py`). Esto facilita el despliegue en plataformas PaaS o mediante `docker-compose` de producción.

### 4. Optimización de Consultas (SQLAlchemy Eager Loading)
Se ha implementado una optimización crítica en las consultas del router de órdenes (`src/routers/ordenes.py`) para evitar problemas de _Lazy Loading_ (el temido `DetachedInstanceError`).
- Las consultas que cargan órdenes ahora utilizan **cargas ansiosas** anidadas múltiples (`selectinload`) para traer todas las relaciones requeridas en una sola llamada a la BD:
  - `Orden.items` -> `OrdenDetalle.plato` -> `Plato.grupo`
  - `OrdenDetalle.plato` -> `Plato.ingredientes` -> `PlatoIngrediente.producto`
  - `PlatoIngrediente.rendimiento` -> `RendimientoAlimento.producto`
- Esto minimiza el número de queries (previniendo cuellos de botella) y garantiza que los objetos serializados siempre tengan la información jerárquica completa al momento de devolver la respuesta.

---

## Onboarding y Manual de Usuario

El sistema implementa un onboarding **no-invasivo** (no bloquea al usuario) con detección de progreso real y un manual de usuario completo in-app.

### Endpoint de Estado (`GET /onboarding/estado`)

Router `src/routers/onboarding.py`, protegido con `require_rol("manager")` (el onboarding es un flujo del manager):

- Calcula **counts reales** desde la base de datos:
  - `producto`: `COUNT(Producto)` con `esta_activo == True`
  - `plato`: `COUNT(Plato)` con `esta_activo == True`
  - `orden`: `COUNT(Orden)` **sin filtro** (toda orden cuenta, sea pagada o cancelada)
- Devuelve un dict directo (sin schema Pydantic): `{"completo": bool, "pasos": {"producto": bool, "plato": bool, "orden": bool}}`, donde cada paso es `count > 0`.
- **Decisión documentada**: los counts son **globales** (no filtrados por manager), suficiente para el checklist de onboarding de esta instancia; si en el futuro se soporta multi-tenant, habrá que filtrar por `manager_id`.

### TutorialContext no-invasivo

`frontend/src/context/TutorialContext.jsx` **no se auto-arranca** (auto-arranque eliminado). Solo expone `startTutorial()` y `restartTutorial()`; la guía interactiva se inicia explícitamente desde la tarjeta de bienvenida del Dashboard.

### Tarjeta de Bienvenida (Dashboard)

`Dashboard.jsx` consulta `onboardingService.estado()` al montar y renderiza la tarjeta solo si `user.rol === 'manager' && onboarding && !onboarding.completo`:

- Checklist de los 3 pasos con indicadores ✅/⬜ (Productos e inventario, Platos y recetas, Órdenes y ventas).
- Botón **"Iniciar guía"** → `startTutorial()` del TutorialContext.
- Botón **"Leer manual"** → link a `/manual`.

### Página /manual (Manual de usuario)

- `frontend/src/pages/Manual.jsx`, ruta `/manual` registrada en `App.jsx`, link "Manual" en `Navbar.jsx` (`nav-link-manual`).
- 9 secciones, espejadas 1:1 en `docs/MANUAL.md`:
  1. Introducción
  2. Roles y permisos
  3. Productos e Inventario
  4. Rendimientos
  5. Menú y Platos
  6. Órdenes y Ventas
  7. Alertas
  8. Suscripción y Pagos
  9. Preguntas frecuentes

---

## Licencia
Proyecto privado — todos los derechos reservados.
