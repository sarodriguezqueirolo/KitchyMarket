---
source_file: "src/services/usuarios.py"
type: "code"
community: "Admin Cajero CRUD"
location: "L135"
tags:
  - graphify/code
  - graphify/EXTRACTED
  - community/Admin_Cajero_CRUD
---

# puede_crear_cajero()

## Connections
- [[AsyncSession_3]] - `references` [EXTRACTED]
- [[Usuario]] - `references` [EXTRACTED]
- [[Valida si el manager puede crear un nuevo cajero basándose en su plan. Lanza…]] - `rationale_for` [EXTRACTED]
- [[admin_cajeros.py]] - `imports` [EXTRACTED]
- [[crear_cajero()]] - `calls` [EXTRACTED]
- [[crear_cajero_admin()]] - `calls` [EXTRACTED]
- [[manager_usuarios.py]] - `imports` [EXTRACTED]
- [[test_manager_con_limite_excedido_no_puede_crear()]] - `calls` [EXTRACTED]
- [[test_manager_free_puede_crear_cajero()]] - `calls` [EXTRACTED]
- [[test_manager_puede_crear_otro_cajero_si_no_alcanzo_el_limite()]] - `calls` [EXTRACTED]
- [[unittest_usuarios.py]] - `imports` [EXTRACTED]
- [[usuarios.py]] - `contains` [EXTRACTED]

#graphify/code #graphify/EXTRACTED #community/Admin_Cajero_CRUD