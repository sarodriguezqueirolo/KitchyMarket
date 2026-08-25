---
source_file: "src/services/usuarios.py"
type: "code"
community: "Admin Cajero CRUD"
location: "L218"
tags:
  - graphify/code
  - graphify/EXTRACTED
  - community/Admin_Cajero_CRUD
---

# validar_usuario_activo()

## Connections
- [[AsyncSession_3]] - `references` [EXTRACTED]
- [[Usuario]] - `references` [EXTRACTED]
- [[Valida que el usuario pueda acceder al sistema. Lanza HTTPException 403 si el…]] - `rationale_for` [EXTRACTED]
- [[connection.py]] - `imports` [EXTRACTED]
- [[get_current_user()]] - `calls` [EXTRACTED]
- [[test_cajero_con_manager_desactivado()]] - `calls` [EXTRACTED]
- [[test_cajero_sin_manager()]] - `calls` [EXTRACTED]
- [[test_manager_no_existe()]] - `calls` [EXTRACTED]
- [[test_reactivacion_correcta()]] - `calls` [EXTRACTED]
- [[test_usuario_activo_pasa()]] - `calls` [EXTRACTED]
- [[test_usuario_desactivado_bloqueado()]] - `calls` [EXTRACTED]
- [[unittest_usuarios.py]] - `imports` [EXTRACTED]
- [[usuarios.py]] - `contains` [EXTRACTED]

#graphify/code #graphify/EXTRACTED #community/Admin_Cajero_CRUD