---
source_file: "src/services/stock.py"
type: "code"
community: "Product & Order Management"
location: "L57"
tags:
  - graphify/code
  - graphify/EXTRACTED
  - community/Product__Order_Management
---

# .verificar_alerta_stock()

## Connections
- [[dot-actualizar_stock()]] - `calls` [EXTRACTED]
- [[dot-test_producto_inactivo()]] - `calls` [EXTRACTED]
- [[dot-test_stock_bajo_cooldown_activo()]] - `calls` [EXTRACTED]
- [[dot-test_stock_bajo_cooldown_expired()]] - `calls` [EXTRACTED]
- [[dot-test_stock_bajo_sin_ultima_alerta()]] - `calls` [EXTRACTED]
- [[dot-test_stock_igual_al_minimo()]] - `calls` [EXTRACTED]
- [[dot-test_stock_ok()]] - `calls` [EXTRACTED]
- [[AsyncSession_2]] - `references` [EXTRACTED]
- [[Producto]] - `references` [EXTRACTED]
- [[StockService]] - `method` [EXTRACTED]
- [[Verifica si el stock está por debajo del mínimo y marca la alerta. Este método…]] - `rationale_for` [EXTRACTED]
- [[actualizar_producto()]] - `calls` [EXTRACTED]
- [[crear_producto()]] - `calls` [EXTRACTED]
- [[timedelta]] - `calls` [INFERRED]

#graphify/code #graphify/EXTRACTED #community/Product__Order_Management