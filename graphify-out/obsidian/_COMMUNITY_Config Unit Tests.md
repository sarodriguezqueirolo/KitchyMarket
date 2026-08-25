---
type: community
members: 20
---

# Config Unit Tests

**Members:** 20 nodes

## Members
- [[dot-test_config_carga_variables()]] - code - tests/unit/test_config.py
- [[dot-test_config_env_file_encoding_exacto()]] - code - tests/unit/test_config.py
- [[dot-test_config_env_file_exacto()]] - code - tests/unit/test_config.py
- [[dot-test_config_extra_exacto()]] - code - tests/unit/test_config.py
- [[dot-test_config_model_config_no_es_none()]] - code - tests/unit/test_config.py
- [[dot-test_config_postgres_db_no_vacio()]] - code - tests/unit/test_config.py
- [[dot-test_config_postgres_password_no_vacio()]] - code - tests/unit/test_config.py
- [[dot-test_config_postgres_user_no_vacio()]] - code - tests/unit/test_config.py
- [[dot-test_config_tiene_secret_key()]] - code - tests/unit/test_config.py
- [[TestConfig]] - code - tests/unit/test_config.py
- [[Verifica que CONFIG carga las variables del .env]] - rationale - tests/unit/test_config.py
- [[Verifica que POSTGRES_DB no está vacío]] - rationale - tests/unit/test_config.py
- [[Verifica que POSTGRES_PASSWORD no está vacío]] - rationale - tests/unit/test_config.py
- [[Verifica que POSTGRES_USER no está vacío]] - rationale - tests/unit/test_config.py
- [[Verifica que SECRET_KEY está definida]] - rationale - tests/unit/test_config.py
- [[Verifica que env_file es exactamente '.env]] - rationale - tests/unit/test_config.py
- [[Verifica que env_file_encoding es exactamente 'utf-8]] - rationale - tests/unit/test_config.py
- [[Verifica que extra es exactamente 'ignore]] - rationale - tests/unit/test_config.py
- [[Verifica que model_config no es None]] - rationale - tests/unit/test_config.py
- [[test_config.py]] - code - tests/unit/test_config.py

## Live Query (requires Dataview plugin)

```dataview
TABLE source_file, type FROM #community/Config_Unit_Tests
SORT file.name ASC
```

## Connections to other communities
- 1 edge to [[_COMMUNITY_FastAPI App Bootstrap]]

## Top bridge nodes
- [[test_config.py]] - degree 2, connects to 1 community