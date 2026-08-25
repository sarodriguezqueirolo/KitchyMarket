---
type: community
members: 4
---

# Plato Output Schemas

**Members:** 4 nodes

## Members
- [[Extiende PlatoOut para incluir la receta completa.]] - rationale - src/schemas/schemas.py
- [[PlatoOut]] - code - src/schemas/schemas.py
- [[PlatoRelacionesOut]] - code - src/schemas/schemas.py
- [[Representación básica de un plato para respuestas simples.]] - rationale - src/schemas/schemas.py

## Live Query (requires Dataview plugin)

```dataview
TABLE source_file, type FROM #community/Plato_Output_Schemas
SORT file.name ASC
```

## Connections to other communities
- 3 edges to [[_COMMUNITY_Pydantic Schemas & DTOs]]
- 2 edges to [[_COMMUNITY_FastAPI App Bootstrap]]

## Top bridge nodes
- [[PlatoOut]] - degree 5, connects to 2 communities
- [[PlatoRelacionesOut]] - degree 4, connects to 2 communities