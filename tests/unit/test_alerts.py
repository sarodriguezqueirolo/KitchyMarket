import pytest
from unittest.mock import MagicMock, patch
from src.services.alerts import AlertService


# ─── Helpers ─────────────────────────────────────────────────────────────────

def make_producto(nombre="Pollo", cantidad=2.0, unidad="kg", reposicion=5.0):
    p = MagicMock()
    p.nombre = nombre
    p.cantidad = cantidad
    p.unidad = unidad
    p.reposicion = reposicion
    return p


def make_manager(email_activo=False, whatsapp_activo=False,
                 alerta_email=None, alerta_whatsapp=None, alerta_whatsapp_key=None):
    m = MagicMock()
    m.id = 1
    m.alerta_email_activo = email_activo
    m.alerta_whatsapp_activo = whatsapp_activo
    m.alerta_email = alerta_email
    m.alerta_whatsapp = alerta_whatsapp
    m.alerta_whatsapp_key = alerta_whatsapp_key
    return m


# ─── Configuración de email ───────────────────────────────────────────────────

class TestGetEmailConfig:
    def test_config_usa_variables_entorno(self):
        env = {
            "SMTP_HOST": "smtp.gmail.com",
            "SMTP_PORT": "587",
            "SMTP_USER": "user@test.com",
            "SMTP_PASS": "pass123",
            "ALERTS_RECIPIENT": "dest@test.com",
        }
        with patch.dict("os.environ", env):
            config = AlertService._get_email_config()
        assert config["host"] == "smtp.gmail.com"
        assert config["user"] == "user@test.com"
        assert config["to"] == "dest@test.com"

    def test_config_incompleta_sin_host(self):
        with patch.dict("os.environ", {}, clear=True):
            config = AlertService._get_email_config()
        assert not all([config["host"], config["user"], config["pass"], config["to"]])

    def test_config_manager_usa_email_propio(self):
        manager = make_manager(alerta_email="manager@custom.com")
        env = {"ALERTS_RECIPIENT": "global@test.com"}
        with patch.dict("os.environ", env):
            config = AlertService._get_email_config_para_manager(manager)
        assert config["to"] == "manager@custom.com"

    def test_config_manager_fallback_a_env(self):
        manager = make_manager(alerta_email=None)
        env = {"ALERTS_RECIPIENT": "global@test.com"}
        with patch.dict("os.environ", env):
            config = AlertService._get_email_config_para_manager(manager)
        assert config["to"] == "global@test.com"


# ─── Configuración de WhatsApp ────────────────────────────────────────────────

class TestGetWhatsappConfig:
    def test_config_usa_variables_entorno(self):
        env = {"CALLMEBOT_PHONE": "+34600000000", "CALLMEBOT_APIKEY": "abc123"}
        with patch.dict("os.environ", env):
            config = AlertService._get_whatsapp_config()
        assert config["phone"] == "+34600000000"
        assert config["apikey"] == "abc123"

    def test_config_manager_usa_whatsapp_propio(self):
        manager = make_manager(alerta_whatsapp="+34611111111", alerta_whatsapp_key="key123")
        with patch.dict("os.environ", {}, clear=True):
            config = AlertService._get_whatsapp_config_para_manager(manager)
        assert config["phone"] == "+34611111111"
        assert config["apikey"] == "key123"

    def test_config_manager_fallback_a_env(self):
        manager = make_manager(alerta_whatsapp=None, alerta_whatsapp_key=None)
        env = {"CALLMEBOT_PHONE": "+34600000000", "CALLMEBOT_APIKEY": "global_key"}
        with patch.dict("os.environ", env):
            config = AlertService._get_whatsapp_config_para_manager(manager)
        assert config["phone"] == "+34600000000"
        assert config["apikey"] == "global_key"


# ─── Activación de canales por manager ───────────────────────────────────────

class TestActivacionCanales:
    def test_ningún_canal_activo_no_envía(self):
        manager = make_manager(email_activo=False, whatsapp_activo=False)
        productos = [make_producto()]
        with patch.object(AlertService, "_enviar_email_batch_con_config") as mock_email, \
             patch.object(AlertService, "_enviar_whatsapp_batch_con_config") as mock_wa:
            AlertService.enviar_alerta_batch_manager(productos, manager)
        mock_email.assert_not_called()
        mock_wa.assert_not_called()

    def test_solo_email_activo(self):
        manager = make_manager(email_activo=True, whatsapp_activo=False)
        productos = [make_producto()]
        with patch.object(AlertService, "_enviar_email_batch_con_config") as mock_email, \
             patch.object(AlertService, "_enviar_whatsapp_batch_con_config") as mock_wa:
            AlertService.enviar_alerta_batch_manager(productos, manager)
        mock_email.assert_called_once()
        mock_wa.assert_not_called()

    def test_solo_whatsapp_activo(self):
        manager = make_manager(email_activo=False, whatsapp_activo=True)
        productos = [make_producto()]
        with patch.object(AlertService, "_enviar_email_batch_con_config") as mock_email, \
             patch.object(AlertService, "_enviar_whatsapp_batch_con_config") as mock_wa:
            AlertService.enviar_alerta_batch_manager(productos, manager)
        mock_email.assert_not_called()
        mock_wa.assert_called_once()

    def test_ambos_canales_activos(self):
        manager = make_manager(email_activo=True, whatsapp_activo=True)
        productos = [make_producto()]
        with patch.object(AlertService, "_enviar_email_batch_con_config") as mock_email, \
             patch.object(AlertService, "_enviar_whatsapp_batch_con_config") as mock_wa:
            AlertService.enviar_alerta_batch_manager(productos, manager)
        mock_email.assert_called_once()
        mock_wa.assert_called_once()