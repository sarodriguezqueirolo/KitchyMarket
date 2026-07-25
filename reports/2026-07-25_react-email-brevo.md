# React Email + Brevo — Emails transaccionales con HTML

> **Creado:** 2026-07-25
> **Proyecto:** Kitchy
> **Stack:** React Email + Vite middleware + Brevo API + FastAPI
> **Riesgo:** BAJO
> **Estado:** 🟢 COMPLETADO

---

## Objetivo

Reemplazar los emails en texto plano por emails HTML profesionales usando React Email, renderizados desde el frontend vía middleware de Vite, y enviados a través de Brevo API con `htmlContent`.

---

## Arquitectura implementada

```
alerts.py (backend)                     Vite dev server (frontend)
       │                                       │
       │  POST /render-email/<template>         │
       │─────────────────────────────────────>  │
       │                                       │  render(<Template />)
       │                                       │  ──────────────→ HTML string
       │  <── 200 OK (text/html) ──────────────│
       │                                       │
       │  Enviar por Brevo API                  │
       │  payload { htmlContent, ... }          │
       │────────────────────────────────────>   │
       │  (proveedor externo)                   │
```

---

## Archivos creados

| Archivo | Propósito |
|---------|-----------|
| `frontend/src/emails/VerificationEmail.jsx` | Template de verificación de cuenta |
| `frontend/src/emails/ResetPasswordEmail.jsx` | Template de recuperación de contraseña |
| `frontend/src/emails/StockAlertEmail.jsx` | Template de alertas de stock y rendimientos |

## Archivos modificados

| Archivo | Cambio |
|---------|--------|
| `frontend/vite.config.js` | Agregado plugin `email-render` con middleware `/render-email/:template` + `allowedHosts: ['frontend']` |
| `frontend/package.json` | Agregadas dependencias `@react-email/components`, `@react-email/render` |
| `frontend/package-lock.json` | Actualizado con nuevas dependencias (generado por `npm install`) |
| `src/services/alerts.py` | Nueva `_render_email_template()`, `_enviar_email_brevo()` acepta `html` param, envía como `htmlContent`. 5 métodos de envío migrados a React Email con fallback a texto plano. |

---

## Estado de ejecución

| # | Paso | Estado | Notas |
|---|------|--------|-------|
| 1 | Instalar `@react-email/components` y `@react-email/render` en frontend | ✓ Completado | |
| 2 | Crear templates (Verification, ResetPassword, StockAlert) | ✓ Completado | 3 templates con props tipadas |
| 3 | Vite middleware `email-render` con POST `/render-email/:template` | ✓ Completado | Usa `for await...of` para body + `await render()` |
| 4 | Verificar acceso entre contenedores | ✓ Completado | `allowedHosts: ['frontend']` + `RENDER_EMAIL_URL=http://frontend:5173/render-email` |
| 5 | Endpoint verification: Status 200, HTML válido | ✓ Completado | |
| 6 | Endpoint reset-password: Status 200, HTML válido | ✓ Completado | |
| 7 | Endpoint stock-alert: Status 200, HTML válido | ✓ Completado | Props: `{ products, tipo }` |
| 8 | `alerts.py`: `_render_email_template()` hace POST al render service | ✓ Completado | Timeout 10s, fallback a texto plano |
| 9 | `alerts.py`: `_enviar_email_brevo()` envía `htmlContent` | ✓ Completado | Fallback a `textContent` si no hay HTML |
| 10 | Verificar que `alerts.py` usa react-email en todos los envíos | ✓ Completado | 5 llamadas: verificación, reset, stock individual, stock batch, rendimientos batch |
| 11 | Fix Sonar: `except Exception` → `except requests.RequestException` | ✓ Completado | 5 ocurrencias |
| 12 | Fix Sonar: type hints de retorno en todas las funciones | ✓ Completado | 18 funciones con `-> dict` / `-> None` |

---

## Incidentes y desvíos

1. **@react-email/render no encontrado en contenedor**: El volumen anónimo `/app/node_modules` preservaba node_modules viejo. Fix: `docker compose rm -fsv frontend` para eliminar el volumen antes de rebuild.
2. **403 Forbidden al llamar desde backend**: Vite 7 bloquea hosts no configurados. Fix: `server.allowedHosts: ['frontend']` en `vite.config.js`.
3. **"Received an instance of Promise"**: `@react-email/render` 2.x devuelve Promise. Fix: `await render(...)`.
4. **400 Bad Request — body parsing**: Node.js streams requieren manejo correcto. Fix: `for await...of` con `toString('utf-8')`.

---

## Puntos de validación

- [x] `POST /render-email/verification` → 200 + HTML with "Bienvenido"
- [x] `POST /render-email/reset-password` → 200 + HTML with "Recupera tu contraseña"
- [x] `POST /render-email/stock-alert` → 200 + HTML with "Stock bajo en"
- [x] Frontend build exitoso (`npm run build`)
- [x] Backend syntax check (AST parse)
- [x] Contenedores app + frontend reconstruidos y corriendo
- [x] Conexión app → frontend via Docker DNS (`frontend:5173`)

---

## Pendiente

- Agregar `BREVO_API_KEY` al `.env` para envío real de emails (actualmente loguea `brevo_config_incomplete`)
