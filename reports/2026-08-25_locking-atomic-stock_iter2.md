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
| `a76d656` | fix(stock): cast a NUMERIC en round() de métodos atómicos + refresh en _trabajado |

## Notas y trazabilidad

- El refactor `_apply_owner_filter` señalado por el Auditor (severidad BAJA) **no** se tocó: está en `src/routers/ordenes.py`, fuera del alcance autorizado de este plan correctivo. Queda registrado como deuda abierta.
- Los cambios previos sin commitear del working tree (frontend/, main.py, src/db/connection.py, etc.) quedaron **intactos** y no fueron incluidos en ningún commit.

## Deuda técnica abierta (post-iter2)

- [ ] Refactor `_apply_owner_filter` sin registro en Incidentes — BAJA — `src/routers/ordenes.py` (no incluido por alcance).
- [ ] Validación final contra un PostgreSQL real del SQL atómico corregido (este entorno no tiene PG/Docker; validado por compilación de dialecto).

---

## Auditoría

> **Auditado:** 2026-08-25 21:42 (UTC+2)
> **Auditor:** Agente Auditor
> **Veredicto global:** ⚠️ APROBADO CON OBSERVACIONES
> **Skills auditadas:** documentation.md · Buenas prácticas generales (PostgreSQL 16 / SQLAlchemy 2.0 async)
> **Commits analizados:** 2 commits · `a76d656` → `68e33e9`

---

### Criterios auditados

| # | Criterio | Skill | Veredicto | Commits afectados |
|---|----------|-------|-----------|-------------------|
| 1 | Cast a NUMERIC en los 4 métodos atómicos — SQL compilado con dialecto PG | General (PG/SQLAlchemy) | [✓] | `a76d656` |
| 2 | Import `cast, Numeric` presente en `src/services/stock.py` | General | [✓] | `a76d656` |
| 3 | Docstrings de los 4 métodos documentan la razón del cast | General | [✓] | `a76d656` |
| 4 | `db.refresh(rendimiento)` en `incrementar_stock_trabajado_atomico` | General | [✓] | `a76d656` |
| 5 | `db.refresh(rendimiento)` condicional en `descontar_stock_trabajado_atomico` | General | [✓] | `a76d656` |
| 6 | Retorno estandarizado `return res.rowcount == 1` en ambos descuentos | General | [✓] | `a76d656` |
| 7 | Métodos no atómicos NO modificados | General | [✓] | `a76d656` |
| 8 | Alcance: solo `stock.py`, test y reporte (sin frontend/migraciones/routers) | General | [✓] | `a76d656` |
| 9 | Test de regresión robusto y que falla con el código de iter1 | General | [✓] | `a76d656` |
| 10 | Suite completa: 257 passed | General | [✓] | `a76d656` |
| 11 | SQL ANTES/DESPUÉS del reporte coincide con el código real compilado | General | [✓] | `a76d656` |
| 12 | Reporte sigue el template de la skill de documentación | documentation.md | [✓] | `a76d656`, `68e33e9` |
| 13 | ROADMAP.md actualizado tras la sesión | documentation.md | [!] | `a76d656` |
| 14 | Test de regresión: asserts por substring (mejorable a `round(CAST(`) | General | [!] | `a76d656` |
| 15 | Impacto no contemplado (Graphify) | Graphify (impacto estructural) | — | — |

---

### Detalle de observaciones

#### [!] ROADMAP.md no actualizado tras la sesión

**Skill:** documentation.md
**Commits involucrados:** `a76d656`
**Archivos afectados:** `ROADMAP.md` (ausencia de actualización)

**Qué se encontró:**
La skill documentation.md exige actualizar ROADMAP.md "al completar cada sesión" (marcar deuda resuelta, registrar sesión completada). El commit `a76d656` resuelve una deuda técnica de severidad CRÍTICA (falla de iter1) pero ROADMAP.md no registra la resolución ni la sesión. El reporte en `reports/` sí fue creado y es correcto.

**Por qué es importante corregirlo:**
ROADMAP.md es la fuente de verdad del roadmap y la deuda técnica del proyecto. Sin el registro, la deuda de stock atómico queda "abierta" en el roadmap aunque el código ya la resolvió, generando inconsistencia entre documentación y estado real.

**Cómo corregirlo:**
Actualizar ROADMAP.md: registrar la sesión de iter2 como completada y marcar como `[x]` la deuda de stock atómico (cast a NUMERIC en round()).

**Severidad:** BAJA
No afecta funcionalidad ni mantenibilidad del código; es consistencia documental.

---

#### [!] Test de regresión: asserts por substring en lugar de patrón exacto

**Skill:** General (calidad de tests)
**Commits involucrados:** `a76d656`
**Archivos afectados:** `tests/unit/test_stock_atomico.py`

**Qué se encontró:**
El test `TestCompilacionPostgreSQL` verifica `"round(" in sql`, `"CAST(" in sql` y `"AS NUMERIC" in sql` por separado. Esto es suficiente para la regresión actual (verificado empíricamente: falla con el código de iter1), pero no garantiza que el CAST esté **dentro** del `round`. Un cambio futuro que produjera `CAST(round(...) AS NUMERIC)` pasaría el test aunque alterara la semántica del redondeo.

