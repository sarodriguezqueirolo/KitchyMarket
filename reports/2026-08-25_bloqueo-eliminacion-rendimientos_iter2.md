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