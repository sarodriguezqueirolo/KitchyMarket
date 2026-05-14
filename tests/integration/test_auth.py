import pytest
from src.services.auth import hash_password
from src.db.models import Usuario

@pytest.mark.asyncio
async def test_login_success(client, db_session):
    # 1. Crear un usuario de prueba en la DB de tests
    email = "test@example.com"
    password = "secretpassword"
    user = Usuario(
        email=email,
        hashed_pwd=hash_password(password),
        rol="admin"
    )
    db_session.add(user)
    await db_session.commit()

    # 2. Intentar loguearse
    response = await client.post(
        "/auth/login",
        data={"username": email, "password": password}
    )

    # 3. Validar respuesta
    assert response.status_code == 200
    data = response.json()
    assert "access_token" in data
    assert data["user"]["email"] == email

@pytest.mark.asyncio
async def test_login_invalid_password(client, db_session):
    from sqlalchemy import select
    
    email = "test@example.com"
    result = await db_session.execute(select(Usuario).where(Usuario.email == email))
    if not result.scalar_one_or_none():
        user = Usuario(
            email=email,
            hashed_pwd=hash_password("correctpassword"),
            rol="admin"
        )
        db_session.add(user)
        await db_session.commit()

    response = await client.post(
        "/auth/login",
        data={"username": email, "password": "wrongpassword"}
    )

    assert response.status_code == 401

@pytest.mark.asyncio
async def test_login_user_not_found(client):
    # Intentar con usuario que no existe
    response = await client.post(
        "/auth/login",
        data={"username": "nonexistent@example.com", "password": "any"}
    )

    assert response.status_code == 401
