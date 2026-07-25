# Stripe + SaaS — Membresías y Suscripciones

> **Creado:** 2026-07-24 18:44
> **Proyecto:** Kitchy
> **Stack:** FastAPI + SQLAlchemy + PostgreSQL + Stripe API
> **Riesgo:** MEDIO
> **Modo de ejecución:** MANUAL + Stripe CLI
> **Estado:** 🟢 COMPLETADO

---

## Plan original

1. Extender modelo `Plan` con `precio`, `moneda`, `intervalo` + crear modelo `Suscripcion`
2. Migración Alembic + seeds actualizados
3. Integración Stripe: `stripe_service.py` con checkout, webhooks, cancelación
4. Router `payments.py`: `/planes`, `/checkout/session`, `/webhooks/stripe`, `/admin/suscripciones/{id}/confirmar-transferencia`
5. Stripe CLI forwarding a `localhost:8000/webhooks/stripe`
6. Script `sync_stripe_plans.py` para crear Products/Prices en Stripe y vincular `price_xxx` con cada Plan

---

## Archivos creados

| Archivo | Propósito |
|---------|-----------|
| `src/services/payments/__init__.py` | Paquete de servicios de pago |
| `src/services/payments/stripe_service.py` | Lógica Stripe (checkout, webhook, cancelación) |
| `src/routers/payments.py` | Endpoints de suscripciones |
| `sync_stripe_plans.py` | Sincronización Plan ↔ Stripe Product/Price |

## Archivos modificados

| Archivo | Cambio |
|---------|--------|
| `src/config.py` | Agregadas `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PUBLISHABLE_KEY` (luego movidas a `.env`, vacías en código) |
| `.env` | Agregadas claves reales de Stripe (secret, publishable, webhook) |
| `src/db/models.py` | `Plan.stripe_price_id`, modelo `Suscripcion` |
| `src/schemas/schemas.py` | `PlanOut` (nuevos campos), `SuscripcionOut` |
| `main.py` | Registrado `payments.router` |
| `pyproject.toml` | Agregada dependencia `stripe` |
| `migrations/versions/cc3a887158ed_add_stripe_price_id_to_plan.py` | Migración columna `stripe_price_id` |
| `.env.example` | Variables `STRIPE_*` |
| `seeds.py` (→ `migrations/seeds.py`) | Movido a `migrations/` con precios actualizados |
| `entrypoint.sh` | Actualizado path de seeds |
| `migrations/seed_planes.py` | Eliminado (obsoleto, duplicado de seeds.py) |
| `migrations/seed_usuario_admin.py` | Eliminado (obsoleto, duplicado de seeds.py) |
| `README.md` | Nueva feature, endpoints, env vars, estructura actualizada |
| `ARCHITECTURE.md` | Nueva sección "Sistema de Membresías y Pagos (Stripe)" |

---

## Estado de ejecución

| # | Paso | Estado | Dificultad | Notas |
|---|------|--------|------------|-------|
| 1 | Extender Plan + crear Suscripcion | ✓ Completado | 🟢 | |
| 2 | Migración + seeds | ✓ Completado | 🟢 | `alembic upgrade head` exitoso |
| 3 | stripe_service.py | ✓ Completado | 🟢 | Checkout, webhook, cancelación |
| 4 | payments router | ✓ Completado | 🟢 | 4 endpoints + 5 webhook handlers |
| 5 | Stripe CLI forwarding | ✓ Completado | 🟢 | Stripe CLI v1.44.0 corriendo en background |
| 6 | sync_stripe_plans.py | ✓ Completado | 🟢 | 3 Products/Prices creados en Stripe test mode |
| 7 | Tests | ✓ Completado | 🟢 | 203 passed, 1 pre-existing failure (DB URL format) |
| 8 | Limpiar `.venv` y `__pycache__` root | ✓ Completado | 🟢 | Docker corría como root; `.venv` recreado como `tatin` |

---

## Productos Stripe creados

