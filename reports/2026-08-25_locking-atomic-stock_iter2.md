# Reporte de Ejecución — Locking + Stock Atómico (Iter 2, Plan Correctivo)

- **Fecha:** 2026-08-25
- **Agente:** Agente de Ejecución
- **Estado global:** ✅ COMPLETADO (5/5 fases)
- **Suite de tests:** `257 passed` (256 previos + 1 test de regresión nuevo)

## Contexto

La iteración 1 fue **RECHAZADA** por el Agente Auditor por una falla CRÍTICA: los 4 métodos atómicos de `src/services/stock.py` usaban `func.round(columna - :d, precision)` sobre columnas `Float`. En PostgreSQL `round(double precision, integer)` **no existe** (solo `round(numeric, integer)`), por lo que `POST /ordenes` y `PATCH /ordenes/{id}/cancelar` habrían fallado con HTTP 500 en producción. La suite pasaba en SQLite por su tipado dinámico. Este plan correctivo (autorizado por el programador) aplica el cast a `NUMERIC` y la deuda técnica asociada.

## Fase 1 — Validación SQL (adaptada a este entorno)

No hay PostgreSQL ni Docker disponibles en este entorno (verificado). Se validó por **compilación de dialecto PostgreSQL** + suite SQLite completa.

### SQL ANTES del fix (compilado con `postgresql.dialect()`)

```
UPDATE productos SET cantidad=round(productos.cantidad - %(cantidad_1)s, %(round_1)s) WHERE productos.id = %(id_1)s AND productos.cantidad >= %(cantidad_2)s
UPDATE rendimientos_alimento SET stock_trabajado=round(rendimientos_alimento.stock_trabajado - %(stock_trabajado_1)s, %(round_1)s) WHERE rendimientos_alimento.id = %(id_1)s AND rendimientos_alimento.stock_trabajado >= %(stock_trabajado_2)s
```

Sin cast → confirmado el defecto (`round(double precision, integer)` no existe en PG).

### SQL DESPUÉS del fix (compilado con `postgresql.dialect()`)

```
UPDATE productos SET cantidad=round(CAST(productos.cantidad - %(cantidad_1)s AS NUMERIC), %(round_1)s) WHERE productos.id = %(id_1)s AND productos.cantidad >= %(cantidad_2)s
UPDATE rendimientos_alimento SET stock_trabajado=round(CAST(rendimientos_alimento.stock_trabajado - %(stock_trabajado_1)s AS NUMERIC), %(round_1)s) WHERE rendimientos_alimento.id = %(id_1)s AND rendimientos_alimento.stock_trabajado >= %(stock_trabajado_2)s
```

Con cast → `round(CAST(... AS NUMERIC), :precision)`, ejecutable en PostgreSQL 16.

> **Nota de validación:** no fue posible validar contra un PostgreSQL real en este entorno (sin Docker, sin PG local). La validación se hizo por compilación de dialecto (`str(stmt.compile(dialect=postgresql.dialect()))`) + suite completa sobre SQLite, que además valida el comportamiento funcional del redondeo. Se recomienda una ejecución puntual del UPDATE contra un PG real como verificación final de humo.

## Fase 2 — Cambios de código en src/services/stock.py

1. **Imports:** se añadió `cast` y `Numeric` al import de sqlalchemy:
   ```python
   from sqlalchemy import update, func, cast, Numeric
   ```
2. **Corregidos los 4 métodos atómicos**, envolviendo la expresión aritmética en `cast(..., Numeric)` antes del `round`:
   - `descontar_stock_atomico`: `func.round(cast(Producto.cantidad - float(cantidad), Numeric), precision)`
   - `descontar_stock_trabajado_atomico`: `func.round(cast(RendimientoAlimento.stock_trabajado - float(cantidad), Numeric), precision)`
   - `incrementar_stock_atomico`: `func.round(cast(Producto.cantidad + float(cantidad), Numeric), precision)`
   - `incrementar_stock_trabajado_atomico`: `func.round(cast(RendimientoAlimento.stock_trabajado + float(cantidad), Numeric), precision)`
