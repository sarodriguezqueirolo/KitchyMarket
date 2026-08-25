# Reporte de ejecución — Bloqueo de eliminación de rendimientos (iter 1)

**Fecha:** 2026-08-25
**Rol:** Agente de Ejecución
**Objetivo:** Hacer consistente el bloqueo de eliminación de rendimientos referenciados en cualquier receta (plato activo O inactivo).

## Resumen de lo implementado (por paso)

### Paso 1 — Backend: `consultar_impacto_eliminacion` (`src/routers/rendimientos.py`)
Se eliminó el filtro `.where(Plato.esta_activo == True)` de la query de impacto (línea ~207). Ahora `platos_afectados` incluye platos activos **e inactivos** que usan el rendimiento, y `tiene_impacto` es `true` ante cualquier referencia. Se añadió un comentario explicando que los platos inactivos se incluyen a propósito porque la FK `plato_ingredientes.rendimiento_id` (`ondelete="RESTRICT"`) bloquea la eliminación sin importar el estado del plato.

### Paso 2 — Frontend: modal de bloqueo (`frontend/src/pages/Rendimientos.jsx`)
Se ajustó el texto del bloque `impactoEliminacion?.tiene_impacto`:
- Título `<h4>`: **"No se puede eliminar este rendimiento sin antes eliminar el ingrediente de la receta"**
- Párrafo final: **"El rendimiento debe salir de la receta para poder eliminarlo. Edita cada receta y elimina o reemplaza el ingrediente que usa este rendimiento. Luego vuelve aquí para eliminarlo."**
- Se mantuvieron intactos la lista de platos afectados y el botón "Ir a Menú para editar recetas".

### Paso 3 — Tests (`tests/integration/test_rendimiento.py`)
- **3a (regresión, platos inactivos):** `test_impacto_detecta_platos_inactivos` — crea manager, producto, rendimiento y un plato `esta_activo=False` cuyo ingrediente usa el rendimiento; llama a `GET /rendimientos/{id}/impacto` y verifica `tiene_impacto == True` y que el plato inactivo aparece en `platos_afectados`. ✅ Pasa.
- **3c (plato activo):** `test_impacto_detecta_platos_activos` — misma cobertura con plato activo (no existía previamente). ✅ Pasa.
- Se añadieron helpers `_crear_manager_y_rendimiento` y `_crear_plato_con_rendimiento` siguiendo el patrón de fixtures del archivo (`client`, `db_session`, `get_token`, `hash_password`).
- **3b (eliminación bloqueada 409):** **NO SE PUDO IMPLEMENTAR** — ver "Desviaciones del plan".

### Paso 4 — Validación
1. Suite de rendimientos: `13 passed` (11 previos + 2 nuevos).
2. Suite completa: `259 passed` (257 previos + 2 nuevos).
3. Frontend: `eslint src/pages/Rendimientos.jsx` no introduce errores nuevos (los 2 avisos existentes — `motion` sin usar en línea 1 y dependencia faltante en `useEffect` línea 46 — son pre-existentes, verificados contra la versión original con `git stash`).

## Archivos modificados

- `src/routers/rendimientos.py`
- `frontend/src/pages/Rendimientos.jsx`
- `tests/integration/test_rendimiento.py`

## Resultado de la suite de tests

```bash
# Suite de rendimientos
/tmp/opencode/kitchy-venv/bin/python -m pytest tests/integration/test_rendimiento.py -q
13 passed in 6.22s

# Suite completa
/tmp/opencode/kitchy-venv/bin/python -m pytest -q
259 passed in 23.66s
```

## Desviaciones del plan — HALLAZGO BLOQUEANTE (Paso 3b)

**Test 3b (`test_eliminar_rendimiento_usado_en_receta_bloqueado`) no puede pasar en el entorno actual, y el motivo es un bug real en la "red de seguridad" del backend, no solo del test.**

Se implementó el test tal como pedía el plan (manager + producto + rendimiento + plato activo que lo usa + `DELETE /rendimientos/{id}?modo=descartar` esperando 409). El resultado obtenido es:

```
assert response.status_code == 409
E       assert 204 == 409
```

El `DELETE` responde **204** y elimina el rendimiento, poniendo `rendimiento_id = NULL` en `plato_ingredientes`.

### Causa raíz
En `src/db/models.py`, la relación `RendimientoAlimento.en_platos` no define `passive_deletes=True` y la FK `PlatoIngrediente.rendimiento_id` es `nullable=True` con `ondelete="RESTRICT"`. Con los valores por defecto de SQLAlchemy, al hacer `db.delete(rend)` el unit of work **anula la FK primero** (`UPDATE plato_ingredientes SET rendimiento_id = NULL`) y solo entonces emite el `DELETE`. Por eso la restricción `ondelete="RESTRICT"` **nunca se dispara, ni en SQLite ni en PostgreSQL**: la referencia ya no apunta al rendimiento cuando llega el `DELETE`. El bloque `except IntegrityError → 409` de `eliminar_rendimiento` es, en la práctica, inalcanzable por esta vía.

### Por qué no se pudo arreglar dentro de las restricciones del plan
Para que el 409 disparara haría falta **al menos**:
1. `passive_deletes=True` en la relación `RendimientoAlimento.en_platos` (**`src/db/models.py`** — fuera de los archivos permitidos).
2. Activación de `PRAGMA foreign_keys=ON` en el motor de tests (**`tests/integration/conftest.py`** — fuera de los archivos permitidos). Sin esto, aunque existiera el paso 1, SQLite no aplica la FK.

El plan fija explícitamente: *"NO toques otros archivos fuera de `src/routers/rendimientos.py`, `frontend/src/pages/Rendimientos.jsx`, `tests/integration/test_rendimiento.py`, y el reporte"* y *"NO modifiques el comportamiento de `eliminar_rendimiento`"*. Por lo tanto, **no se incluyó el test 3b** (no se commitea un test rojo) y se documenta el bloqueo. El resto del plan se ejecutó completo y la suite queda verde.

### Recomendación para iter 2
- Añadir `passive_deletes=True` a `RendimientoAlimento.en_platos` en `src/db/models.py`.
- Activar `PRAGMA foreign_keys=ON` en el engine de tests (`tests/integration/conftest.py`).
- Con ambos cambios, reintentar el test 3b (debería responder 409 y conservar el rendimiento en DB). También verificar en un entorno PostgreSQL real que el `DELETE` directo falla con RESTRICT.
- Mientras tanto, el bloqueo efectivo en producción queda cubierto por el frontend (modal de impacto, ya consistente para platos activos e inactivos).

## Commits realizados

| Hash | Mensaje |
|------|---------|
| `a931ecd` | fix(rendimientos): impacto de eliminación detecta platos activos e inactivos |
| `3327aa0` | feat(rendimientos): mensaje claro en modal de eliminación bloqueada |
| `6d4d650` | test(rendimientos): impacto de eliminación detecta platos activos e inactivos |