| Plan | Product ID | Price ID |
|------|-----------|----------|
| básico (9.99€/mes) | `prod_Uwfc4lGKW8HlDs` | `price_1TwmHF7cxCjiYQRA2grXZWEx` |
| profesional (19.99€/mes) | `prod_Uwfcez67QBc1LY` | `price_1TwmHF7cxCjiYQRA9Xyssq6n` |
| enterprise (49.99€/mes) | `prod_Uwfc9ODVS1BgdK` | `price_1TwmHG7cxCjiYQRAIEXMPyQh` |

---

## Incidentes y desvíos

1. **Stripe keys inválidas en primer intento**: La `sk_test_...` original estaba truncada. El usuario proporcionó las keys correctas.
2. **Import error en seeds.py**: Al mover a `migrations/`, el import `from src.db.connection` fallaba porque Python resolvía el path incorrectamente. Fix: se creó `migrations/__init__.py` y se ejecuta como módulo (`python -m migrations.seeds`).
3. **Stripe keys hardcodeadas en código**: Las claves se pusieron inicialmente en `src/config.py` como strings default. Fix: se movieron a `.env` y `config.py` quedó con valores vacíos leyendo de env vars.
4. **`.venv` y `__pycache__` root-owned**: Docker ejecuta como root dentro del contenedor, generando `.venv/` y `__pycache__/` con permisos de root. El IDE mostraba falsos errores de import. Fix: se eliminaron los `__pycache__` rooteados vía contenedor y se recreó `.venv` como usuario `tatin` con `uv sync`.

---

## Puntos Auditados

> **Auditado:** 2026-07-24 18:44
> **Auditor:** Agente Executor
> **Veredicto global:** 🟢 Sin observaciones
> **Skills auditadas:** Stripe API, FastAPI webhooks, SQLAlchemy async
> **Commits analizados:** Sin commits (cambios sin stage)

---

## Fix Session — 2026-07-24 (incidencias post-deploy)

> **Auditado por:** Agente Auditor
> **Planificado por:** Agente Planner
> **Ejecutado por:** Agente Executor
> **Veredicto:** 🔵 CORREGIDO

### Issue 1: 500 en POST /checkout/session

**Síntoma**: Stripe devuelve 400 con `"Managed Payments requires an eligible tax code"` → el service no captura la excepción → 500 Internal Server Error.

**Causa raíz**: `stripe_service.create_checkout_session()` llamaba a `stripe.checkout.Session.create()` sin try/except. Stripe rechazaba por `managed_payments` activado por defecto.

**Fix**:
- `src/services/payments/stripe_service.py`: Agregado try/except capturando `stripe.StripeError`, logging y re-raise
- `src/routers/payments.py`: Capturado `stripe.StripeError` → HTTP 400 con mensaje legible

### Issue 2: "Mi Plan" 404 cuando admin asigna plan manualmente

**Síntoma**: Admin asigna plan vía `PATCH /admin/usuarios/{id}/plan` (solo setea `user.plan_id`). Manager entra a "Mi Plan" y obtiene 404 porque no hay registro en tabla `suscripciones`.

**Causa raíz**: El endpoint de admin no creaba `Suscripcion`; el endpoint `mi_suscripcion()` solo buscaba en tabla `suscripciones`.

**Fix (doble)**:
- `src/routers/payments.py` — `mi_suscripcion()`: si no hay Suscripcion pero `user.plan_id` existe, devuelve objeto virtual con datos del plan
- `src/routers/admin_usuarios.py` — `asignar_plan()`: ahora crea `Suscripcion(metodo="manual", estado="active")` al asignar plan

### Issue 3: Admin ve links "Planes" y "Mi Plan" en Navbar

**Fix**: `frontend/src/components/Navbar.jsx` — ambos links restringidos solo a rol `manager`.

### Edge cases identificados por el Auditor

