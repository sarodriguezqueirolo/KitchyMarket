---
type: community
members: 89
---

# DB Schema & Seeds

**Members:** 89 nodes

## Members
- [[dot-__repr__()_6]] - code - src/db/models.py
- [[dot-__repr__()_8]] - code - src/db/models.py
- [[dot-es_oauth()]] - code - src/db/models.py
- [[dot-test_asignar_plan()]] - code - tests/integration/test_usuarios.py
- [[dot-test_crear_cajero_exitoso()]] - code - tests/integration/test_usuarios.py
- [[dot-test_crear_cajero_limite_alcanzado()]] - code - tests/integration/test_usuarios.py
- [[dot-test_crear_manager_exitoso()]] - code - tests/integration/test_usuarios.py
- [[dot-test_crear_manager_sin_permisos()]] - code - tests/integration/test_usuarios.py
- [[dot-test_hash_password_formato_bytes_decode()]] - code - tests/unit/test_auth.py
- [[dot-test_hash_password_longitud_bcrypt()]] - code - tests/unit/test_auth.py
- [[dot-test_hash_password_no_igual()]] - code - tests/unit/test_auth.py
- [[dot-test_hash_password_salt_unico()]] - code - tests/unit/test_auth.py
- [[dot-test_listar_mis_cajeros()]] - code - tests/integration/test_usuarios.py
- [[dot-test_listar_usuarios()]] - code - tests/integration/test_usuarios.py
- [[dot-test_verify_password_correcto()]] - code - tests/unit/test_auth.py
- [[dot-test_verify_password_empty()]] - code - tests/unit/test_auth.py
- [[dot-test_verify_password_hash_real_no_placeholder()]] - code - tests/unit/test_auth.py
- [[dot-test_verify_password_incorrecto()]] - code - tests/unit/test_auth.py
- [[dot-test_verify_password_solo_hash_cuenta()]] - code - tests/unit/test_auth.py
- [[AdminDep_2]] - code
- [[Al eliminar con modo=reconvertir, el stock bruto se repone correctamente.]] - rationale - tests/integration/test_rendimiento.py
- [[Al eliminar con modo=reponer, se suma el stock_trabajado directamente.]] - rationale - tests/integration/test_rendimiento.py
- [[Compara una contraseña en texto plano con un hash de la base de datos. Devuelve…]] - rationale - src/services/auth.py
- [[Edita email yo contraseña de un manager.]] - rationale - src/routers/admin_usuarios.py
- [[Elimina físicamente un manager y TODOS sus datos plato_ingredientes →…]] - rationale - src/routers/admin_usuarios.py
- [[Eliminar un rendimiento que no existe devuelve 404.]] - rationale - tests/integration/test_rendimiento.py
- [[Fixture que crea un usuario de prueba (si no existe) y devuelve las cabeceras…]] - rationale - tests/integration/conftest.py
- [[Inicializa la base de datos de tests (crea todas las tablas).]] - rationale - tests/integration/conftest.py
- [[Manager no puede eliminar rendimiento de otro manager.]] - rationale - tests/integration/test_rendimiento.py
- [[Plan]] - code - src/db/models.py
- [[Retorna estructura jerárquica managers con sus cajeros. Incluye cajeros…]] - rationale - src/routers/admin_usuarios.py
- [[SessionDep_2]] - code
- [[TestAdminPlan]] - code - tests/integration/test_usuarios.py
- [[TestAdminUsuarios]] - code - tests/integration/test_usuarios.py
- [[TestHashPassword]] - code - tests/unit/test_auth.py
- [[TestManagerUsuarios]] - code - tests/integration/test_usuarios.py
- [[TestVerifyPassword]] - code - tests/unit/test_auth.py
- [[Toma una contraseña en texto plano y devuelve su versión hasheada. Se utiliza…]] - rationale - src/services/auth.py
- [[Usuario]] - code - src/db/models.py
- [[activar_usuario()]] - code - src/routers/admin_usuarios.py
- [[admin_headers()]] - code - tests/integration/test_usuarios.py
- [[admin_usuarios.py]] - code - src/routers/admin_usuarios.py
- [[asignar_plan()]] - code - src/routers/admin_usuarios.py
- [[asyncio]] - code
- [[asyncio_4]] - code
- [[auth_headers()]] - code - tests/integration/conftest.py
- [[crear_manager()]] - code - src/routers/admin_usuarios.py
- [[delete_1]] - code
- [[desactivar_usuario()]] - code - src/routers/admin_usuarios.py
- [[editar_manager()]] - code - src/routers/admin_usuarios.py
- [[eliminar_manager()]] - code - src/routers/admin_usuarios.py
- [[fixture_1]] - code
- [[get_2]] - code
- [[get_token()_1]] - code - tests/integration/test_rendimiento.py
- [[get_token()_2]] - code - tests/integration/test_usuarios.py
- [[hash_password()]] - code - src/services/auth.py
- [[init_test_db()]] - code - tests/integration/conftest.py
- [[integrationtest_auth.py]] - code - tests/integration/test_auth.py
- [[integrationtest_usuarios.py]] - code - tests/integration/test_usuarios.py
- [[listar_planes()]] - code - src/routers/admin_usuarios.py
- [[listar_usuarios()]] - code - src/routers/admin_usuarios.py
- [[listar_usuarios_arbol()]] - code - src/routers/admin_usuarios.py
- [[manager_with_plan()]] - code - tests/integration/test_usuarios.py
- [[patch_1]] - code
- [[post_2]] - code
- [[seed()]] - code - migrations/seeds.py
- [[seeds.py]] - code - migrations/seeds.py
- [[test_auto_link_oauth_por_email()]] - code - tests/integration/test_auth.py
- [[test_crear_rendimiento_exitoso()]] - code - tests/integration/test_rendimiento.py
- [[test_crear_rendimiento_producto_ajeno()]] - code - tests/integration/test_rendimiento.py
- [[test_eliminar_rendimiento_ajeno()]] - code - tests/integration/test_rendimiento.py
- [[test_eliminar_rendimiento_exitoso()]] - code - tests/integration/test_rendimiento.py
- [[test_eliminar_rendimiento_modo_reconvertir()]] - code - tests/integration/test_rendimiento.py
- [[test_eliminar_rendimiento_modo_reponer()]] - code - tests/integration/test_rendimiento.py
- [[test_eliminar_rendimiento_no_existente()]] - code - tests/integration/test_rendimiento.py
- [[test_login_invalid_password()]] - code - tests/integration/test_auth.py
- [[test_login_rate_limited()]] - code - tests/integration/test_auth.py
- [[test_login_retorna_refresh_token()]] - code - tests/integration/test_auth.py
- [[test_login_success()]] - code - tests/integration/test_auth.py
- [[test_login_user_not_found()]] - code - tests/integration/test_auth.py
- [[test_login_usuario_bloqueado()]] - code - tests/integration/test_auth.py
- [[test_oauth_user_cannot_password_login()]] - code - tests/integration/test_auth.py
- [[test_procesar_stock_exitoso()]] - code - tests/integration/test_rendimiento.py
- [[test_procesar_stock_insuficiente()]] - code - tests/integration/test_rendimiento.py
- [[test_recuperar_password_oauth_skips_email()]] - code - tests/integration/test_auth.py
- [[test_refresh_endpoint()]] - code - tests/integration/test_auth.py
- [[test_refresh_endpoint_invalid_token()]] - code - tests/integration/test_auth.py
- [[test_rendimiento.py]] - code - tests/integration/test_rendimiento.py
- [[verify_password()]] - code - src/services/auth.py

