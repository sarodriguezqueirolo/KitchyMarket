---
type: community
members: 21
---

# Order Management Endpoints

**Members:** 21 nodes

## Members
- [[Carga el plato con sus ingredientes.]] - rationale - src/routers/ordenes.py
- [[Clasifica los ingredientes en dos acumuladores según usen producto bruto o…]] - rationale - src/routers/ordenes.py
- [[Depends_2]] - code
- [[Filtra órdenes según el rol del usuario autenticado.]] - rationale - src/routers/ordenes.py
- [[SessionDep_6]] - code
- [[Valida stock bruto Y trabajado antes de tocar nada.]] - rationale - src/routers/ordenes.py
- [[_aplicar_filtros_orden()]] - code - src/routers/ordenes.py
- [[_apply_owner_filter()]] - code - src/routers/ordenes.py
- [[_cargar_orden_completa()]] - code - src/routers/ordenes.py
- [[_obtener_plato()]] - code - src/routers/ordenes.py
- [[_procesar_ingredientes()]] - code - src/routers/ordenes.py
- [[_validar_stock()]] - code - src/routers/ordenes.py
- [[cancelar_orden()]] - code - src/routers/ordenes.py
- [[crear_orden()]] - code - src/routers/ordenes.py
- [[date]] - code
- [[get_7]] - code
- [[listar_ordenes()]] - code - src/routers/ordenes.py
- [[obtener_reportes()]] - code - src/routers/ordenes.py
- [[pagar_orden()]] - code - src/routers/ordenes.py
- [[patch_4]] - code
- [[post_5]] - code

## Live Query (requires Dataview plugin)

```dataview
TABLE source_file, type FROM #community/Order_Management_Endpoints
SORT file.name ASC
```

## Connections to other communities
- 14 edges to [[_COMMUNITY_Order & Dish Models]]
- 6 edges to [[_COMMUNITY_DB Schema & Seeds]]
- 5 edges to [[_COMMUNITY_Plato API Endpoints]]
- 3 edges to [[_COMMUNITY_Product & Order Management]]
- 2 edges to [[_COMMUNITY_Unit Conversion Utilities]]
- 2 edges to [[_COMMUNITY_Pydantic Schemas & DTOs]]

## Top bridge nodes
- [[crear_orden()]] - degree 14, connects to 5 communities
- [[cancelar_orden()]] - degree 11, connects to 5 communities
- [[obtener_reportes()]] - degree 9, connects to 4 communities
- [[listar_ordenes()]] - degree 9, connects to 3 communities
- [[pagar_orden()]] - degree 7, connects to 3 communities