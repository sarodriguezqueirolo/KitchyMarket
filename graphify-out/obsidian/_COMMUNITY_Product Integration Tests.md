---
type: community
members: 5
---

# Product Integration Tests

**Members:** 5 nodes

## Members
- [[Verifica creación de producto usando el fixture auth_headers.]] - rationale - tests/integration/test_productos.py
- [[Verifica que no se puede acceder sin token.]] - rationale - tests/integration/test_productos.py
- [[asyncio_3]] - code
- [[test_crear_producto_autorizado()]] - code - tests/integration/test_productos.py
- [[test_listar_productos_no_autorizado()]] - code - tests/integration/test_productos.py

## Live Query (requires Dataview plugin)

```dataview
TABLE source_file, type FROM #community/Product_Integration_Tests
SORT file.name ASC
```

## Connections to other communities
- 3 edges to [[_COMMUNITY_Order & Dish Models]]

## Top bridge nodes
- [[asyncio_3]] - degree 3, connects to 1 community
- [[test_listar_productos_no_autorizado()]] - degree 3, connects to 1 community
- [[test_crear_producto_autorizado()]] - degree 3, connects to 1 community