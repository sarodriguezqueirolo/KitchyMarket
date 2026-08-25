---
type: community
members: 8
---

# Manager Alert Config

**Members:** 8 nodes

## Members
- [[Actualiza la configuración de alertas del manager autenticado.]] - rationale - src/routers/manager_alertas.py
- [[CurrentUser]] - code
- [[DbSession]] - code
- [[Retorna la configuración de alertas del manager autenticado.]] - rationale - src/routers/manager_alertas.py
- [[actualizar_config_alertas()]] - code - src/routers/manager_alertas.py
- [[get_4]] - code
- [[obtener_config_alertas()]] - code - src/routers/manager_alertas.py
- [[patch_2]] - code

## Live Query (requires Dataview plugin)

```dataview
TABLE source_file, type FROM #community/Manager_Alert_Config
SORT file.name ASC
```

## Connections to other communities
- 2 edges to [[_COMMUNITY_FastAPI App Bootstrap]]
- 1 edge to [[_COMMUNITY_Pydantic Schemas & DTOs]]

## Top bridge nodes
- [[actualizar_config_alertas()]] - degree 6, connects to 2 communities
- [[obtener_config_alertas()]] - degree 4, connects to 1 community