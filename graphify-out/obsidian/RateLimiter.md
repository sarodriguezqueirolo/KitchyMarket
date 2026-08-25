---
source_file: "src/services/security.py"
type: "code"
community: "Auth & Login Security"
location: "L12"
tags:
  - graphify/code
  - graphify/EXTRACTED
  - community/Auth__Login_Security
---

# RateLimiter

## Connections
- [[dot-__init__()]] - `method` [EXTRACTED]
- [[dot-is_allowed()]] - `method` [EXTRACTED]
- [[dot-reset()]] - `method` [EXTRACTED]
- [[dot-reset_all()]] - `method` [EXTRACTED]
- [[dot-test_clientes_independientes()]] - `calls` [EXTRACTED]
- [[dot-test_is_allowed_bajo_limite()]] - `calls` [EXTRACTED]
- [[dot-test_is_allowed_excede_limite()]] - `calls` [EXTRACTED]
- [[dot-test_reset_all()]] - `calls` [EXTRACTED]
- [[TestCreateAccessToken]] - `uses` [INFERRED]
- [[TestDecodeToken]] - `uses` [INFERRED]
- [[TestHashPassword]] - `uses` [INFERRED]
- [[TestLoginBlocker]] - `uses` [INFERRED]
- [[TestOAuthState]] - `uses` [INFERRED]
- [[TestRateLimiter]] - `uses` [INFERRED]
- [[TestRefreshTokens]] - `uses` [INFERRED]
- [[TestVerifyPassword]] - `uses` [INFERRED]
- [[security.py]] - `contains` [EXTRACTED]
- [[unittest_auth.py]] - `imports` [EXTRACTED]

#graphify/code #graphify/EXTRACTED #community/Auth__Login_Security