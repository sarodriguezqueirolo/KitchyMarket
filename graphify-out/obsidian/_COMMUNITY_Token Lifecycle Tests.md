---
type: community
members: 16
---

# Token Lifecycle Tests

**Members:** 16 nodes

## Members
- [[dot-test_create_access_token()]] - code - tests/unit/test_auth.py
- [[dot-test_create_access_token_con_sub()]] - code - tests/unit/test_auth.py
- [[dot-test_create_access_token_exp_futuro()]] - code - tests/unit/test_auth.py
- [[dot-test_decode_token_empty_string()]] - code - tests/unit/test_auth.py
- [[dot-test_decode_token_expirado()]] - code - tests/unit/test_auth.py
- [[dot-test_decode_token_firma_invalida()]] - code - tests/unit/test_auth.py
- [[dot-test_decode_token_invalido()]] - code - tests/unit/test_auth.py
- [[dot-test_decode_token_valido()]] - code - tests/unit/test_auth.py
- [[dot-test_token_expirado_rechazado()]] - code - tests/integration/test_auth_flows.py
- [[Genera un token JWT firmado de tipo access. Incluye los datos del usuario…]] - rationale - src/services/auth.py
- [[TestCreateAccessToken]] - code - tests/unit/test_auth.py
- [[TestDecodeToken]] - code - tests/unit/test_auth.py
- [[TestTokenCicloVida]] - code - tests/integration/test_auth_flows.py
- [[Verifica y decodifica un token JWT. Si el token es inválido o ha expirado,…]] - rationale - src/services/auth.py
- [[create_access_token()]] - code - src/services/auth.py
- [[decode_token()]] - code - src/services/auth.py

## Live Query (requires Dataview plugin)

```dataview
TABLE source_file, type FROM #community/Token_Lifecycle_Tests
SORT file.name ASC
```

## Connections to other communities
- 12 edges to [[_COMMUNITY_Auth & Login Security]]
- 8 edges to [[_COMMUNITY_Authentication Endpoints]]
- 4 edges to [[_COMMUNITY_Token Refresh Tests]]
- 2 edges to [[_COMMUNITY_Product & Order Management]]
- 1 edge to [[_COMMUNITY_Auth Integration Tests]]

## Top bridge nodes
- [[create_access_token()]] - degree 19, connects to 4 communities
- [[decode_token()]] - degree 14, connects to 3 communities
- [[dot-test_token_expirado_rechazado()]] - degree 4, connects to 2 communities
- [[TestDecodeToken]] - degree 8, connects to 1 community
- [[TestCreateAccessToken]] - degree 6, connects to 1 community