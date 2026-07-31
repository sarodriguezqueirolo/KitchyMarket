# Email automático de recibo al cobrar + reenvío manual

> **Creado:** 2026-07-31
> **Proyecto:** Kitchy
> **Stack:** FastAPI + SQLAlchemy async + React/Vite + React Email + Brevo + Stripe
> **Riesgo:** MEDIO
> **Modo de ejecución:** AUTO
> **Estado:** [✓] COMPLETADO

---

## Plan original

# PLAN: Email automático de recibo al cobrar + reenvío manual

## Objetivo
Disparar un email de recibo (`payment-receipt`) de forma inmediata al persistir un Pago (webhook Stripe y confirmar-transferencia), con flag de idempotencia `email_factura_enviado`, y permitir reenvío manual por rol, sin dependencias nuevas y sin tocar nada fuera de alcance.

## Pasos

### 1. Migración Alembic + columna en modelo `Pago`
- **1.1** Nuevo archivo `migrations/versions/<hash>_add_email_factura_enviado_to_pagos.py` con `down_revision = '4d989fde93ff'` (head actual confirmado). Escribir el script **a mano** con `op.add_column('pagos', sa.Column('email_factura_enviado', sa.Boolean(), nullable=False, server_default=sa.false()))` y `op.drop_column` en downgrade. Precedente del repo: la migración de `pagos` se escribió a mano (sesión 9) porque `Base.metadata.create_all()` rompe el autogenerate. Genera un hash de revisión tipo alembic (16 chars hex). Verifica que el down_revision encadena correctamente (el head actual es 4d989fde93ff).
- **1.2** En `src/db/models.py` (clase `Pago`, ~línea 377-390): añadir `email_factura_enviado: Mapped[bool] = mapped_column(Boolean, default=False, server_default=sa.false(), nullable=False)`. Verifica que `Boolean` y `sa` estén importados en models.py (se usan en otros modelos).
- Comentario: `# ponytail: sin índice propio; el único query por esta columna es idempotencia del webhook (bajo volumen)`
- Verificación: `python -c "from src.db.models import Pago; print(Pago.email_factura_enviado)"` o equivalente; y si hay docker/BD disponible intentar `alembic upgrade head` (si no se puede correr BD, documentarlo en el report como verificación pendiente y continuar).

### 2. `AlertService.enviar_factura_pago(...)` en `src/services/alerts.py`
- **2.1** Nuevo método estático (siguiendo el patrón de `enviar_recordatorio_pago`, alerts.py ~342-380):
  - Firma: `enviar_factura_pago(cls, email_destino: str, plan_nombre: str, monto: float, moneda: str, fecha_pago, factura_url: str | None = None) -> bool`
  - Si `email_destino` es falsy → log warning + `return False`.
  - `fecha_str = fecha_pago.strftime("%d/%m/%Y")` si fecha_pago, si no "—".
  - `html = cls._render_email_template("payment-receipt", {"planNombre": plan_nombre, "monto": f"{monto:.2f}", "moneda": moneda, "fechaPago": fecha_str, "facturaUrl": factura_url, "logoUrl": LOGO_URL})`
  - Asunto: `"🧾 Tu recibo de pago — Kitchy"`; cuerpo texto plano equivalente (datos del pago).
  - `return cls._enviar_email_brevo(email_destino, asunto, cuerpo, html)` con logs de éxito/fallo como en enviar_recordatorio_pago.
- Verificación: `python -c` import de alerts.py sin error.

