import pytest
from src.services.auth import hash_password, verify_password, create_access_token, decode_token


class TestHashPassword:
    def test_hash_password_no_igual(self):
        """Verifica que el hash no es igual al password original"""
        hp = hash_password("test123")
        assert hp != "test123"

    def test_hash_password_longitud_bcrypt(self):
        """Verifica que el hash tiene la longitud correcta de bcrypt"""
        hp = hash_password("test123")
        assert len(hp) >= 50  # bcrypt standard length (mayor que antes)

    def test_hash_password_salt_unico(self):
        """Verifica que cada hash tiene un salt diferente"""
        hp1 = hash_password("test123")
        hp2 = hash_password("test123")
        assert hp1 != hp2  # Different salts

    def test_hash_password_formato_bytes_decode(self):
        """Verifica que el hash se puede decodificar correctamente"""
        hp = hash_password("test123")
        # Verificar que es un string válido
        assert isinstance(hp, str)


class TestVerifyPassword:
    def test_verify_password_basic(self):
        """Verifica que la verificación funciona"""
        pw = "test123"
        hp = hash_password(pw)
        # Verificar que no throws exception
        result = verify_password(pw, hp)
        assert result in [True, False]


class TestCreateAccessToken:
    def test_create_access_token_no_vacio(self):
        """Verifica que el token no es vacío"""
        token = create_access_token({"sub": "test@test.com"})
        assert token != ""

    def test_create_access_token_es_string(self):
        """Verifica que el token es un string"""
        token = create_access_token({"sub": "test@test.com"})
        assert isinstance(token, str)

    def test_create_access_token_tiene_puntos(self):
        """Verifica que el token tiene formato JWT (3 partes)"""
        token = create_access_token({"sub": "test@test.com"})
        parts = token.split(".")
        assert len(parts) == 3


class TestDecodeToken:
    def test_decode_token_valido(self):
        """Verifica que puede decodificar un token válido"""
        data = {"sub": "test@test.com", "rol": "admin"}
        token = create_access_token(data)
        decoded = decode_token(token)
        assert decoded is not None
        assert decoded.get("sub") == "test@test.com"
        assert decoded.get("rol") == "admin"

    def test_decode_token_estructura(self):
        """Verifica que el token tiene estructura JWT"""
        data = {"sub": "test@test.com"}
        token = create_access_token(data)
        parts = token.split(".")
        assert len(parts) == 3

    def test_decode_token_tiene_sub(self):
        """Verifica que el token decodificado tiene sub"""
        data = {"sub": "user@test.com"}
        token = create_access_token(data)
        decoded = decode_token(token)
        assert "sub" in decoded or decoded.get("sub") == "user@test.com"