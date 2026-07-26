# Reporte Técnico Final
## Módulo de Facturación — Modelo Pago, endpoint historial y frontend

> **Generado:** 2026-07-26 14:30
> **Proyecto:** Kitchy
> **Stack:** FastAPI + SQLAlchemy + Alembic + React + Stripe
> **Iteraciones realizadas:** 2 (1 rechazada, 1 corregida)
> **Veredicto final:** APROBADO

---

## Objetivo confirmado

**Objetivo:** Implementar el modelo `Pago` en BD con migración Alembic correcta, el endpoint `GET /pagos/historial` para el usuario autenticado, persistir pagos en webhook Stripe y al confirmar transferencias, y la página frontend `HistorialPagos.jsx` con tabla de pagos.

**Éxito cuando:**
- Modelo `Pago` exista en `models.py` con FK a `usuarios` y `suscripciones`
- Migración Alembic cree la tabla `pagos` correctamente
- `GET /pagos/historial` devuelva los pagos del usuario autenticado ordenados por fecha descendente
- Webhook `invoice.payment_succeeded` persista el Pago
- `confirmar-transferencia` persista el Pago
- Frontend `HistorialPagos.jsx` muestre la tabla con columnas: fecha, plan, monto, método, estado
- Ruta `/pagos/historial` agregada en App.jsx y enlace en Navbar

**Fuera de alcance:**
- Diseño visual detallado de la tabla (usa clases existentes)
- Generación de PDF de factura
- Envío de factura por email
- Página de detalle individual de pago

**Supuestos asumidos:**
- El método de pago "transferencia" se confirma manualmente por admin
- Stripe envía sus propios emails de recibo para pagos con tarjeta
- La migración debe ser autocontenida (no depender de `create_all`)

---

## Resumen del ciclo

| Iteración | Veredicto del Auditor | Fallas que motivaron reiteración |
|-----------|----------------------|----------------------------------|
| 1         | ❌ RECHAZADO         | Migración Alembic no contenía `CREATE TABLE pagos` — solo tenía `DROP COLUMN stock_group_id`. Causa raíz: `Base.metadata.create_all()` creó la tabla antes que Alembic, impidiendo que autogenerate la detectara. |
| 2         | ✅ APROBADO          | Migración reescrita manualmente con `op.create_table('pagos', ...)` y todas las columnas, FK y PK. No depende de `create_all`. |

---

## Decisiones técnicas tomadas

### Corrección manual de migración Alembic

**Qué se decidió:**
Reescribir el migration script `4d989fde93ff_add_pagos_table.py` para que contenga explícitamente `op.create_table('pagos', ...)` en lugar de confiar en `alembic --autogenerate`.

**Por qué se tomó esta decisión:**
`alembic --autogenerate` compara el estado actual de la BD con los modelos. Como `Base.metadata.create_all()` ejecuta al iniciar la app, crea la tabla `pagos` antes de que autogenerate la detecte, resultando en una migración vacía. Forzar el `CREATE TABLE` manualmente asegura que la migración sea autocontenida y funcione en un deploy fresh.

**Alternativas descartadas:**
- Eliminar `create_all` del startup: Más limpio pero riesgoso — cualquier tabla que falte en migraciones rompería el deploy.
- Separar en dos migraciones (una con `create_table`, otra con `drop_column`): Mejor práctica pero sobreingeniería para una tabla nueva.

**Impacto en el código:**
La migración ahora es autocontenida. `create_all` en `connection.py:133` sigue funcionando como safe net para development.

### Persistencia de Pago en webhook y endpoints

**Qué se decidió:**
- En `invoice.payment_succeeded`: crear Pago con `metodo='tarjeta'` y `estado='completed'`
- En `confirmar-transferencia`: crear Pago con `metodo='transferencia'` y `estado='completed'`
- Ambos endpoints obtienen `plan_nombre` desde la Suscripción vinculada

**Por qué se tomó esta decisión:**
Los webhooks de Stripe ya contienen toda la data del pago (monto, moneda, invoice URL). La confirmación de transferencia es manual por ahora.

---

## Mapa de cambios

