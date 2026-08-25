---
type: community
members: 37
---

# Rendimiento Unit Tests

**Members:** 37 nodes

## Members
- [[dot-test_acumulacion_stock_trabajado()]] - code - tests/unit/test_rendimientos.py
- [[dot-test_cantidad_trabajada_100_porciento()]] - code - tests/unit/test_rendimientos.py
- [[dot-test_cantidad_trabajada_50_porciento()]] - code - tests/unit/test_rendimientos.py
- [[dot-test_cantidad_trabajada_75_porciento()]] - code - tests/unit/test_rendimientos.py
- [[dot-test_cantidad_trabajada_precision_decimal()]] - code - tests/unit/test_rendimientos.py
- [[dot-test_descartar_no_modifica_stock()]] - code - tests/unit/test_rendimientos.py
- [[dot-test_descuento_stock_bruto()]] - code - tests/unit/test_rendimientos.py
- [[dot-test_reconvertir_100_porciento()]] - code - tests/unit/test_rendimientos.py
- [[dot-test_reconvertir_devuelve_bruto_correcto()]] - code - tests/unit/test_rendimientos.py
- [[dot-test_reconvertir_suma_al_producto()]] - code - tests/unit/test_rendimientos.py
- [[dot-test_reconvertir_vs_reponer_diferencia()]] - code - tests/unit/test_rendimientos.py
- [[dot-test_reponer_devuelve_valor_directo()]] - code - tests/unit/test_rendimientos.py
- [[dot-test_reponer_suma_al_producto()]] - code - tests/unit/test_rendimientos.py
- [[dot-test_stock_exacto_permitido()]] - code - tests/unit/test_rendimientos.py
- [[dot-test_stock_insuficiente_detectado()]] - code - tests/unit/test_rendimientos.py
- [[dot-test_stock_suficiente_permitido()]] - code - tests/unit/test_rendimientos.py
- [[10kg al 50% → 5kg trabajados]] - rationale - tests/unit/test_rendimientos.py
- [[4kg brutos al 75% → 3kg trabajados]] - rationale - tests/unit/test_rendimientos.py
- [[Al 100% reconvertir devuelve exactamente el mismo valor]] - rationale - tests/unit/test_rendimientos.py
- [[El stock bruto aumenta con el valor directo en modo reponer]] - rationale - tests/unit/test_rendimientos.py
- [[El stock bruto aumenta correctamente tras reconvertir]] - rationale - tests/unit/test_rendimientos.py
- [[El stock bruto se descuenta correctamente tras procesar]] - rationale - tests/unit/test_rendimientos.py
- [[El stock trabajado se acumula correctamente]] - rationale - tests/unit/test_rendimientos.py
- [[No se puede procesar más de lo disponible]] - rationale - tests/unit/test_rendimientos.py
- [[Procesar exactamente lo disponible debe ser válido]] - rationale - tests/unit/test_rendimientos.py
- [[Procesar menos de lo disponible debe ser válido]] - rationale - tests/unit/test_rendimientos.py
- [[Sin merma 5kg al 100% → 5kg trabajados]] - rationale - tests/unit/test_rendimientos.py
- [[TestCalculoProcesado]] - code - tests/unit/test_rendimientos.py
- [[TestModosEliminacion]] - code - tests/unit/test_rendimientos.py
- [[TestStockInsuficiente]] - code - tests/unit/test_rendimientos.py
- [[Verifica precisión con porcentajes irregulares]] - rationale - tests/unit/test_rendimientos.py
- [[descartar el stock del producto no cambia]] - rationale - tests/unit/test_rendimientos.py
- [[make_rendimiento()]] - code - tests/unit/test_rendimientos.py
- [[reconvertir siempre devuelve más bruto que reponer cuando porcentaje  1]] - rationale - tests/unit/test_rendimientos.py
- [[reconvertir stock_trabajado  porcentaje = cantidad bruta original]] - rationale - tests/unit/test_rendimientos.py
- [[reponer devuelve stock_trabajado tal cual, sin matemática inversa]] - rationale - tests/unit/test_rendimientos.py
- [[test_rendimientos.py]] - code - tests/unit/test_rendimientos.py

## Live Query (requires Dataview plugin)

```dataview
TABLE source_file, type FROM #community/Rendimiento_Unit_Tests
SORT file.name ASC
```