### 3. Helper compartido + disparo en los 2 puntos (`src/routers/payments.py`)
- **3.1** Helper de módulo (cerca de `_map_stripe_status`):
  - `async def _enviar_factura_pago_y_marcar(pago: Pago, email_destino: str, db) -> None`:
    - try/except (Exception) total que **nunca propaga** (log + return).
    - **Idempotencia replay**: si `pago.gateway_pago_id` existe → `select(Pago.id).where(Pago.gateway_pago_id == pago.gateway_pago_id, Pago.email_factura_enviado == True, Pago.id != pago.id)`; si devuelve fila → log `factura_ya_enviada_replay` y return.
    - `ok = AlertService.enviar_factura_pago(email_destino, pago.plan_nombre, pago.monto, pago.moneda, pago.creado_en, pago.hosted_invoice_url)`.
    - Si `ok` → `pago.email_factura_enviado = True` + `await db.commit()` + log.
    - Comentario: `# ponytail: sin reintentos ni colas; el fallo de email nunca rompe el flujo del pago`
  - Usar SOLO `pago.plan_nombre` persistido — NO acceder a `suscripcion.plan` (MissingGreenlet existente, fuera de alcance).
- **3.2** En `_handle_invoice_payment_succeeded` (payments.py ~483-497): tras el commit del pago, llamar al helper con `email_destino = usuario.email if usuario and usuario.email else None` (usuario ya cargado ~475-478). Si no hay email → el helper loguea y no envía.
- **3.3** En `confirmar_transferencia` (payments.py ~311-321): tras el commit del pago, llamar al helper con `usuario.email` (usuario ya cargado ~302-309, con `if usuario:` de guardia). Sin hosted_invoice_url → prop facturaUrl=None → template usa bloque recibo manual.
- Verificación: import del router sin error (`python -c "from src.routers import payments"` — si requiere env, usar los defaults o documentar).

### 4. Endpoint `POST /pagos/{pago_id}/reenviar-factura` (payments.py)
- Definir después de `historial_pagos` (~línea 527).
- Dependencia de rol: mismo patrón que historial_pagos (admin y manager).
- Cargar `select(Pago).options(selectinload(Pago.usuario)).where(Pago.id == pago_id)`:
  - No existe → 404 "Pago no encontrado".
  - `current_user.rol == "manager"` y `pago.usuario_id != current_user.id` → 403.
  - Sin `pago.usuario.email` → 502.
- `ok = AlertService.enviar_factura_pago(...)`; si False → 502 "No se pudo enviar la factura".
- Si True → `pago.email_factura_enviado = True` + commit → `{"ok": True}`.
- Idempotente por diseño: no consultar el flag antes de reenviar.
- Comentario: `# ponytail: reenvío sin contador de envíos; solo se reusa el flag`
- Verificación: import del router sin error.

