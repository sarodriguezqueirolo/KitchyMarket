# Reporte de Ejecución — Locking + Stock Atómico (Iter 1)

- **Fecha:** 2026-08-25
- **Agente:** Agente de Ejecución
- **Estado global:** ✅ COMPLETADO (10/10 pasos)
- **Suite de tests:** `256 passed` (234 baseline + 22 nuevos)

## Resumen por paso

| Paso | Descripción | Estado | Notas |
|---|---|---|---|
| 1 | `precision_unidad()` en `conversiones.py` | ✅ Completado | Expone `_PRECISION_UNITARIA`; default 2. |
| 2 | CHECK constraints en modelos | ✅ Completado | `ck_productos_cantidad_no_negativa` y `ck_rendimientos_stock_trabajado_no_negativa`; nombres coinciden con la migración. |
| 3 | Migración Alembic | ✅ Completado | ID `a34c4b72ac11`, `down_revision='820e69df14d4'` (head real verificado). Validada por SQL offline en dialecto PG. |
| 4 | Métodos atómicos en `StockService` | ✅ Completado | 4 métodos nuevos; los existentes intactos. |
| 5 | `crear_orden` con descuento atómico | ✅ Completado | `_validar_stock`/`_aplicar_stock` eliminados; `_aplicar_stock_atomico` con IDs ordenados. |
| 6 | `pagar_orden` con transición atómica | ✅ Completado | `UPDATE ... WHERE status='pending'` + rowcount gate; distingue 404 vs 400 re-leyendo status. |
| 7 | `cancelar_orden` con transición + devolución atómica | ✅ Completado | Gate atómico primero; devoluciones agrupadas y aplicadas en orden determinista. |
| 8 | `procesar_alimento` con FOR UPDATE | ✅ Completado | `with_for_update()` en producto y rendimiento + `populate_existing=True`. |
| 9 | Tests | ✅ Completado | 22 tests nuevos (9 unit + 9 órdenes + 2 procesar + 2 CHECK). |
| 10 | Validación final | ✅ Completado | `256 passed`; SQL de `round()` verificado en PG y SQLite; migración compila. |

## Archivos modificados/creados

### Modificados
- `src/utils/conversiones.py` — `precision_unidad()`
- `src/db/models.py` — `__table_args__` con CHECK constraints en `Producto` y `RendimientoAlimento`
- `src/services/stock.py` — 4 métodos atómicos nuevos
- `src/routers/ordenes.py` — `_aplicar_stock_atomico`, `crear_orden`, `pagar_orden`, `cancelar_orden`
- `src/routers/rendimientos.py` — locks FOR UPDATE en `procesar_alimento`
- `tests/unit/conftest.py` — fixture `db_atomico`
- `tests/integration/test_rendimiento.py` — 2 tests nuevos de procesar

### Creados
- `migrations/versions/a34c4b72ac11_add_check_constraints_stock_no_negativo.py`
- `tests/unit/test_stock_atomico.py` — 9 tests
- `tests/integration/test_ordenes.py` — 9 tests
- `tests/integration/test_check_constraints.py` — 2 tests
- `reports/2026-08-25_locking-atomic-stock_iter1.md` — este reporte

## Resultado de la suite de tests

Comando (entorno propio por problema de permisos del `.venv` del repo):

```
/tmp/opencode/kitchy-venv/bin/python -m pytest -q
```

Salida final: **`256 passed in 22.82s`**

Baseline previo a los cambios: `234 passed in 21.03s`. Todos los tests existentes siguen pasando sin modificación.

## Validaciones de la migración (Paso 10.2)

Sin PostgreSQL disponible en el entorno, se validó por SQL offline (fallback permitido por el plan):

- `alembic heads` → `a34c4b72ac11 (head)`, `down_revision` correcto.
- `alembic upgrade head --sql` (dialecto PG) → genera el SQL esperado:
  - `UPDATE productos SET cantidad = 0 WHERE cantidad < 0`
  - `UPDATE rendimientos_alimento SET stock_trabajado = 0 WHERE stock_trabajado < 0`
  - `ALTER TABLE ... ADD CONSTRAINT ... CHECK (...)` ×2
- `alembic downgrade "a34c4b72ac11:820e69df14d4" --sql` → `DROP CONSTRAINT` ×2 correcto.
- Nota: aplicar la cadena completa contra SQLite falla porque la migración `init` existente es PG-específica y SQLite no soporta `ALTER TABLE ADD CONSTRAINT` (limitación de SQLite, no de la migración; está escrita dialect-agnóstica).

