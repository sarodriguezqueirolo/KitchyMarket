---
type: community
members: 13
---

# Token Refresh Tests

**Members:** 13 nodes

## Members
- [[dot-test_create_refresh_token()]] - code - tests/unit/test_auth.py
- [[dot-test_verify_access_token_rechaza_refresh()]] - code - tests/unit/test_auth.py
- [[dot-test_verify_access_token_valido()]] - code - tests/unit/test_auth.py
- [[dot-test_verify_refresh_token_invalido()]] - code - tests/unit/test_auth.py
- [[dot-test_verify_refresh_token_rechaza_access()]] - code - tests/unit/test_auth.py
- [[dot-test_verify_refresh_token_valido()]] - code - tests/unit/test_auth.py
- [[Decodifica y verifica que el token sea de type='access'. Retorna None si no es…]] - rationale - src/services/auth.py
- [[Decodifica y verifica que el token sea de type='refresh'. Retorna None si no es…]] - rationale - src/services/auth.py
- [[Genera un token JWT de larga duración (refresh). Incluye type='refresh' y exp…]] - rationale - src/services/auth.py
- [[TestRefreshTokens]] - code - tests/unit/test_auth.py
- [[create_refresh_token()]] - code - src/services/auth.py
- [[verify_access_token()]] - code - src/services/auth.py
- [[verify_refresh_token()]] - code - src/services/auth.py

## Live Query (requires Dataview plugin)

```dataview
TABLE source_file, type FROM #community/Token_Refresh_Tests
SORT file.name ASC
```

## Connections to other communities
- 9 edges to [[_COMMUNITY_Auth & Login Security]]
- 6 edges to [[_COMMUNITY_Authentication Endpoints]]
- 4 edges to [[_COMMUNITY_Token Lifecycle Tests]]
- 1 edge to [[_COMMUNITY_FastAPI App Bootstrap]]
- 1 edge to [[_COMMUNITY_Plato API Endpoints]]
- 1 edge to [[_COMMUNITY_Product & Order Management]]

## Top bridge nodes
- [[verify_access_token()]] - degree 8, connects to 4 communities
- [[create_refresh_token()]] - degree 11, connects to 3 communities
- [[verify_refresh_token()]] - degree 9, connects to 3 communities
- [[TestRefreshTokens]] - degree 9, connects to 1 community
- [[dot-test_verify_refresh_token_rechaza_access()]] - degree 3, connects to 1 community