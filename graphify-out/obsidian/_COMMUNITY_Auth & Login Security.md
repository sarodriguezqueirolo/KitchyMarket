---
type: community
members: 30
---

# Auth & Login Security

**Members:** 30 nodes

## Members
- [[dot-__init__()]] - code - src/services/security.py
- [[dot-__init__()_1]] - code - src/services/security.py
- [[dot-is_allowed()]] - code - src/services/security.py
- [[dot-is_blocked()]] - code - src/services/security.py
- [[dot-record_failure()]] - code - src/services/security.py
- [[dot-reset()]] - code - src/services/security.py
- [[dot-reset()_1]] - code - src/services/security.py
- [[dot-reset_all()]] - code - src/services/security.py
- [[dot-reset_all()_1]] - code - src/services/security.py
- [[dot-test_bloquea_despues_de_max_intentos()]] - code - tests/unit/test_auth.py
- [[dot-test_clientes_independientes()]] - code - tests/unit/test_auth.py
- [[dot-test_emails_independientes()]] - code - tests/unit/test_auth.py
- [[dot-test_generate_and_verify_oauth_state()]] - code - tests/unit/test_auth.py
- [[dot-test_is_allowed_bajo_limite()]] - code - tests/unit/test_auth.py
- [[dot-test_is_allowed_excede_limite()]] - code - tests/unit/test_auth.py
- [[dot-test_reset_all()]] - code - tests/unit/test_auth.py
- [[dot-test_reset_limpia_intentos()]] - code - tests/unit/test_auth.py
- [[dot-test_verify_expired_state()]] - code - tests/unit/test_auth.py
- [[dot-test_verify_invalid_state()]] - code - tests/unit/test_auth.py
- [[LoginBlocker]] - code - src/services/security.py
- [[RateLimiter]] - code - src/services/security.py
- [[TestLoginBlocker]] - code - tests/unit/test_auth.py
- [[TestOAuthState]] - code - tests/unit/test_auth.py
- [[TestRateLimiter]] - code - tests/unit/test_auth.py
- [[datetime]] - code
- [[security.py]] - code - src/services/security.py
- [[servicesauth.py]] - code - src/services/auth.py
- [[test_auth_flows.py]] - code - tests/integration/test_auth_flows.py
- [[unittest_auth.py]] - code - tests/unit/test_auth.py
- [[verify_oauth_state()]] - code - src/services/security.py

## Live Query (requires Dataview plugin)

```dataview
TABLE source_file, type FROM #community/Auth__Login_Security
SORT file.name ASC
```

## Connections to other communities
- 15 edges to [[_COMMUNITY_DB Schema & Seeds]]
- 12 edges to [[_COMMUNITY_Authentication Endpoints]]
- 12 edges to [[_COMMUNITY_Token Lifecycle Tests]]
- 9 edges to [[_COMMUNITY_Token Refresh Tests]]
- 5 edges to [[_COMMUNITY_FastAPI App Bootstrap]]
- 5 edges to [[_COMMUNITY_Auth Integration Tests]]
- 3 edges to [[_COMMUNITY_Order & Dish Models]]
- 3 edges to [[_COMMUNITY_Payment & Subscription APIs]]
- 3 edges to [[_COMMUNITY_Product & Order Management]]
- 1 edge to [[_COMMUNITY_Pydantic Schemas & DTOs]]
- 1 edge to [[_COMMUNITY_Onboarding Integration Tests]]
- 1 edge to [[_COMMUNITY_Scheduler & Admin Alerts]]
- 1 edge to [[_COMMUNITY_Alert & Email Service]]
- 1 edge to [[_COMMUNITY_Middleware & Observability]]

## Top bridge nodes
- [[servicesauth.py]] - degree 25, connects to 6 communities
- [[datetime]] - degree 15, connects to 6 communities
- [[unittest_auth.py]] - degree 21, connects to 4 communities
- [[RateLimiter]] - degree 18, connects to 3 communities
- [[LoginBlocker]] - degree 18, connects to 3 communities