## Renderizado SQL de `func.round` (Paso 10.3)

Verificado compilando con `postgresql.dialect()` y `sqlite.dialect()`:

```
PG  : UPDATE productos SET cantidad=round(productos.cantidad - 3.0, 3) WHERE productos.id = 1 AND productos.cantidad >= 3.0
SQL : UPDATE productos SET cantidad=round(productos.cantidad - 3.0, 3) WHERE productos.id = 1 AND productos.cantidad >= 3.0
```

Ambos dialectos generan SQL idéntico y correcto.

## Desviaciones del plan y justificación

1. **`.venv` del repo no ejecutable** (riesgo 8 confirmado, propietario root): se creó un entorno propio en `/tmp/opencode/kitchy-venv` (CPython 3.13.14) con las dependencias del proyecto. Se usó `uv run --active` para los comandos de alembic con `VIRTUAL_ENV` apuntando a ese entorno.
2. **Pasos 5–7 fusionados en un solo commit**: los tres modifican el mismo archivo (`src/routers/ordenes.py`); se consideró el archivo como unidad atómica. Se documenta aquí para trazabilidad.
3. **Migración validada solo offline** (sin PG real disponible): se aplicó el fallback autorizado por el plan (compila + `down_revision` correcto) y se extendió con la generación de SQL de upgrade/downgrade para el dialecto PG.
4. **Hardening defensivo menor**: en `descontar_stock_trabajado_atomico` e `incrementar_stock_trabajado_atomico` se usa `rendimiento.producto.unidad if rendimiento.producto else ""` (fallback a precisión 2), siguiendo la nota del propio plan.
5. **Arreglo durante implementación**: el boceto de `_aplicar_stock_atomico` en el plan estaba redactado como `async def`; la primera edición se escribió como `def` y se corrigió a `async def` (la función usa `await`).

## Commits realizados

| Hash | Mensaje |
|---|---|
| `2c86bf9` | feat(utils): exponer precision_unidad para ROUND() en SQL atómico |
| `7769339` | feat(db): CHECK constraints de stock no negativo en Producto y RendimientoAlimento |
| `9edb0a9` | feat(db): migración alembic para CHECK constraints de stock no negativo |
| `dad6a43` | feat(stock): métodos atómicos descontar/incrementar stock (UPDATE condicional) |
| `7a45743` | refactor(ordenes): descuento atómico en crear_orden + transiciones atómicas en pagar/cancelar |
| `9429199` | fix(rendimientos): FOR UPDATE real en procesar_alimento (producto + rendimiento) con populate_existing |
| `efdb097` | test(unit): fixture db_atomico + tests de métodos atómicos de stock |
| `532958e` | test(integration): órdenes atómicas, procesar exacto/doble y CHECK constraints |

Nota: los cambios previos sin commitear del working tree (frontend/, main.py, src/db/connection.py, admin_cajeros.py, manager_usuarios.py, platos.py, security.py, usuarios.py) quedaron **intactos** y no fueron incluidos en ningún commit.

## Riesgos del plan — estado tras la ejecución

1. **Identity map stale** (ALTO): mitigado — `db.refresh()` en los métodos atómicos y re-carga con `_cargar_orden_completa` en las respuestas. Cubierto por tests.
2. **Deadlocks** (MEDIO): mitigado — orden de lock consistente (productos IDs sorted → rendimientos IDs sorted en crear/cancelar; producto → rendimiento en procesar).
3. **Lost-update cruzado** (MEDIO): cerrado con el lock del rendimiento en `procesar_alimento`.
4. **Datos sucios en migración** (MEDIO): limpieza `UPDATE ... SET = 0 WHERE < 0` incluida antes del ADD CONSTRAINT.
5. **autoflush=False / mezcla de ORM+Core**: los UPDATEs Core se ejecutan antes de `db.add(orden)`; sin cambios pendientes que interfieran.
6. **`descontar_stock_trabajado` sin callers de producción** (BAJO): se conserva (lo usan tests); no se eliminó.
7. **Semántica de rowcount** (PG vs SQLite): ambos comportamientos son los esperados y quedan cubiertos por los tests de stock insuficiente (rowcount 0 → False/400).