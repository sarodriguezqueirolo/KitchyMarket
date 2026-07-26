# Reporte: Sesión 9 — Facturación, ciclo transferencia y panel admin

> **Fecha:** 2026-07-26
> **Objetivo:** Implementar módulo de facturación completo (modelo Pago, historial, frontend) más ciclo de vida de suscripciones por transferencia (expiración 30 días, recordatorios, reactivación) y panel admin de suscripciones.
> **Commits:** 9 · +~1200 líneas

---

## Resumen

Se implementó el modelo `Pago` con migración corregida manualmente (porque `Base.metadata.create_all()` impedía que Alembic autogenerara el `CREATE TABLE`). Se agregó persistencia de pagos vía webhook Stripe y al confirmar transferencias. Se crearon las páginas frontend `HistorialPagos.jsx` y `AdminSuscripciones.jsx`. Se implementó el ciclo completo de expiración a 30 días para transferencias bancarias con recordatorio por email. Se rediseñó el Navbar con menú hamburguesa responsive.

## Cambios realizados

### Nuevos archivos

| Archivo | Propósito |
|---------|-----------|
| `frontend/src/pages/HistorialPagos.jsx` | Página de historial de pagos con tabla y botón Refrescar |
| `frontend/src/pages/AdminSuscripciones.jsx` | Página admin con todas las suscripciones, estado, fechas |
| `frontend/src/emails/PaymentReminderEmail.jsx` | Template React Email para recordatorio de pago |
| `reports/2026-07-26_facturacion_iter1.md` | Reporte de auditoría de iteración 1 |
| `reports/FINAL_2026-07-26_facturacion.md` | Reporte final de facturación |

### Archivos modificados

| Archivo | Cambio |
|---------|--------|
| `src/db/models.py` | Modelo `Pago` agregado con FK a usuarios y suscripciones |
| `src/schemas/schemas.py` | Schema `PagoOut`, `SuscripcionAdminOut` (con email) |
| `src/routers/payments.py` | Endpoint `GET /pagos/historial` + persistencia en webhook/confirmar + `GET /admin/suscripciones` + `confirmar-transferencia` acepta `past_due` + setea `proximo_pago` |
| `src/services/scheduler.py` | Nueva función `verificar_suscripciones_transferencia()` con job registrado en el scheduler existente |
| `src/services/alerts.py` | Método `enviar_recordatorio_pago()` para email con template React Email |
| `src/routers/admin_usuarios.py` | Fix: asignar plan no duplica suscripciones (reusa activa). Fix: eliminar usuario usa sql_delete directo (evita IntegrityError del ORM) |
| `frontend/src/components/Navbar.jsx` | Navbar responsive con menú hamburguesa (mobile < lg), mejor espaciado desktop |
| `frontend/src/App.jsx` | Rutas `/pagos/historial` y `/admin/suscripciones` agregadas |
| `frontend/src/services/api.js` | Servicios `pagosService.historial()` y `pagosService.listarSuscripciones()` |
| `frontend/vite.config.js` | Template `payment-reminder` registrado en el middleware de render |
| `ROADMAP.md` | Sesión 9 completada actualizada con todos los ítems |
| `ARCHITECTURE.md` | Sección Membresías actualizada con modelo Pago, flujo transferencia, endpoints, scheduler |
| `migrations/versions/4d989fde93ff_add_pagos_table.py` | Corregido: ahora crea tabla `pagos` con `op.create_table()` |

## Decisiones técnicas

1. **Migración corregida manualmente en vez de confiar en autogenerate** — `Base.metadata.create_all()` ejecuta al iniciar la app y crea la tabla antes que Alembic, resultando en migración vacía. Se reescribió el script con `op.create_table` explícito.

2. **Un solo scheduler para stock y suscripciones** — Se reutilizó `AsyncIOScheduler` existente en `scheduler.py` con un segundo job de 24h. No hay procesos paralelos.

3. **Expiración a 30 días fijos para transferencia** — `proximo_pago = hoy + timedelta(days=30)` al confirmar. El scheduler vence automáticamente al pasar la fecha.

4. **Login bloqueado para usuarios inactivos** — `esta_activo=False` impide el login completamente (auth.py:59). No hay acceso parcial.

5. **Reactivación manual por admin** — No hay self-service. El usuario contacta al admin, quien confirma la transferencia.

6. **sql_delete directo en lugar de ORM delete** — `db.delete(manager)` causaba IntegrityError porque el ORM intentaba desasociar relaciones con FK NOT NULL sin cascade. Se reemplazó por `sql_delete` directo que delega el CASCADE a PostgreSQL.

## Deuda técnica generada

- Las suscripciones legacy con `metodo='manual'` no tienen `proximo_pago` (creadas antes de esta feature). Se muestran sin fecha de próximo pago en el panel admin.
- No hay envío automático de factura por email para transferencias (Stripe ya envía para tarjeta).
- El recordatorio se envía 1 sola vez a los 5 días (día 25 del ciclo). No hay segundo recordatorio.

## Estado de tests

No se ejecutaron tests. Los cambios son funcionales y se verificaron manualmente contra la BD y el frontend.

## Verificación de consistencia

- [x] Enlaces entre documentos válidos
- [x] Sin información contradictoria
- [x] Tablas con formato consistente
- [x] Variables de entorno listadas en `.env.example`
- [x] Archivos mencionados existen
