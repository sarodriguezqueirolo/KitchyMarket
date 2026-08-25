---
type: community
members: 12
---

# Onboarding Integration Tests

**Members:** 12 nodes

## Members
- [[Vacía las tablas de conteo para que el test sea determinista (BD compartida…]] - rationale - tests/integration/test_onboarding.py
- [[asyncio_2]] - code
- [[crear_usuario()]] - code - tests/integration/test_onboarding.py
- [[get_token()]] - code - tests/integration/test_onboarding.py
- [[limpiar_datos()]] - code - tests/integration/test_onboarding.py
- [[test_estado_onboarding_cajero_denegado()]] - code - tests/integration/test_onboarding.py
- [[test_estado_onboarding_con_datos()]] - code - tests/integration/test_onboarding.py
- [[test_estado_onboarding_manager()]] - code - tests/integration/test_onboarding.py
- [[test_estado_onboarding_sin_token()]] - code - tests/integration/test_onboarding.py
- [[test_estado_onboarding_solo_producto()]] - code - tests/integration/test_onboarding.py
- [[test_estado_onboarding_vacio()]] - code - tests/integration/test_onboarding.py
- [[test_onboarding.py]] - code - tests/integration/test_onboarding.py

## Live Query (requires Dataview plugin)

```dataview
TABLE source_file, type FROM #community/Onboarding_Integration_Tests
SORT file.name ASC
```

## Connections to other communities
- 11 edges to [[_COMMUNITY_Order & Dish Models]]
- 4 edges to [[_COMMUNITY_DB Schema & Seeds]]
- 1 edge to [[_COMMUNITY_Auth & Login Security]]

## Top bridge nodes
- [[test_onboarding.py]] - degree 19, connects to 3 communities
- [[crear_usuario()]] - degree 8, connects to 1 community
- [[test_estado_onboarding_con_datos()]] - degree 8, connects to 1 community
- [[test_estado_onboarding_solo_producto()]] - degree 6, connects to 1 community