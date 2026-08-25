# Reporte de ejecución — Bloqueo de eliminación de rendimientos (iter 2)

**Fecha:** 2026-08-25
**Rol:** Agente de Ejecución
**Objetivo:** Completar el bloqueo de eliminación de rendimientos a nivel BACKEND usando la **Opción B (check explícito en el endpoint)**, cerrando el hueco documentado en la iter 1.

## Resumen del hallazgo (verificado empíricamente en iter 1)

El plan original asumía que el catch de `IntegrityError` → 409 en `eliminar_rendimiento` bloqueaba la eliminación de un rendimiento usado en recetas. **NO es así**:

- La relación `RendimientoAlimento.en_platos` no tiene `passive_deletes=True` y la FK `plato_ingredientes.rendimiento_id` es nullable (`src/db/models.py:133`).
- Con los valores por defecto de SQLAlchemy, al hacer `db.delete(rend)` el unit of work **anula la referencia primero** (`UPDATE plato_ingredientes SET rendimiento_id = NULL`) y solo entonces emite el `DELETE`.
- Resultado: el `DELETE` respondía **204**, la receta quedaba silenciosamente rota, y el 409 era código muerto (inalcanzable por la vía ORM).
- La FK `ondelete="RESTRICT"` solo dispara si se hace `DELETE` directo por SQL (PostgreSQL).

## Solución implementada (Opción B)

En `eliminar_rendimiento` (`src/routers/rendimientos.py`) se agregó un **check explícito** a nivel aplicación, **sin tocar `src/db/models.py`**:

1. Se insertó ANTES del bloque de reconvertir/reponer (para no reponer stock de un rendimiento que no se va a eliminar) y ANTES de `db.delete(rend)`.
2. La query hace `select(PlatoIngrediente.id).where(PlatoIngrediente.rendimiento_id == rendimiento_id).limit(1)` — si existe CUALQUIER referencia (plato activo o inactivo) → `HTTPException 409` con el mismo mensaje del catch existente.
3. El `try/except IntegrityError` se MANTIENE como red de seguridad (defensa en profundidad) para deletes directos por SQL en PostgreSQL.

Imports necesarios (`select`, `PlatoIngrediente`, `HTTPException`, `status`) ya estaban presentes; no se modificó nada más del archivo.

## Tests agregados

En `tests/integration/test_rendimiento.py`, reutilizando los helpers `_crear_manager_y_rendimiento` y `_crear_plato_con_rendimiento`:

- **`test_eliminar_rendimiento_usado_en_receta_bloqueado`** — plato ACTIVO que usa el rendimiento; `DELETE /rendimientos/{id}?modo=descartar` → `409`; verifica que el rendimiento sigue en DB y que el `PlatoIngrediente` conserva su `rendimiento_id` (no anulado a NULL).
- **`test_eliminar_rendimiento_usado_en_receta_inactiva_bloqueado`** — mismo escenario con plato INACTIVO (`activo=False`); `DELETE` → `409`; verifica que el rendimiento sigue existiendo.

Ambos tests pasan en SQLite porque el check explícito dispara ANTES del delete y no depende del enforcement de FKs de SQLite.

## Resultado de la suite completa

```bash
# Suite de rendimientos (bloqueado)
/tmp/opencode/kitchy-venv/bin/python -m pytest tests/integration/test_rendimiento.py -q -k "bloqueado" -v
2 passed in 1.14s

# Suite completa
/tmp/opencode/kitchy-venv/bin/python -m pytest tests/ -q
261 passed in 24.28s
```

- Previos: 259 passed (257 + 2 de iter 1).
- Nuevos en esta iter: 2 passed.
- Total: **261 passed**, 0 failed.

## Commits realizados

| Hash | Mensaje |
|------|---------|
| `f97fb76` | fix(rendimientos): bloqueo explícito de eliminación cuando el rendimiento está en uso |
| `18c284a` | test(rendimientos): eliminación bloqueada con plato activo e inactivo |
| `(este commit)` | docs(report): reporte de ejecución iter2 bloqueo-eliminación-rendimientos |

## Archivos modificados (solo los permitidos por el plan)

- `src/routers/rendimientos.py`
- `tests/integration/test_rendimiento.py`
- `reports/2026-08-25_bloqueo-eliminacion-rendimientos_iter2.md`