## Live Query (requires Dataview plugin)

```dataview
TABLE source_file, type FROM #community/DB_Schema__Seeds
SORT file.name ASC
```

## Connections to other communities
- 32 edges to [[_COMMUNITY_Order & Dish Models]]
- 15 edges to [[_COMMUNITY_Auth & Login Security]]
- 14 edges to [[_COMMUNITY_FastAPI App Bootstrap]]
- 10 edges to [[_COMMUNITY_Authentication Endpoints]]
- 9 edges to [[_COMMUNITY_Admin Cajero CRUD]]
- 9 edges to [[_COMMUNITY_Pydantic Schemas & DTOs]]
- 7 edges to [[_COMMUNITY_Plato API Endpoints]]
- 6 edges to [[_COMMUNITY_Order Management Endpoints]]
- 5 edges to [[_COMMUNITY_Payment & Subscription APIs]]
- 4 edges to [[_COMMUNITY_Onboarding Integration Tests]]
- 2 edges to [[_COMMUNITY_Rendimiento API Endpoints]]
- 2 edges to [[_COMMUNITY_Middleware & Observability]]
- 1 edge to [[_COMMUNITY_Stripe Plan Sync]]
- 1 edge to [[_COMMUNITY_Scheduler & Admin Alerts]]
- 1 edge to [[_COMMUNITY_Order Model Unit Tests]]
- 1 edge to [[_COMMUNITY_Product Model Unit Tests]]
- 1 edge to [[_COMMUNITY_User Model Unit Tests]]

## Top bridge nodes
- [[Usuario]] - degree 86, connects to 13 communities
- [[hash_password()]] - degree 51, connects to 5 communities
- [[admin_usuarios.py]] - degree 30, connects to 5 communities
- [[Plan]] - degree 14, connects to 3 communities
- [[seeds.py]] - degree 7, connects to 3 communities