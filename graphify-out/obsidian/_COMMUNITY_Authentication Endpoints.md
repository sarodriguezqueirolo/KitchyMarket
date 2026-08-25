---
type: community
members: 37
---

# Authentication Endpoints

**Members:** 37 nodes

## Members
- [[dot-validate_passwords_match()]] - code - src/schemas/schemas.py
- [[BaseModel]] - code
- [[Depends_1]] - code
- [[Genera un token JWT de corta duración para reseteo de contraseña. Usa…]] - rationale - src/services/auth.py
- [[Genera un token JWT de corta duración para verificación de email. Incluye…]] - rationale - src/services/auth.py
- [[ManagerRegisterRequest]] - code - src/schemas/schemas.py
- [[OAuth2PasswordRequestForm]] - code
- [[RecuperarPasswordRequest]] - code - src/schemas/schemas.py
- [[RefreshTokenRequest]] - code - src/routers/auth.py
- [[Request_1]] - code
- [[ResetPasswordRequest]] - code - src/schemas/schemas.py
- [[Reseteo de contraseña con token.]] - rationale - src/schemas/schemas.py
- [[Schema para el autoregistro de un manager.]] - rationale - src/schemas/schemas.py
- [[Schema para verificar el token de email.]] - rationale - src/schemas/schemas.py
- [[SessionDep_3]] - code
- [[Solicitud de recuperación de contraseña.]] - rationale - src/schemas/schemas.py
- [[Valida un token de reseteo de contraseña. Retorna el email si es válido, None…]] - rationale - src/services/auth.py
- [[Valida un token de verificación de email. Retorna el email si es válido, None…]] - rationale - src/services/auth.py
- [[VerificarEmailRequest]] - code - src/schemas/schemas.py
- [[create_reset_token()]] - code - src/services/auth.py
- [[create_verification_token()]] - code - src/services/auth.py
- [[generate_oauth_state()]] - code - src/services/security.py
- [[get_3]] - code
- [[get_me()]] - code - src/routers/auth.py
- [[google_callback()]] - code - src/routers/auth.py
- [[google_login()]] - code - src/routers/auth.py
- [[login()_1]] - code - src/routers/auth.py
- [[post_3]] - code
- [[recuperar_password()]] - code - src/routers/auth.py
- [[refresh_token()]] - code - src/routers/auth.py
- [[registrar_manager()]] - code - src/routers/auth.py
- [[reset_password()]] - code - src/routers/auth.py
- [[routersauth.py]] - code - src/routers/auth.py
- [[verificar_email()]] - code - src/routers/auth.py
- [[verify_google_token()]] - code - src/services/security.py
- [[verify_reset_token()]] - code - src/services/auth.py
- [[verify_verification_token()]] - code - src/services/auth.py

## Live Query (requires Dataview plugin)

```dataview
TABLE source_file, type FROM #community/Authentication_Endpoints
SORT file.name ASC
```

## Connections to other communities
- 12 edges to [[_COMMUNITY_Auth & Login Security]]
- 10 edges to [[_COMMUNITY_DB Schema & Seeds]]
- 9 edges to [[_COMMUNITY_Pydantic Schemas & DTOs]]
- 8 edges to [[_COMMUNITY_Token Lifecycle Tests]]
- 6 edges to [[_COMMUNITY_Token Refresh Tests]]
- 4 edges to [[_COMMUNITY_FastAPI App Bootstrap]]
- 3 edges to [[_COMMUNITY_Product & Order Management]]
- 2 edges to [[_COMMUNITY_Order & Dish Models]]
- 2 edges to [[_COMMUNITY_Alert & Email Service]]
- 1 edge to [[_COMMUNITY_Plato API Endpoints]]

## Top bridge nodes
- [[routersauth.py]] - degree 38, connects to 9 communities
- [[google_callback()]] - degree 9, connects to 4 communities
- [[login()_1]] - degree 9, connects to 3 communities
- [[create_verification_token()]] - degree 6, connects to 3 communities
- [[create_reset_token()]] - degree 6, connects to 3 communities