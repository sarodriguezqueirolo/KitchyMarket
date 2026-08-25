---
type: community
members: 71
---

# Admin Cajero CRUD

**Members:** 71 nodes

## Members
- [[Actualiza campos editables de un cajero. grupo_id=0 significa quitar el grupo…]] - rationale - src/services/usuarios.py
- [[Actualización parcial de un cajero. Todos los campos son opcionales.]] - rationale - src/schemas/schemas.py
- [[AdminDep_1]] - code
- [[AsyncSession_3]] - code
- [[Cajero con manager_id que no existe en BD → 403]] - rationale - tests/unit/test_usuarios.py
- [[Cajero cuyo manager está inactivo → 403.]] - rationale - tests/unit/test_usuarios.py
- [[Cajero sin manager en BD → 403.]] - rationale - tests/unit/test_usuarios.py
- [[CajeroUpdate]] - code - src/schemas/schemas.py
- [[Crea un cajero desde admin para un manager específico. Validaciones en orden…]] - rationale - src/routers/admin_cajeros.py
- [[Crea un cajero verificando email único. Retorna el usuario con grupo eager-…]] - rationale - src/services/usuarios.py
- [[Edita un cajero de un manager específico.]] - rationale - src/routers/admin_cajeros.py
- [[Edita un cajero del manager autenticado.]] - rationale - src/routers/manager_usuarios.py
- [[Elimina físicamente un cajero del manager autenticado.]] - rationale - src/routers/manager_usuarios.py
- [[Elimina físicamente un cajero. Lanza 404 si no existe.]] - rationale - src/services/usuarios.py
- [[Elimina físicamente un cajero. Sus órdenes históricas se conservan.]] - rationale - src/routers/admin_cajeros.py
- [[Elimina un cajero directamente por su ID sin requerir manager_id. Útil para…]] - rationale - src/routers/admin_cajeros.py
- [[ManagerDep]] - code
- [[Retorna el resumen de cajeros para un manager específico. Usado tanto por admin…]] - rationale - src/services/usuarios.py
- [[Retorna la lista de cajeros de un manager específico. Usado para carga lazy…]] - rationale - src/routers/admin_cajeros.py
- [[Retorna lista de todos los managers con su resumen de cajeros. No incluye la…]] - rationale - src/routers/admin_cajeros.py
- [[SessionDep_1]] - code
- [[SessionDep_4]] - code
- [[Un usuario activo no lanza excepción.]] - rationale - tests/unit/test_usuarios.py
- [[Un usuario inactivo debe recibir 403.]] - rationale - tests/unit/test_usuarios.py
- [[Usuario reactivado puede acceder sin problema]] - rationale - tests/unit/test_usuarios.py
- [[Valida que el usuario pueda acceder al sistema. Lanza HTTPException 403 si el…]] - rationale - src/services/usuarios.py
- [[Valida si el manager puede crear un nuevo cajero basándose en su plan. Lanza…]] - rationale - src/services/usuarios.py
- [[admin_cajeros.py]] - code - src/routers/admin_cajeros.py
- [[asyncio_6]] - code
- [[cajeros_resumen()]] - code - src/routers/manager_usuarios.py
- [[crear_cajero()]] - code - src/routers/manager_usuarios.py
- [[crear_cajero_admin()]] - code - src/routers/admin_cajeros.py
- [[create_cajero()]] - code - src/services/usuarios.py
- [[delete]] - code
- [[delete_2]] - code
- [[delete_cajero()]] - code - src/services/usuarios.py
- [[editar_cajero()]] - code - src/routers/manager_usuarios.py
- [[editar_cajero_admin()]] - code - src/routers/admin_cajeros.py
- [[eliminar_cajero()]] - code - src/routers/manager_usuarios.py
- [[eliminar_cajero_admin()]] - code - src/routers/admin_cajeros.py
- [[eliminar_cajero_directo()]] - code - src/routers/admin_cajeros.py
- [[get_1]] - code
- [[get_5]] - code
- [[get_cajero_resumen()]] - code - src/services/usuarios.py
- [[listar_cajeros_de_manager()]] - code - src/routers/admin_cajeros.py
- [[listar_mis_cajeros()]] - code - src/routers/manager_usuarios.py
- [[make_manager()_1]] - code - tests/unit/test_usuarios.py
- [[make_plan()]] - code - tests/unit/test_usuarios.py
- [[make_user()]] - code - tests/unit/test_usuarios.py
- [[manager_usuarios.py]] - code - src/routers/manager_usuarios.py
- [[mi_plan()]] - code - src/routers/manager_usuarios.py
- [[patch]] - code
- [[patch_3]] - code
- [[post_1]] - code
- [[post_4]] - code
- [[puede_crear_cajero()]] - code - src/services/usuarios.py
- [[resumen_cajeros()]] - code - src/routers/admin_cajeros.py
- [[test_cajero_con_manager_desactivado()]] - code - tests/unit/test_usuarios.py
- [[test_cajero_sin_manager()]] - code - tests/unit/test_usuarios.py
- [[test_manager_con_limite_excedido_no_puede_crear()]] - code - tests/unit/test_usuarios.py
- [[test_manager_free_puede_crear_cajero()]] - code - tests/unit/test_usuarios.py
- [[test_manager_no_existe()]] - code - tests/unit/test_usuarios.py
- [[test_manager_puede_crear_otro_cajero_si_no_alcanzo_el_limite()]] - code - tests/unit/test_usuarios.py
- [[test_reactivacion_correcta()]] - code - tests/unit/test_usuarios.py
- [[test_usuario_activo_pasa()]] - code - tests/unit/test_usuarios.py
- [[test_usuario_desactivado_bloqueado()]] - code - tests/unit/test_usuarios.py
- [[toggle_activo()]] - code - src/routers/manager_usuarios.py
- [[unittest_usuarios.py]] - code - tests/unit/test_usuarios.py
- [[update_cajero()]] - code - src/services/usuarios.py
- [[usuarios.py]] - code - src/services/usuarios.py
- [[validar_usuario_activo()]] - code - src/services/usuarios.py

## Live Query (requires Dataview plugin)

```dataview
TABLE source_file, type FROM #community/Admin_Cajero_CRUD
SORT file.name ASC
```

## Connections to other communities
- 13 edges to [[_COMMUNITY_Pydantic Schemas & DTOs]]
- 10 edges to [[_COMMUNITY_FastAPI App Bootstrap]]
- 9 edges to [[_COMMUNITY_DB Schema & Seeds]]
- 3 edges to [[_COMMUNITY_Order & Dish Models]]
- 2 edges to [[_COMMUNITY_Payment & Subscription APIs]]
- 1 edge to [[_COMMUNITY_Plato API Endpoints]]

## Top bridge nodes
- [[manager_usuarios.py]] - degree 25, connects to 5 communities
- [[admin_cajeros.py]] - degree 22, connects to 5 communities
- [[usuarios.py]] - degree 14, connects to 3 communities
- [[validar_usuario_activo()]] - degree 13, connects to 3 communities
- [[unittest_usuarios.py]] - degree 16, connects to 1 community