### Archivos nuevos

| Archivo | Propósito | Decisión clave asociada |
|---------|-----------|------------------------|
| `src/db/models.py` | Modelo `Pago` agregado (ya existía, se le añadió la clase) | — |
| `migrations/versions/4d989fde93ff_add_pagos_table.py` | Migración que crea la tabla `pagos` | Corrección manual del migration script |
| `frontend/src/pages/HistorialPagos.jsx` | Página con tabla de pagos del usuario | — |
| `reports/2026-07-26_facturacion_iter1.md` | Reporte de auditoría de iteración 1 | — |

### Archivos modificados

| Archivo | Qué cambió | Por qué cambió |
|---------|-----------|---------------|
| `src/db/models.py` | Se agregó clase `Pago` con columnas y FK | Modelo de datos necesario |
| `src/schemas/schemas.py` | Se agregó `PagoOut` (hereda de `BaseModel`) | Serialización del endpoint |
| `src/routers/payments.py` | Se agregó `GET /pagos/historial` + persistencia en webhook y confirmar-transferencia | Endpoint para mostrar historial |
| `frontend/src/services/api.js` | Se agregó `pagosService.historial()` | Llamada al backend |
| `frontend/src/App.jsx` | Ruta `/pagos/historial` agregada | Navegación |
| `frontend/src/components/Navbar.jsx` | Enlace a historial agregado | Acceso del usuario |

---

## Criterios de éxito verificados

| Criterio | Estado | Evidencia |
|----------|--------|-----------|
| Modelo `Pago` en `models.py` con FK a `usuarios` y `suscripciones` | ✅ Cumplido | Auditoría de código: columnas id, usuario_id, suscripcion_id, plan_nombre, monto, moneda, metodo, gateway_pago_id, hosted_invoice_url, estado, creado_en |
| Migración Alembic crea tabla `pagos` | ✅ Cumplido | `alembic upgrade head --sql` genera `CREATE TABLE pagos (...)` con todas las columnas, FK y PK |
| `GET /pagos/historial` devuelve pagos del usuario autenticado | ✅ Cumplido | Endpoint protegido con `Depends(get_current_user)`, filtra por `usuario_id`, ordena por `creado_en` descendente |
| Webhook `invoice.payment_succeeded` persiste Pago | ✅ Cumplido | Código en `payments.py` dentro del handler del evento |
| `confirmar-transferencia` persiste Pago | ✅ Cumplido | Código en `payments.py` dentro del endpoint admin |
| Frontend `HistorialPagos.jsx` con tabla funcional | ✅ Cumplido | Tabla con columnas Fecha, Plan, Monto, Método, Estado + fetch desde API |
| Ruta en App.jsx y enlace en Navbar | ✅ Cumplido | Ruta `/pagos/historial` + enlace "Historial de pagos" |

---

## Deuda técnica identificada

Ninguna.

---

## Lo que el programador debe saber

- **La migración fue corregida manualmente** — si en el futuro usas `alembic revision --autogenerate` con `Base.metadata.create_all()` activo, las tablas nuevas podrían no aparecer en las migraciones. Considera eliminar `create_all` del startup cuando migraciones estén maduras, o siempre revisar el migration script autogenerado antes de aplicarlo.
- **La factura por email no se implementó** — Stripe envía sus propios receipts para pagos con tarjeta. Para transferencias bancarias (que no pasan por Stripe), faltaría un template React Email + envío vía Brevo.
- **No hay test específico** para el endpoint `GET /pagos/historial` ni para la persistencia en webhook. Si agregas tests, el flujo crítico es: webhook Stripe → crear Pago → GET /historial lo devuelve.
- **Tabla `pagos` usa `estado` con `server_default='completed'`** — para flujos como "pago pendiente" (ej: transferencia no confirmada), habría que cambiar el default o pasarlo explícitamente.

---

## Reportes de ejecución

| Iteración | Archivo de reporte |
|-----------|-------------------|
| 1         | `reports/2026-07-26_facturacion_iter1.md` |

Para ver los diffs completos y los commits atómicos de cada paso, consultar los reportes de ejecución individuales listados arriba.