No se tocó `src/db/models.py`, ni el working tree previo sin commitear (frontend/*, main.py, src/db/connection.py, src/routers/platos.py, src/routers/admin_cajeros.py, src/routers/manager_usuarios.py, src/services/security.py, src/services/usuarios.py, etc.), ni la BD real.

## Desviaciones del plan

Ninguna. El plan se ejecutó completo.

---

# Auditoría (2026-08-25)

**Rol:** Agente Auditor

## Veredicto

**APROBADO**

## Criterios evaluados

### 1. Veracidad del reporte — CUMPLE

- El hallazgo de iter 1 (FK nullable, anulación de `rendimiento_id` a NULL por la vía ORM, 409 inalcanzable) coincide con `src/db/models.py:133` y el comportamiento documentado. El reporte es fiel al estado real del código.
- Tiempos y resultados de tests coinciden con lo verificado en esta auditoría (261 passed, 2 del test filtrado "bloqueado").

### 2. Correctitud del código — CUMPLE

`src/routers/rendimientos.py` (`eliminar_rendimiento`, líneas 243-257):
- El check explícito (`select(PlatoIngrediente.id).where(...).limit(1)`) está ANTES del bloque reconvertir/reponer (línea 259) → no se repone stock de un rendimiento que no se eliminará. **OK**
- El check está ANTES de `db.delete(rend)` (línea 270). **OK**
- El mensaje del 409 es idéntico al del catch de `IntegrityError` → consistente. **OK**
- El `try/except IntegrityError` → 409 se mantiene como red de seguridad (líneas 269-277). **OK**
- Imports necesarios ya estaban presentes (`select`, `PlatoIngrediente`, `HTTPException`, `status`). No se modificó nada más del archivo. **OK**

`tests/integration/test_rendimiento.py` (líneas 575-622):
- `test_eliminar_rendimiento_usado_en_receta_bloqueado`: verifica 409, persistencia del rendimiento en DB y que el `PlatoIngrediente` conserva su `rendimiento_id` (no anulado). **OK**
- `test_eliminar_rendimiento_usado_en_receta_inactiva_bloqueado`: verifica 409 con plato inactivo y persistencia del rendimiento. **OK**
- Ambos reutilizan los helpers `_crear_manager_y_rendimiento` y `_crear_plato_con_rendimiento`, siguiendo el estilo del archivo (mismo patrón de assertions y convenciones). **OK**

### 3. Ejecución de tests — CUMPLE

```
# Tests nuevos (filtro "bloqueado")
/tmp/opencode/kitchy-venv/bin/python -m pytest tests/integration/test_rendimiento.py -q -k "bloqueado" -v
2 passed in 1.17s

# Suite completa
/tmp/opencode/kitchy-venv/bin/python -m pytest tests/ -q
261 passed in 24.32s
```

### 4. Commits — CUMPLE

| Hash | Contenido del commit | Archivos |
|------|----------------------|----------|
| `f97fb76` | fix(rendimientos): bloqueo explícito | `src/routers/rendimientos.py` (16+ líneas) — SOLO este archivo |
| `18c284a` | test(rendimientos): eliminación bloqueada | `tests/integration/test_rendimiento.py` (50+ líneas) — SOLO este archivo |
| `99da237` | docs(report): reporte iter2 | `reports/2026-08-25_bloqueo-eliminacion-rendimientos_iter2.md` (69+ líneas) — SOLO este archivo |

Ninguno incluye archivos del working tree previo (frontend/*, main.py, src/db/connection.py, src/routers/platos.py, src/services/*, etc.). Los cambios sin commitear del working tree quedan intactos y ajenos a esta iteración.

### 5. Alcance — CUMPLE

No se modificó `src/db/models.py` ni ningún archivo fuera del alcance en los 3 commits (verificado con `git show --stat`). Solo se tocaron `src/routers/rendimientos.py`, `tests/integration/test_rendimiento.py` y el reporte.

## Fallas

**Ninguna.**

## Evidencia

- `git log --oneline -10` → `f97fb76` (fix), `18c284a` (test), `99da237` (docs) presentes y atómicos.
- `git show --stat <hash>` → cada commit contiene solo su archivo correspondiente.
- `git show f97fb76` → el diff inserta el check en la posición correcta (tras 404/permiso, antes de reconvertir/reponer y de `db.delete`), manteniendo el catch de IntegrityError.
- Ejecución de la suite completa y del filtro "bloqueado" → 261 passed / 2 passed, respectivamente.

---
**VEREDICTO: APROBADO**
**Fallas: ninguna**