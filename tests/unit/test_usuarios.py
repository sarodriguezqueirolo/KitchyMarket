import pytest
from unittest.mock import AsyncMock, MagicMock
from fastapi import HTTPException
from src.services.usuarios import validar_usuario_activo, puede_crear_cajero

# ---- Helper: crea un usuario falso ----
def make_user(esta_activo=True, rol="manager", manager_id=None):
    u = MagicMock()
    u.esta_activo = esta_activo
    u.rol = rol
    u.manager_id = manager_id
    return u

def make_manager(plan=None):
    m = MagicMock()
    m.rol = "manager"
    m.esta_activo = True
    m.plan = plan
    m.id = 1
    return m

def make_plan(max_cajeros=2):
    p = MagicMock()
    p.max_cajeros = max_cajeros
    return p

# ---- Tests ----

@pytest.mark.asyncio
async def test_usuario_activo_pasa():
    """Un usuario activo no lanza excepción."""
    user = make_user(esta_activo=True, rol="manager")
    db = AsyncMock()
    await validar_usuario_activo(user, db)  # No debe lanzar nada

@pytest.mark.asyncio
async def test_usuario_desactivado_bloqueado():
    """Un usuario inactivo debe recibir 403."""
    user = make_user(esta_activo=False)
    db = AsyncMock()
    with pytest.raises(HTTPException) as exc:
        await validar_usuario_activo(user, db)
    assert exc.value.status_code == 403

@pytest.mark.asyncio
async def test_cajero_con_manager_desactivado():
    """Cajero cuyo manager está inactivo → 403."""
    user = make_user(esta_activo=True, rol="cajero", manager_id=5)
    manager_inactivo = make_user(esta_activo=False)
    
    db = AsyncMock()
    db.get.return_value = manager_inactivo  # db.get() devuelve el manager falso
    
    with pytest.raises(HTTPException) as exc:
        await validar_usuario_activo(user, db)
    assert exc.value.status_code == 403

@pytest.mark.asyncio
async def test_cajero_sin_manager():
    """Cajero sin manager en BD → 403."""
    user = make_user(esta_activo=True, rol="cajero", manager_id=99)
    
    db = AsyncMock()
    db.get.return_value = None  # No existe el manager
    
    with pytest.raises(HTTPException) as exc:
        await validar_usuario_activo(user, db)
    assert exc.value.status_code == 403

@pytest.mark.asyncio
async def test_manager_no_existe():
    """Cajero con manager_id que no existe en BD → 403"""
    user = make_user(esta_activo=True, rol="cajero", manager_id=99)
    db = AsyncMock()
    db.get.return_value = None
    with pytest.raises(HTTPException) as exc:
        await validar_usuario_activo(user, db)
    assert exc.value.status_code == 403
    assert "no encontrado" in exc.value.detail.lower()

@pytest.mark.asyncio
async def test_reactivacion_correcta():
    """Usuario reactivado puede acceder sin problema"""
    user = make_user(esta_activo=True, rol="manager")
    db = AsyncMock()
    await validar_usuario_activo(user, db)  # No debe lanzar nada

@pytest.mark.asyncio
async def test_manager_free_puede_crear_cajero():
    manager = make_manager(plan=None)
    db = AsyncMock()
    result = MagicMock()
    result.scalar_one.return_value = manager
    db.execute.return_value = result

    with pytest.raises(HTTPException) as exc:
        await puede_crear_cajero(manager, db)  # No debe lanzar nada
    assert exc.value.status_code == 403
    assert "plan" in exc.value.detail.lower()

@pytest.mark.asyncio
async def test_manager_con_limite_excedido_no_puede_crear():
    plan = make_plan(max_cajeros=2)
    manager = make_manager(plan=plan)
    db = AsyncMock()
    result = MagicMock()
    result.scalar_one.return_value = manager
    result2 = MagicMock()
    result2.scalar.return_value = 2
    db.execute.side_effect = [result, result2]
    with pytest.raises(HTTPException) as exc:
        await puede_crear_cajero(manager, db)  # No debe lanzar nada
    assert exc.value.status_code == 403
    assert "límite" in exc.value.detail.lower()

@pytest.mark.asyncio
async def test_manager_puede_crear_otro_cajero_si_no_alcanzo_el_limite():
    plan = make_plan(max_cajeros=2)
    manager = make_manager(plan=plan)
    db = AsyncMock()
    result = MagicMock()
    result.scalar_one.return_value = manager
    result2 = MagicMock()
    result2.scalar.return_value = 1
    db.execute.side_effect = [result, result2]
    resultado = await puede_crear_cajero(manager, db)
    assert resultado is True
    