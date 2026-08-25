---
type: community
members: 23
---

# DB Connection Unit Tests

**Members:** 23 nodes

## Members
- [[dot-test_db_url_contiene_postgresql()]] - code - tests/unit/test_db_connection.py
- [[dot-test_db_url_formato_correcto()]] - code - tests/unit/test_db_connection.py
- [[dot-test_db_url_no_empieza_con_xx()]] - code - tests/unit/test_db_connection.py
- [[dot-test_db_url_no_es_none()]] - code - tests/unit/test_db_connection.py
- [[dot-test_db_url_no_termina_con_xx()]] - code - tests/unit/test_db_connection.py
- [[dot-test_db_url_tiene_user()]] - code - tests/unit/test_db_connection.py
- [[dot-test_engine_echo_es_false()]] - code - tests/unit/test_db_connection.py
- [[dot-test_engine_no_es_none()]] - code - tests/unit/test_db_connection.py
- [[dot-test_engine_pool_pre_ping_es_true()]] - code - tests/unit/test_db_connection.py
- [[dot-test_engine_tiene_pool()]] - code - tests/unit/test_db_connection.py
- [[dot-test_logger_es_structlog()]] - code - tests/unit/test_db_connection.py
- [[TestDBConnection]] - code - tests/unit/test_db_connection.py
- [[Verifica que DB_URL contiene postgresql]] - rationale - tests/unit/test_db_connection.py
- [[Verifica que DB_URL no es None]] - rationale - tests/unit/test_db_connection.py
- [[Verifica que DB_URL no está mutado con XX]] - rationale - tests/unit/test_db_connection.py
- [[Verifica que DB_URL no termina con XX]] - rationale - tests/unit/test_db_connection.py
- [[Verifica que DB_URL tiene el formato correcto]] - rationale - tests/unit/test_db_connection.py
- [[Verifica que DB_URL tiene usuario]] - rationale - tests/unit/test_db_connection.py
- [[Verifica que engine no es None]] - rationale - tests/unit/test_db_connection.py
- [[Verifica que engine tiene configurado pool]] - rationale - tests/unit/test_db_connection.py
- [[Verifica que engine.echo es False]] - rationale - tests/unit/test_db_connection.py
- [[Verifica que logger es de structlog]] - rationale - tests/unit/test_db_connection.py
- [[Verifica que pool_pre_ping es True]] - rationale - tests/unit/test_db_connection.py

## Live Query (requires Dataview plugin)

```dataview
TABLE source_file, type FROM #community/DB_Connection_Unit_Tests
SORT file.name ASC
```

## Connections to other communities
- 1 edge to [[_COMMUNITY_FastAPI App Bootstrap]]

## Top bridge nodes
- [[TestDBConnection]] - degree 12, connects to 1 community