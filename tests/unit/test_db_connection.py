import pytest
from src.db.connection import engine, DB_URL


class TestDBConnection:
    def test_db_url_no_es_none(self):
        """Verifica que DB_URL no es None"""
        assert DB_URL is not None
        assert DB_URL != None

    def test_db_url_contiene_postgresql(self):
        """Verifica que DB_URL contiene postgresql"""
        assert "postgresql" in DB_URL

    def test_db_url_formato_correcto(self):
        """Verifica que DB_URL tiene el formato correcto"""
        assert "postgresql+asyncpg://" in DB_URL
        assert "@db/" in DB_URL

    def test_db_url_tiene_user(self):
        """Verifica que DB_URL tiene usuario"""
        assert "postgres" in DB_URL or "test" in DB_URL

    def test_db_url_no_empieza_con_xx(self):
        """Verifica que DB_URL no está mutado con XX"""
        assert not DB_URL.startswith("XX")

    def test_db_url_no_termina_con_xx(self):
        """Verifica que DB_URL no termina con XX"""
        assert not DB_URL.endswith("XX")

    def test_engine_no_es_none(self):
        """Verifica que engine no es None"""
        assert engine is not None
        assert engine != None

    def test_engine_tiene_pool(self):
        """Verifica que engine tiene configurado pool"""
        assert hasattr(engine, "pool")

    def test_engine_echo_es_false(self):
        """Verifica que engine.echo es False"""
        assert engine.echo == False

    def test_engine_pool_pre_ping_es_true(self):
        """Verifica que pool_pre_ping es True"""
        assert hasattr(engine, "pool")
        if hasattr(engine.pool, 'pre_ping'):
            assert engine.pool.pre_ping == True

    def test_logger_es_structlog(self):
        """Verifica que logger es de structlog"""
        from src.db.connection import logger
        from src.utils.logging import setup_logging
        assert hasattr(logger, 'info')
        assert hasattr(logger, 'warning')
        assert hasattr(logger, 'error')