3. **Docstrings de los 4 métodos** documentan la razón del cast: PostgreSQL solo define `round(numeric, integer)` y el cast a NUMERIC es obligatorio para que el round con precisión funcione en producción (SQLite lo tolera por tipado dinámico).

## Fase 3 — Deuda técnica post-fix

1. **`db.refresh()` en los métodos `_trabajado`** (hallazgo MEDIA del Auditor):
   - `descontar_stock_trabajado_atomico`: ahora hace `await db.refresh(rendimiento)` **solo si `res.rowcount == 1`** (si no descontó, no hay nada que refrescar; se evita trabajo innecesario). Se decidió el refresh condicional por ser lo más limpio.
   - `incrementar_stock_trabajado_atomico`: ahora hace `await db.refresh(rendimiento)` tras el UPDATE (consistente con los métodos de producto).
2. **Estandarización del retorno de rowcount** (hallazgo BAJA del Auditor): ambos métodos de descuento usan ahora `return res.rowcount == 1`. En `descontar_stock_atomico` se eliminó el `if res.rowcount == 0: return False` y se hizo el `db.refresh` + `verificar_alerta_stock` **condicionales a `rowcount == 1`**, preservando exactamente la semántica de la iter 1 (si no descontó: sin refresh, sin escritura de alerta, retorna False) con estilo unificado.

3. **Archivos tocados:** solo `src/services/stock.py`, `tests/unit/test_stock_atomico.py` (test de regresión) y este reporte. Los métodos no atómicos (`actualizar_stock`, `descontar_stock_trabajado`, `verificar_alerta_stock`, `verificar_alerta_stock_trabajado`) no fueron modificados.

## Fase 4 — Test de regresión (nuevo)

Se añadió `TestCompilacionPostgreSQL` en `tests/unit/test_stock_atomico.py`:

- **Enfoque elegido:** llamar a los 4 métodos reales con un mock de sesión (`_FakeSession`) que captura el statement compilado con `postgresql.dialect()`. Es más robusto que duplicar la expresión SQL, porque si un futuro cambio rompe el cast en el método, el test lo detecta (no hay divergencia posible entre test y código).
- **Asserts:** `len(session.sql) == 4`, y para cada SQL: `"round(" in sql`, `"CAST(" in sql`, `"AS NUMERIC" in sql`.
- Corre en la suite normal (SQLite), pero valida el dialecto PG por compilación — no necesita conexión PG.

## Fase 5 — Validación

1. **Suite completa:** `257 passed in 23.05s` (256 previos + 1 test de regresión). Comando: `/tmp/opencode/kitchy-venv/bin/python -m pytest -q` (entorno propio; el `.venv` del repo no es ejecutable — propietario root, ver iter1).
2. **Compilación PG corregida:** verificada (ver Fase 1 — SQL DESPUÉS).
3. **Regresión funcional:** los tests funcionales de stock atómico (descontar/incrementar, insuficiente/exacto/redondeo) siguen pasando sobre SQLite.

## Commits realizados

| Hash | Mensaje |
|---|---|
| `PENDIENTE` | fix(stock): cast a NUMERIC en round() de métodos atómicos + refresh en _trabajado |

(Actualizar tras el commit.)

## Notas y trazabilidad

- El refactor `_apply_owner_filter` señalado por el Auditor (severidad BAJA) **no** se tocó: está en `src/routers/ordenes.py`, fuera del alcance autorizado de este plan correctivo. Queda registrado como deuda abierta.
- Los cambios previos sin commitear del working tree (frontend/, main.py, src/db/connection.py, etc.) quedaron **intactos** y no fueron incluidos en ningún commit.

## Deuda técnica abierta (post-iter2)

- [ ] Refactor `_apply_owner_filter` sin registro en Incidentes — BAJA — `src/routers/ordenes.py` (no incluido por alcance).
- [ ] Validación final contra un PostgreSQL real del SQL atómico corregido (este entorno no tiene PG/Docker; validado por compilación de dialecto).