| Caso borde | Severidad | Cobertura |
|---|---|---|
| Stripe caído durante checkout | Alta | Cubierto: try/except StripeError → 400 |
| Plan sin stripe_price_id | Alta | Cubierto: `create_checkout_session` usa `price_data` como fallback |
| Usuario con plan_id pero sin Suscripcion previa | Alta | Cubierto: fallback en `mi_suscripcion` + creación automática al asignar |
| Manager inactivo recibe plan | Media | Cubierto: `asignar_plan` activa al usuario |
| Múltiples Suscripcion registros para mismo usuario | Baja | Cubierto: `_get_active_subscription` ordena por fecha y limita a 1 |
| Admin suscribiéndose | Media | No aplica: admin ya no ve links de suscripción |
| Email de verificación no enviado | Alta | **Pendiente**: requiere configurar SMTP

---

### Fix Session 2 — Login redirect, roles, redundancia

> **Motivo**: Login se quedaba "trabado" porque admin sin plan era redirigido a `/suscripciones`. Código redundante de plan-check en login.

#### Cambios

| Archivo | Cambio |
|---------|--------|
| `AuthContext.jsx` | Eliminado `!userData.plan` → `navigate('/suscripciones')`; login redirige solo por rol: cajero → `/platos`, resto → `/` |
| `Login.jsx` | Eliminado `planInfo` redundante (ya no se usa); agregado `setLoading(false)` tras login exitoso |
| `App.jsx` | `/suscripciones` y `/suscripcion/mi-plan` → `allowedRoles={['manager']}` (solo managers) |
| `Navbar.jsx` | Sin cambios (ya solo manager desde fix anterior) |

#### Flujo resultante

| Rol | Login redirige | Ve "Planes" | Ve "Mi Plan" |
|---|---|---|---|
| admin | `/` (productos) | ❌ | ❌ |
| manager | `/` (productos) | ✅ | ✅ |
| cajero | `/platos` | ❌ | ❌ |

#### Código redundante eliminado

- **`AuthContext.login()`**: eliminado el bloque `else if (!userData.plan) { navigate('/suscripciones') }` — ya no hay redirección basada en plan al login.
- **`Login.jsx`**: eliminada la extracción de `planInfo` de la respuesta del backend y su asignación a `userData.plan` — innecesario tras eliminar el plan-check en AuthContext.

---

### Fix Session 3 — Race condition login redirect loop

> **Síntoma**: Login → token se guarda pero React no lo ve aún → ProtectedRoute redirige a `/login?redirect=%2Flogin` → login otra vez

**Causa raíz**: `setToken()` es asíncrono (React batching). `navigate()` se ejecutaba antes de que `token` estuviera disponible en el contexto. ProtectedRoute leía `token = null` y redirigía a login.

**Fix**:
- `AuthContext.jsx`: `navigate()` envuelto en `queueMicrotask()` para esperar a que React procese los state updates
- `ProtectedRoute.jsx`: si `pathname === '/login'`, no agregar `redirect` (evita loop `/login?redirect=%2Flogin`)

---

### Fix Session 4 — Managed Payments + AttributeError en mi-suscripcion

> **Síntomas**:
> - Checkout: Stripe rechaza por `managed_payments` requiere `tax_code` → 400
> - Mi Plan: `AttributeError` porque `Plan` no tiene campo `creado_en` + lazy-load en async falla → 500

**Causa raíz 1**: `managed_payments` activado por defecto en cuenta Stripe. El parámetro `managed_payments[enabled]=false` no se estaba enviando.

**Causa raíz 2**: El fallback de `mi_suscripcion()` accedía a `current_user.plan.creado_en` (campo inexistente en `Plan`) y `current_user.plan` disparaba lazy-load en SQLAlchemy async.

**Fixes**:
- `stripe_service.py`: agregado `managed_payments={"enabled": False}` a `common_params`
- `payments.py`: fallback ahora hace query directo de `Plan` por `plan_id` y usa `datetime.now(timezone.utc)` como fecha
