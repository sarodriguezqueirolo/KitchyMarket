import pytest
from unittest.mock import AsyncMock, MagicMock
from fastapi import HTTPException
from src.services.usuarios import validar_usuario_activo
from src.db.models import Usuario


@pytest.mark.asyncio
class TestValidarUsuarioActivo:

    async def test_usuario_activo_pasa(self):
        """Usuario activo pasa la validación"""
        user = MagicMock(spec=Usuario)
        user.id = 1
        user.esta_activo = True
        user.rol = "admin"

        db = AsyncMock()

        await validar_usuario_activo(user, db)

    async def test_usuario_desactivado_bloqueado(self):
        """Usuario inactivo es bloqueado"""
        user = MagicMock(spec=Usuario)
        user.id = 1
        user.esta_activo = False
        user.rol = "admin"

        db = AsyncMock()

        with pytest.raises(HTTPException) as exc_info:
            await validar_usuario_activo(user, db)

        assert exc_info.value.status_code == 403
        assert "desactivado" in exc_info.value.detail.lower()

    async def test_cajero_con_manager_desactivado(self):
        """Cajero con manager desactivado es bloqueado"""
        cajero = MagicMock(spec=Usuario)
        cajero.id = 2
        cajero.esta_activo = True
        cajero.rol = "cajero"
        cajero.manager_id = 1

        manager = MagicMock(spec=Usuario)
        manager.id = 1
        manager.esta_activo = False

        db = AsyncMock()
        db.get = AsyncMock(return_value=manager)

        with pytest.raises(HTTPException) as exc_info:
            await validar_usuario_activo(cajero, db)

        assert exc_info.value.status_code == 403
        assert "manager" in exc_info.value.detail.lower()

    async def test_cajero_sin_manager(self):
        """Cajero sin manager asignado es bloqueado"""
        cajero = MagicMock(spec=Usuario)
        cajero.id = 2
        cajero.esta_activo = True
        cajero.rol = "cajero"
        cajero.manager_id = None

        db = AsyncMock()

        with pytest.raises(HTTPException) as exc_info:
            await validar_usuario_activo(cajero, db)

        assert exc_info.value.status_code == 403

    async def test_manager_no_existe(self):
        """Cajero con manager inexistente es bloqueado"""
        cajero = MagicMock(spec=Usuario)
        cajero.id = 2
        cajero.esta_activo = True
        cajero.rol = "cajero"
        cajero.manager_id = 99

        db = AsyncMock()
        db.get = AsyncMock(return_value=None)

        with pytest.raises(HTTPException) as exc_info:
            await validar_usuario_activo(cajero, db)

        assert exc_info.value.status_code == 403
        assert "no encontrado" in exc_info.value.detail.lower()

    async def test_reactivacion_correcta(self):
        """Usuario reactivado puede acceder"""
        user = MagicMock(spec=Usuario)
        user.id = 1
        user.esta_activo = True
        user.rol = "manager"

        db = AsyncMock()

        await validar_usuario_activo(user, db)