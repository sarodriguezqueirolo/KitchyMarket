---
type: community
members: 9
---

# Alembic Migration Env

**Members:** 9 nodes

## Members
- [[Connection]] - code
- [[In this scenario we need to create an Engine and associate a connection with…]] - rationale - migrations/env.py
- [[Run migrations in 'offline' mode. This configures the context with just a URL…]] - rationale - migrations/env.py
- [[Run migrations in 'online' mode.]] - rationale - migrations/env.py
- [[do_run_migrations()]] - code - migrations/env.py
- [[env.py]] - code - migrations/env.py
- [[run_async_migrations()]] - code - migrations/env.py
- [[run_migrations_offline()]] - code - migrations/env.py
- [[run_migrations_online()]] - code - migrations/env.py

## Live Query (requires Dataview plugin)

```dataview
TABLE source_file, type FROM #community/Alembic_Migration_Env
SORT file.name ASC
```

## Connections to other communities
- 2 edges to [[_COMMUNITY_Order & Dish Models]]
- 1 edge to [[_COMMUNITY_FastAPI App Bootstrap]]

## Top bridge nodes
- [[env.py]] - degree 7, connects to 2 communities