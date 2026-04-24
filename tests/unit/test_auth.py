import pytest
from datetime import timedelta
from src.services.auth import (
    hash_password,
    verify_password,
    create_access_token,
    decode_token,
)


class TestHashPassword:
    def test_hash_password_no_igual(self, sample_password):
        hashed = hash_password(sample_password)
        assert hashed != sample_password
        assert len(hashed) > 0

    def test_hash_password_longitud_bcrypt(self):
        hash_result = hash_password("test123")
        assert len(hash_result) >= 60, "bcrypt hashes deben tener ~60 caracteres"
        assert hash_result.startswith("$2"), "bcrypt usa formato $2a$/$2b$/$2y$"

    def test_hash_password_salt_unico(self, sample_password):
        hash1 = hash_password(sample_password)
        hash2 = hash_password(sample_password)
        assert hash1 != hash2, "Mismo password debe generar hashes diferentes (salt único)"

    def test_hash_password_formato_bytes_decode(self, sample_password):
        hashed = hash_password(sample_password)
        assert isinstance(hashed, str)
        assert hashed.encode("utf-8") is not None


class TestVerifyPassword:
    def test_verify_password_correcto(self, sample_password):
        hashed = hash_password(sample_password)
        assert verify_password(sample_password, hashed) is True

    def test_verify_password_incorrecto(self, sample_password):
        hashed = hash_password(sample_password)
        assert verify_password("wrongpassword", hashed) is False

    def test_verify_password_empty(self):
        hashed = hash_password("password123")
        assert verify_password("", hashed) is False

    def test_verify_password_solo_hash_cuenta(self, sample_password):
        hashed = hash_password(sample_password)
        assert verify_password(sample_password, hashed) is True
        assert verify_password("cualquier_otra_password", hashed) is False
        assert verify_password(sample_password.upper(), hashed) is False
        assert verify_password(sample_password + "x", hashed) is False

    def test_verify_password_hash_real_no_placeholder(self):
        real_hash = hash_password("real_password_xyz")
        assert verify_password("fake_password", real_hash) is False
        assert verify_password("real_password_xyz", real_hash) is True


class TestCreateAccessToken:
    def test_create_access_token(self, mock_config):
        token = create_access_token({"sub": "test@test.com"})
        assert isinstance(token, str)
        assert len(token) > 0

    def test_create_access_token_con_sub(self, mock_config):
        token = create_access_token({"sub": "user@example.com"})
        payload = decode_token(token)
        assert payload is not None
        assert payload["sub"] == "user@example.com"

    def test_create_access_token_exp_futuro(self, mock_config):
        token = create_access_token({"sub": "test"})
        payload = decode_token(token)
        from datetime import datetime, timezone
        assert payload["exp"] > datetime.now(timezone.utc).timestamp()


class TestDecodeToken:
    def test_decode_token_valido(self, mock_config):
        token = create_access_token({"sub": "test@test.com"})
        payload = decode_token(token)
        assert payload is not None
        assert payload["sub"] == "test@test.com"
        assert "exp" in payload

    def test_decode_token_invalido(self, mock_config):
        payload = decode_token("abc.def.ghi")
        assert payload is None

    def test_decode_token_expirado(self, mock_config, expired_delta):
        token = create_access_token({"sub": "test@test.com"}, expires_delta=expired_delta)
        payload = decode_token(token)
        assert payload is None

    def test_decode_token_firma_invalida(self, mock_config):
        from jose import jwt
        token_firma_invalida = jwt.encode(
            {"sub": "test"},
            "otra_secret_incorrecta",
            algorithm="HS256"
        )
        payload = decode_token(token_firma_invalida)
        assert payload is None

    def test_decode_token_empty_string(self, mock_config):
        payload = decode_token("")
        assert payload is None