---
type: community
members: 13
---

# Middleware & Observability

**Members:** 13 nodes

## Members
- [[Fixture que provee un cliente HTTP asíncrono para los tests.]] - rationale - tests/integration/conftest.py
- [[Fixture que provee una sesión de base de datos limpia para cada test.]] - rationale - tests/integration/conftest.py
- [[Mockea el scheduler para que no arranque durante los tests.]] - rationale - tests/integration/conftest.py
- [[Request]] - code
- [[client()]] - code - tests/integration/conftest.py
- [[db_session()]] - code - tests/integration/conftest.py
- [[fixture]] - code
- [[get_client_ip()]] - code - src/services/security.py
- [[middleware]] - code
- [[mock_scheduler()]] - code - tests/integration/conftest.py
- [[observability_middleware()]] - code - main.py
- [[rate_limit_middleware()]] - code - main.py
- [[reset_security()]] - code - tests/integration/conftest.py

## Live Query (requires Dataview plugin)

```dataview
TABLE source_file, type FROM #community/Middleware__Observability
SORT file.name ASC
```

## Connections to other communities
- 7 edges to [[_COMMUNITY_FastAPI App Bootstrap]]
- 2 edges to [[_COMMUNITY_DB Schema & Seeds]]
- 1 edge to [[_COMMUNITY_Auth & Login Security]]

## Top bridge nodes
- [[get_client_ip()]] - degree 5, connects to 2 communities
- [[fixture]] - degree 6, connects to 1 community
- [[observability_middleware()]] - degree 4, connects to 1 community
- [[rate_limit_middleware()]] - degree 4, connects to 1 community
- [[client()]] - degree 4, connects to 1 community