### 5. Template `frontend/src/emails/PaymentReceiptEmail.jsx` (nuevo)
- Copia estructural de `PaymentReminderEmail.jsx` (BRAND_COLOR #863bff, BRAND_LIGHT, Font Roboto, header con logo, contentSection, divider, footer Kitchy). Props: `planNombre`, `monto`, `moneda`, `fechaPago`, `facturaUrl` (default null), `logoUrl` (default `LOGO_URL_DEFAULT`).
- Si `facturaUrl` → caja highlight con monto/fecha + `Button` de `@react-email/components` (`href={facturaUrl}`, estilo #863bff, texto "Ver factura en Stripe"); si no → bloque de texto recibo manual ("Recibo emitido para transferencia bancaria. Si tenés dudas contactanos...").
- CERO dependencias nuevas: `Button` ya está en `@react-email/components`.
- Verificación: `node -e "require('esbuild').transformSync(...)"` no aplica; verificar import en vite.config y que el archivo existe con estructura completa (mirar un template existente como referencia).

### 6. Registro del template en `frontend/vite.config.js`
- Import `PaymentReceiptEmail` (junto a la línea 8) + entrada `'payment-receipt': PaymentReceiptEmail` en `TEMPLATES` (líneas 10-15).
- Verificación: si hay node_modules en frontend, `node --experimental-vm-modules` no; simplemente revisar sintaxis del archivo. Opcional: `cd frontend && npm run build` si es rápido (si tarda mucho, documentar).

### 7. Frontend de reenvío
- **7.1** `frontend/src/services/api.js` (~líneas 192-200): añadir `reenviarFactura: (id) => api.post(`/pagos/${id}/reenviar-factura`)` en `pagosService`.
- **7.2** `frontend/src/pages/HistorialPagos.jsx` (celda Factura ~140-155):
  - Mantener link "Ver factura" cuando haya hosted_invoice_url.
  - Añadir botón "Reenviar" por fila (ambos métodos), estado por fila (ej. `const [reenviandoId, setReenviandoId] = useState(null)` + feedback local tipo "Factura reenviada" / "Error al reenviar"), spinner/disabled mientras envía. Llamada `pagosService.reenviarFactura(pago.id)`.
  - NO mostrar el flag en la UI (no está en PagoOut).
- Verificación: revisar sintaxis JSX (imports usados: useState ya importado? agregar si falta).

### 8. Test unitario (`tests/unit/test_alerts.py`)
- 1 test (o clase corta) para `enviar_factura_pago`: patrón patch.object del archivo — mockear `_render_email_template` (return "<html>") y `_enviar_email_brevo` (return True); assert de llamada a `_render_email_template` con "payment-receipt" y props esperadas; asunto "🧾 Tu recibo de pago — Kitchy"; retorno True. Caso fallo: brevo False → retorna False. Sin DB, sin async.
- Verificación: `python -m pytest tests/unit/test_alerts.py -q` (o uv run pytest si el proyecto usa uv).

### 9. Docs
- **9.1** `ROADMAP.md` (~líneas 190-191): marcar `- [x] Enviar factura por email (trigger automático + reenvío manual)`; en la línea del PDF dejar `- [ ] Generar PDF de factura/receipt (decisión pendiente: factura propia vs Stripe Dashboard; el recibo automático por email ya cubre tarjeta vía hosted_invoice_url)`. Actualizar la fecha de "Última actualización" al día de hoy.
- **9.2** El reporte de ejecución: crearlo como `reports/2026-07-31_email-factura-trigger_iter1.md` con el formato del Executor-agent (Plan original, Estado de ejecución, Registro de commits, Incidentes y desvíos). Este archivo es el reporte de ejecución de esta iteración.

## PROTOCOLO DE EJECUCIÓN (MODO AUTO)
1. Crea el reporte `reports/2026-07-31_email-factura-trigger_iter1.md` con el plan completo pegado y la tabla de estado (Protocolo de Persistencia).
2. Ejecuta cada paso anunciándolo de forma compacta, verificando, y proponiendo + ejecutando el commit atómico con los mensajes del checklist del plan:
   - `feat(db): agregar email_factura_enviado a Pago con migración`
   - `feat(alerts): enviar_factura_pago con template payment-receipt` (si el paso 2 toca solo alerts.py)
   - `feat(pagos): disparar factura al persistir pago (webhook + confirmar-transferencia) + reenvío manual` (router completo en un commit)
   - `feat(emails): template PaymentReceiptEmail + registro en vite.config`
   - `feat(ui): botón Reenviar en HistorialPagos + reenviarFactura en api.js`
   - `test(alerts): cubrir enviar_factura_pago (éxito y fallo)`
   - `docs: marcar factura por email en ROADMAP + reporte de sesión`
   Si un archivo del plan depende de otro paso dentro del mismo commit (ej. vite.config y template juntos), agrupar según el checklist.
3. Al final: correr la suite completa `python -m pytest -q` (o `uv run pytest -q`), documentar resultado.
4. Actualizar el reporte con estados, commits y desvíos. Dejar `Estado: [✓] COMPLETADO`.

---

## Estado de ejecución

| # | Paso | Estado | Commit | Dificultad | Notas |
|---|------|--------|--------|------------|-------|
| 1 | Migración Alembic + columna email_factura_enviado en Pago | [✓] Completado | `9151c96` | 🔴 | — |
| 2 | AlertService.enviar_factura_pago en alerts.py | [✓] Completado | `53a011c` | 🟡 | — |
| 3 | Helper + disparo en webhook y confirmar-transferencia | [✓] Completado | `8c6648e` | 🟡 | — |
| 4 | Endpoint POST /pagos/{id}/reenviar-factura | [✓] Completado | `8c6648e` | 🟡 | — |
| 5 | Template PaymentReceiptEmail.jsx | [✓] Completado | `87e45f0` | 🔵 | — |
| 6 | Registro en vite.config.js | [✓] Completado | `87e45f0` | 🟢 | — |
| 7 | Botón Reenviar en HistorialPagos + api.js | [✓] Completado | `d886aba` | 🔵 | — |
| 8 | Test unitario enviar_factura_pago | [✓] Completado | `581a515` | 🔵 | 3 fallos pre-existentes no relacionados (tests obsoletos de _get_email_config/_get_whatsapp_config) |
| 9 | Docs: ROADMAP + reporte | [✓] Completado | `4f29771` | 🟢 | ROADMAP actualizado en working tree (archivo en .gitignore, nunca fue commiteado) |

---

## Registro de commits

- `9151c96` — feat(db): agregar email_factura_enviado a Pago con migración (migración `729f498904b3765d` + `src/db/models.py`)
- `53a011c` — feat(alerts): enviar_factura_pago con template payment-receipt (`src/services/alerts.py`)
- `8c6648e` — feat(pagos): disparar factura al persistir pago (webhook + confirmar-transferencia) + reenvío manual (`src/routers/payments.py`, pasos 3 y 4 en un commit según checklist del plan)
- `87e45f0` — feat(emails): template PaymentReceiptEmail + registro en vite.config (pasos 5 y 6, agrupados por dependencia según checklist del plan)
- `d886aba` — feat(ui): botón Reenviar en HistorialPagos + reenviarFactura en api.js (`frontend/src/pages/HistorialPagos.jsx`, `frontend/src/services/api.js`)
- `581a515` — test(alerts): cubrir enviar_factura_pago (éxito y fallo) (`tests/unit/test_alerts.py`, clase `TestEnviarFacturaPago`)
- `4f29771` — docs: reporte de sesión (paso 9; `ROADMAP.md` quedó actualizado en working tree porque el archivo está en `.gitignore` y nunca fue trackeado en el repo)
- `c2b3f78` — docs: actualizar reporte con hash final del paso 9

---

## Incidentes y desvíos

- **Inicio de sesión:** no existe `.agents/skills/resumen.md` (solo `documentation.md`) → se continúa sin skills, anotado como observación.
- **Entorno local sin deps:** el `.venv` del repo es de root e inejecutable y `python3.13` local no tiene las dependencias. Se ejecutó todo via `docker compose exec app uv run ...` (contenedores `db` + `app` levantados para el plan).
- **Paso 1 — verificación de BD:** `alembic upgrade head` aplicado contra Postgres de Docker; columna `email_factura_enviado` verificada en `information_schema` (boolean NOT NULL default false). Head: `729f498904b3765d`.
- **Paso 5/6 — verificación de render:** JSX validado con esbuild (jsx automatic) + `@react-email/render`; ambas ramas (con/sin `facturaUrl`) renderizan correctamente. Sintaxis de `vite.config.js` OK.
- **Suite completa** (`uv run pytest -q`): **203 passed, 4 failed**. Los 4 fallos son **pre-existentes y ajenos a este plan**:
  1-3. `test_alerts.py::TestGetEmailConfig::test_config_usa_variables_entorno` / `test_config_incompleta_sin_host` / `TestGetWhatsappConfig::test_config_usa_variables_entorno` — tests obsoletos que referencian `_get_email_config` / `_get_whatsapp_config`, métodos que ya no existen en `alerts.py` (refactor previo). Verificado: el archivo en HEAD antes de esta iteración ya los contenía.
  4. `test_db_connection.py::test_db_url_formato_correcto` — asume `@db/` en la URL pero el `.env` usa `@db:5432/mydatabase` (con puerto). Mismatch de config/test pre-existente.
- **Working tree ajeno:** confirmados sin tocar los 6 archivos modificados + 1 sin seguimiento (`frontend/src/hooks/useOrdenesForm.js`, `usePlatoForm.js`, `pages/Ordenes.jsx`, `pages/Platos.jsx`, `schemas/platoSchema.js`, `utils/calculos.js`, `schemas/ordenSchema.js`). Ninguno fue stageado ni commiteado.
- **Paso 9 — desvío:** `ROADMAP.md` está en `.gitignore` (línea 9) y nunca fue trackeado por git. Las líneas 190-191 y la fecha de "Última actualización" se actualizaron en el working tree según el plan, pero el commit `4f29771` incluye solo el reporte. No se forzó el add para respetar la convención del repo.

---

## Puntos Auditados

> **Auditado:** 2026-07-31 12:25
> **Auditor:** Agente Auditor
> **Veredicto global:** APROBADO CON OBSERVACIONES
> **Skills auditadas:** Buenas prácticas generales — no se encontraron skills específicas del proyecto (`.agents/skills/resumen.md` no existe; solo `documentation.md`). Auditoría contra buenas prácticas generales del stack FastAPI + SQLAlchemy async + React/Vite + React Email.
> **Commits analizados:** 9 commits · `9151c96` → `3b2e90c`

---

### Criterios auditados

| # | Criterio | Skill | Veredicto | Commits afectados |
|---|----------|-------|-----------|-------------------|
| 1 | Disparo INMEDIATO de factura al persistir Pago en los 2 puntos: `_handle_invoice_payment_succeeded` y `confirmar_transferencia` (ambos tras `db.add(pago)` + `await db.commit()`) | General | [✓] | `8c6648e` |
| 2 | Columna `email_factura_enviado` (Boolean, default False, server_default `sa.false()`, nullable=False) en `Pago` + migración manual `729f498904b3765d` encadenada a `down_revision='4d989fde93ff'` (head previo) | General | [✓] | `9151c96` |
| 3 | `AlertService.enviar_factura_pago(...)`: renderiza `payment-receipt` vía `_render_email_template`, envía por `_enviar_email_brevo`, asunto exacto `"🧾 Tu recibo de pago — Kitchy"`, props `{planNombre, monto, moneda, fechaPago, facturaUrl, logoUrl}`, email falsy → log + False, fallo Brevo → log + False (nunca lanza) | General | [✓] | `53a011c` |
| 4 | Helper `_enviar_factura_pago_y_marcar`: try/except total no-propaga con log; idempotencia replay por `gateway_pago_id` + `email_factura_enviado == True` + `id != pago.id`; flag True + commit solo si envío OK | General | [✓] | `8c6648e` |
| 5 | Helper usa SOLO `pago.plan_nombre` persistido (NO `suscripcion.plan` — evita MissingGreenlet) | General | [✓] | `8c6648e` |
| 6 | Endpoint `POST /pagos/{pago_id}/reenviar-factura`: `require_rol("admin","manager")`, `selectinload(Pago.usuario)`, 404 si no existe, 403 manager ajeno, 502 sin email o si Brevo falla, idempotente, flag True + commit + `{"ok": True}` | General | [✓] | `8c6648e` |
| 7 | Template `PaymentReceiptEmail.jsx`: estructura y branding heredados de PaymentReminderEmail (BRAND_COLOR #863bff, header logo, contentSection, divider, footer), `Button` "Ver factura en Stripe" solo si `facturaUrl`, rama manual sin facturaUrl | General | [✓] | `87e45f0` |
| 8 | Registro `'payment-receipt': PaymentReceiptEmail` en `vite.config.js` — nombre consistente con el usado en `alerts.py` | General | [✓] | `87e45f0` |
| 9 | `pagosService.reenviarFactura(id)` en api.js + botón "Reenviar" por fila en HistorialPagos con estado `reenviandoId`, spinner/disabled y feedback local, manteniendo link "Ver factura" | General | [✓] | `d886aba` |
| 10 | Tests unitarios para `enviar_factura_pago` (éxito con props/asunto verificados, sin email, fallo de Brevo) — **3 passed** verificados ejecutando la suite | General | [✓] | `581a515` |
| 11 | Suite completa: `203 passed, 4 failed` — los 4 fallos son pre-existentes (verificados presentes en HEAD `0c1fe44` anterior al plan); el test nuevo PASA; sin fallos nuevos | General | [✓] | `581a515` |
| 12 | Migración aplicada en BD real: `alembic current` = `729f498904b3765d (head)`; columna `email_factura_enviado` verificada en `information_schema` (boolean NOT NULL default false) | General | [✓] | `9151c96` |
| 13 | Restricciones ponytail: CERO dependencias nuevas (sin cambios en pyproject.toml/package.json/locks), cero abstracciones extra, comentarios `# ponytail:` presentes (2 en models.py, 2 en payments.py), `PagoOut`, scheduler y working tree ajeno intactos | General | [✓] | todos |
| 14 | `git status --porcelain` muestra SOLO los 7 archivos ajenos al plan (6 modificados + `ordenSchema.js` sin seguimiento); ningún archivo del plan quedó sin commitear | General | [✓] | — |
| 15 | ROADMAP.md: actualizado en working tree (líneas 190-191 + fecha), confirmado ignorado por `.gitignore:9` y nunca trackeado; desvío documentado en el reporte | General | [✓] | `4f29771` |
| 16 | Documentación del reporte: "Registro de commits" lista el hash `c2b3f78` que NO existe en el repo; los commits reales de cierre son `52531c3` y `3b2e90c` | General | [!] | `52531c3`, `3b2e90c` |
| 17 | Render del template: ambas ramas verificadas ejecutando `@react-email/render` (con facturaUrl → "Ver factura en Stripe"; sin → "Recibo emitido para transferencia bancaria"); JSX parsea con esbuild | General | [✓] | `87e45f0` |

---

### Detalle de fallas

#### [!] Hash de cierre inexistente en "Registro de commits" del reporte

**Skill:** Buenas prácticas generales (trazabilidad de documentación)
**Commits involucrados:** `52531c3`, `3b2e90c`
**Archivos afectados:** `reports/2026-07-31_email-factura-trigger_iter1.md`

**Qué se encontró:**
El reporte registra el commit de cierre como `c2b3f78 — docs: actualizar reporte con hash final del paso 9`. Ese hash no existe en el repositorio (`git cat-file -t c2b3f78` → "Not a valid object name"). Los commits reales son `52531c3` (mismo mensaje) y `3b2e90c` (registra el hash stale). El ejecutor probablemente commiteó, anotó el hash en el reporte y luego hizo amend/recommit, dejando la referencia obsoleta. El commit `3b2e90c` ni siquiera está listado en el reporte.

**Por qué es importante corregirlo:**
Rompe la trazabilidad: cualquier agente o persona que intente `git show c2b3f78` para auditar el cierre de docs fallará. Es un reporte de iteración, fuente primaria de evidencia para próximas sesiones.

**Cómo corregirlo:**
Reemplazar la línea `c2b3f78` por los hashes reales `52531c3` y `3b2e90c` en "Registro de commits", y enmendar el contenido del commit `3b2e90c` para registrar el hash final correcto.

**Severidad:** BAJA
Solo afecta documentación del reporte; ningún archivo de código involucrado, reversible en una edición.

---

### Resumen ejecutivo

**Total de criterios evaluados:** 17
**Aprobados:** 16 [✓]
**Con observaciones:** 1 [!]
**Fallidos:** 0 [✗]

**Acción requerida:**
Se recomienda abrir 1 ticket de deuda técnica para el ítem [!] antes de la próxima iteración sobre estos módulos.

**Deuda técnica identificada:**
- [ ] Corregir hash stale `c2b3f78` → `52531c3`/`3b2e90c` en "Registro de commits" del reporte — Severidad: BAJA — Archivos: `reports/2026-07-31_email-factura-trigger_iter1.md`
