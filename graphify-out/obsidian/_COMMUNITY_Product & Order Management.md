---
type: community
members: 60
---

# Product & Order Management

**Members:** 60 nodes

## Members
- [[dot-__init__()_2]] - code - tests/unit/test_stock.py
- [[dot-actualizar_stock()]] - code - src/services/stock.py
- [[dot-descontar_stock_trabajado()]] - code - src/services/stock.py
- [[dot-test_actualizar_stock_cero()]] - code - tests/unit/test_stock.py
- [[dot-test_actualizar_stock_negativo()]] - code - tests/unit/test_stock.py
- [[dot-test_actualizar_stock_positivo()]] - code - tests/unit/test_stock.py
- [[dot-test_actualizar_stock_razon_default()]] - code - tests/unit/test_stock.py
- [[dot-test_actualizar_stock_unidad_gramos()]] - code - tests/unit/test_stock.py
- [[dot-test_producto_inactivo()]] - code - tests/unit/test_stock.py
- [[dot-test_stock_bajo_cooldown_activo()]] - code - tests/unit/test_stock.py
- [[dot-test_stock_bajo_cooldown_expired()]] - code - tests/unit/test_stock.py
- [[dot-test_stock_bajo_sin_ultima_alerta()]] - code - tests/unit/test_stock.py
- [[dot-test_stock_igual_al_minimo()]] - code - tests/unit/test_stock.py
- [[dot-test_stock_ok()]] - code - tests/unit/test_stock.py
- [[dot-verificar_alerta_stock()]] - code - src/services/stock.py
- [[dot-verificar_alerta_stock_trabajado()]] - code - src/services/stock.py
- [[Actualiza los campos de un producto existente.]] - rationale - src/routers/productos.py
- [[AsyncSession_2]] - code
- [[Crea un nuevo producto en el inventario.]] - rationale - src/routers/productos.py
- [[CurrentUser_1]] - code
- [[DbSession_1]] - code
- [[Decimal]] - code
- [[Descuenta stock bruto Y trabajado.]] - rationale - src/routers/ordenes.py
- [[Descuenta stock del producto YA TRABAJADO (limpiopeladofileteado). Se llama…]] - rationale - src/services/stock.py
- [[Elimina físicamente un producto del inventario.]] - rationale - src/routers/productos.py
- [[Elimina un producto del inventario.]] - rationale - src/routers/productos.py
- [[Fuerza una verificación manual de alertas para pruebas.]] - rationale - src/routers/productos.py
- [[MockProducto]] - code - tests/unit/test_stock.py
- [[Modifica el stock de un producto y verifica si se debe disparar una alerta.…]] - rationale - src/services/stock.py
- [[Query_1]] - code
- [[Retorna todos los productos del inventario.]] - rationale - src/routers/productos.py
- [[Retorna un producto por su ID.]] - rationale - src/routers/productos.py
- [[Servicio para gestionar el stock de productos. Responsabilidades - Actualizar…]] - rationale - src/services/stock.py
- [[Stock == reposicion debe disparar alerta (o no, según tu lógica)]] - rationale - tests/unit/test_stock.py
- [[StockService]] - code - src/services/stock.py
- [[TestActualizarStock]] - code - tests/unit/test_stock.py
- [[TestVerificarAlertaStock]] - code - tests/unit/test_stock.py
- [[Verifica si el stock está por debajo del mínimo y marca la alerta. Este método…]] - rationale - src/services/stock.py
- [[Verifica si el stock trabajado bajó del mínimo configurado. Misma lógica de…]] - rationale - src/services/stock.py
- [[_aplicar_stock()]] - code - src/routers/ordenes.py
- [[actualizar_producto()]] - code - src/routers/productos.py
- [[asyncio_5]] - code
- [[crear_producto()]] - code - src/routers/productos.py
- [[delete_4]] - code
- [[eliminar_producto()]] - code - src/routers/productos.py
- [[eliminar_producto_fisico()]] - code - src/routers/productos.py
- [[expired_delta()]] - code - tests/unit/conftest.py
- [[fixture_2]] - code
- [[get_10]] - code
- [[listar_productos()]] - code - src/routers/productos.py
- [[mock_config()]] - code - tests/unit/conftest.py
- [[mock_secret_key()]] - code - tests/unit/conftest.py
- [[obtener_producto()]] - code - src/routers/productos.py
- [[patch_6]] - code
- [[post_8]] - code
- [[probar_alertas()]] - code - src/routers/productos.py
- [[sample_password()]] - code - tests/unit/conftest.py
- [[test_stock.py]] - code - tests/unit/test_stock.py
- [[timedelta]] - code
- [[unitconftest.py]] - code - tests/unit/conftest.py

## Live Query (requires Dataview plugin)

```dataview
TABLE source_file, type FROM #community/Product__Order_Management
SORT file.name ASC
```

## Connections to other communities
- 12 edges to [[_COMMUNITY_Order & Dish Models]]
- 8 edges to [[_COMMUNITY_FastAPI App Bootstrap]]
- 3 edges to [[_COMMUNITY_Order Management Endpoints]]
- 3 edges to [[_COMMUNITY_Unit Conversion Utilities]]
- 3 edges to [[_COMMUNITY_Authentication Endpoints]]
- 3 edges to [[_COMMUNITY_Auth & Login Security]]
- 2 edges to [[_COMMUNITY_Payment & Subscription APIs]]
- 2 edges to [[_COMMUNITY_Pydantic Schemas & DTOs]]
- 2 edges to [[_COMMUNITY_Token Lifecycle Tests]]
- 1 edge to [[_COMMUNITY_Scheduler & Admin Alerts]]
- 1 edge to [[_COMMUNITY_Token Refresh Tests]]

## Top bridge nodes
- [[timedelta]] - degree 13, connects to 5 communities
- [[crear_producto()]] - degree 9, connects to 4 communities
- [[dot-actualizar_stock()]] - degree 15, connects to 3 communities
- [[actualizar_producto()]] - degree 9, connects to 3 communities
- [[StockService]] - degree 14, connects to 2 communities