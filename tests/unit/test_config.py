import pytest
from src.config import CONFIG


class TestConfig:
    def test_config_carga_variables(self):
        """Verifica que CONFIG carga las variables del .env"""
        assert CONFIG.POSTGRES_USER is not None
        assert CONFIG.POSTGRES_PASSWORD is not None
        assert CONFIG.POSTGRES_DB is not None
        assert CONFIG.SECRET_KEY is not None

    def test_config_tiene_secret_key(self):
        """Verifica que SECRET_KEY está definida"""
        assert len(CONFIG.SECRET_KEY) > 0

    def test_config_postgres_user_no_vacio(self):
        """Verifica que POSTGRES_USER no está vacío"""
        assert CONFIG.POSTGRES_USER != ""

    def test_config_postgres_password_no_vacio(self):
        """Verifica que POSTGRES_PASSWORD no está vacío"""
        assert CONFIG.POSTGRES_PASSWORD != ""

    def test_config_postgres_db_no_vacio(self):
        """Verifica que POSTGRES_DB no está vacío"""
        assert CONFIG.POSTGRES_DB != ""

    def test_config_model_config_no_es_none(self):
        """Verifica que model_config no es None"""
        assert CONFIG.model_config is not None

    def test_config_env_file_exacto(self):
        """Verifica que env_file es exactamente '.env'"""
        assert CONFIG.model_config.get("env_file") == ".env"
        assert not CONFIG.model_config.get("env_file", "").startswith("XX")

    def test_config_env_file_encoding_exacto(self):
        """Verifica que env_file_encoding es exactamente 'utf-8'"""
        assert CONFIG.model_config.get("env_file_encoding") == "utf-8"
        assert not CONFIG.model_config.get("env_file_encoding", "").startswith("XX")

    def test_config_extra_exacto(self):
        """Verifica que extra es exactamente 'ignore'"""
        assert CONFIG.model_config.get("extra") == "ignore"
        assert not CONFIG.model_config.get("extra", "").startswith("XX")

    def test_config_no_es_none(self):
        """Verifica que CONFIG no es None"""
        assert CONFIG is not None
        assert CONFIG != None