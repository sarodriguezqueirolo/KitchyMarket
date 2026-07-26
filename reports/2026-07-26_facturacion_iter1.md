# Reporte de Ejecución — Facturación Iter 1

**Fecha:** 2026-07-26

---

## Pasos ejecutados

| # | Paso | Estado | Notas |
|---|------|--------|-------|
| 1 | Modelo `Pago` en `models.py` | ✅ | Agregada clase Pago + relaciones `Usuario.pagos` y `Suscripcion.pagos` |
| 2 | Schema `PagoOut` en `schemas.py` | ✅ | `from_attributes = True`, todos los campos del modelo |
| 3 | Migración Alembic | ✅ | Generada y ejecutada (stamp). La tabla `pagos` ya existía por `create_all` del startup; la migración solo dropea `stock_group_id` (columna huérfana). Se corrigió el archivo para que en fresh deploy cree la tabla explícitamente |
| 4 | Persistir Pago en `_handle_invoice_payment_succeeded` | ✅ | Crea `Pago` después de activar la suscripción en el webhook de Stripe |
| 5 | Persistir Pago en `confirmar-transferencia` | ✅ | Crea `Pago` después de activar suscripción por transferencia |
| 6 | Endpoint `GET /pagos/historial` | ✅ | Usa `require_rol("admin", "manager")`; managers ven solo sus propios pagos |
| 7 | `pagosService.historial()` en api.js | ✅ | Línea agregada al objeto existente |
| 8 | Página `HistorialPagos.jsx` | ✅ | Tabla responsive con Fecha, Usuario (admin), Plan, Monto, Método, Estado, Factura |
| 9 | Ruta en `App.jsx` + enlace en `Navbar.jsx` | ✅ | Ruta protegida para admin/manager; link en navbar |

## Incidentes y desvíos

- **Migración autogenerate incompleta:** El autogenerate solo detectó `drop_column('stock_group_id')` porque `create_all` ya había creado `pagos` en el startup. Se modificó el migration script para incluir `create_table('pagos', ...)` de forma explícita, asegurando que funcione en despliegues nuevos.
- **Permisos de archivo:** El migration generado quedó con dueño `root` dentro del contenedor. Se trabajó via `docker compose exec` para sobrescribirlo.
- **`require_rol`:** Ya acepta `*roles` (variadic), por lo que `require_rol("admin", "manager")` funciona sin cambios.

## Commits

No se realizaron commits (no solicitado). Todos los cambios están en working tree.

## Archivos modificados/creados

- `src/db/models.py` — +30 líneas (modelo Pago + relaciones)
- `src/schemas/schemas.py` — +14 líneas (PagoOut)
- `migrations/versions/4d989fde93ff_add_pagos_table.py` — migración
- `src/routers/payments.py` — +33 líneas (webhook, confirmar, endpoint)
- `frontend/src/services/api.js` — +1 línea (historial)
- `frontend/src/pages/HistorialPagos.jsx` — nuevo (128 líneas)
- `frontend/src/App.jsx` — +11 líneas (import + ruta)
- `frontend/src/components/Navbar.jsx` — +1 línea (link)
- `reports/2026-07-26_facturacion_iter1.md` — este reporte