**Por qué es importante corregirlo:**
El propósito del test es fijar el patrón `round(CAST(... AS NUMERIC), :precision)`. Un assert más estricto (`"round(CAST(" in sql`) elimina el riesgo teórico de falso positivo y documenta la intención exacta.

**Cómo corregirlo:**
Reemplazar los asserts por `assert "round(CAST(" in sql` y `assert "AS NUMERIC)" in sql` (o comparar contra el SQL esperado completo).

**Severidad:** BAJA
El test cumple su función actual; la mejora es de robustez ante futuros cambios.

---

### Resumen ejecutivo

**Total de criterios evaluados:** 15
**Aprobados:** 13 [✓]
**Con observaciones:** 2 [!]
**Fallidos:** 0 [✗]
**No aplica:** 1 [—]

**Acción requerida:**
Se recomienda abrir 2 tickets de deuda técnica (BAJA) para los ítems [!] antes de la próxima iteración sobre estos módulos. La falla CRÍTICA de la iteración 1 está **resuelta y verificada** en el código real: los 4 métodos atómicos compilan `round(CAST(... AS NUMERIC), :precision)` con el dialecto PostgreSQL, el test de regresión falla con el código viejo (verificado empíricamente) y la suite completa pasa (257 tests).

**Deuda técnica identificada:**
- [ ] `ROADMAP.md sin registrar sesión iter2 / deuda de stock atómico resuelta` — Severidad: BAJA — Archivos: `ROADMAP.md`
- [ ] `Test de regresión: asserts por substring, mejorable a round(CAST(` — Severidad: BAJA — Archivos: `tests/unit/test_stock_atomico.py`

---

## Veredicto del Auditor

**Veredicto:** ⚠️ APROBADO CON OBSERVACIONES

### Fallas (si aplica)

No hay fallas. La falla CRÍTICA de la iteración 1 (`func.round` sobre `double precision` en PostgreSQL) fue corregida y verificada en el código real.

### Observaciones menores (no bloqueantes)

- ROADMAP.md no registra la sesión iter2 ni la deuda de stock atómico resuelta (skill documentation.md). — BAJA
- El test de regresión usa asserts por substring (`"CAST(" in sql`) en lugar del patrón exacto `round(CAST(`; cumple su función pero es mejorable. — BAJA

### Criterios de éxito verificados

| Criterio | Estado | Evidencia |
|----------|--------|-----------|
| SQL compilado PG muestra `round(CAST(... AS NUMERIC), :precision)` en los 4 métodos | ✅ | Compilación propia con `postgresql.dialect()`: los 4 UPDATEs contienen `round(CAST(... AS NUMERIC), %(round_1)s)` |
| Import `from sqlalchemy import update, func, cast, Numeric` presente | ✅ | Línea 6 de `src/services/stock.py` |
| Los 4 métodos atómicos envuelven la aritmética en `cast(..., Numeric)` | ✅ | Líneas 162, 184, 202, 220 de `src/services/stock.py` |
| Docstrings documentan la razón del cast | ✅ | Los 4 métodos incluyen la nota sobre `round(numeric, integer)` en PG |
| `db.refresh(rendimiento)` en `incrementar_stock_trabajado_atomico` | ✅ | Línea 222 |
| `db.refresh(rendimiento)` condicional en `descontar_stock_trabajado_atomico` | ✅ | Líneas 186-187 — correcto: si `rowcount == 0` el objeto no cambió en DB y el caller lanza 400 (rollback); no hay lectura posterior que quede stale |
| Retorno estandarizado `return res.rowcount == 1` en ambos descuentos | ✅ | Líneas 167 y 188 — semántica de iter1 preservada (sin refresh ni alerta si no descontó) |
| Métodos no atómicos NO modificados | ✅ | Diff `532958e → a76d656` solo toca los 4 métodos atómicos y docstrings |
| Sin archivos fuera de alcance | ✅ | `git show --name-only a76d656`: solo `stock.py`, `test_stock_atomico.py`, reporte. Working tree sin commitear intacto |
| Test de regresión robusto | ✅ | Captura el statement real compilado con `postgresql.dialect()`, llama a los 4 métodos reales, asserta `round(`/`CAST(`/`AS NUMERIC` |
| Test de regresión falla con código de iter1 | ✅ | **Verificado empíricamente**: ejecutado contra worktree de `532958e` → `AssertionError: assert 'CAST(' in 'UPDATE productos SET cantidad=round(productos.cantidad - ...'` |
| Suite completa pasa | ✅ | `257 passed in 23.15s` (reporte: 23.05s — consistente) |
| SQL ANTES/DESPUÉS del reporte coincide con el código real | ✅ | El SQL ANTES del reporte es idéntico al compilado desde el worktree de iter1; el DESPUÉS es idéntico al compilado del código actual |
| Refresh condicional correcto para flujos crear_orden/cancelar_orden | ✅ | `_aplicar_stock_atomico` (crear_orden) y cancelar_orden no leen `cantidad`/`stock_trabajado` tras un `rowcount == 0`; el 400 dispara rollback. Sin riesgo de identity map stale |
| Impacto no contemplado | ✅ | Callers (`src/routers/ordenes.py` líneas 150, 158, 400, 403) no modificados; firmas sin cambios. Grafo de Graphify no cubre nodos de Kitchy (devuelve proyecto Medusa) — análisis manual de callers sin hallazgos |