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


@pytest.mark.asyncio
async def test_login_retorna_refresh_token(client, db_session):
    email = "refresh@example.com"
    password = "secret123"
    user = Usuario(
        email=email,
        hashed_pwd=hash_password(password),
        rol="admin"
    )
    db_session.add(user)
    await db_session.commit()

    response = await client.post(
        "/auth/login",
        data={"username": email, "password": password}
    )
    assert response.status_code == 200
    data = response.json()
    assert "refresh_token" in data
    assert "access_token" in data
    assert len(data["refresh_token"]) > 0


@pytest.mark.asyncio
async def test_refresh_endpoint(client, db_session):
    email = "refresh2@example.com"
    password = "secret123"
    user = Usuario(
        email=email,
        hashed_pwd=hash_password(password),
        rol="admin"
    )
    db_session.add(user)
    await db_session.commit()

    login_resp = await client.post(
        "/auth/login",
        data={"username": email, "password": password}
    )
    refresh_token = login_resp.json()["refresh_token"]

    resp = await client.post("/auth/refresh", json={"refresh_token": refresh_token})
    assert resp.status_code == 200
    data = resp.json()
    assert "access_token" in data
    assert "refresh_token" in data


@pytest.mark.asyncio
async def test_refresh_endpoint_invalid_token(client):
    resp = await client.post("/auth/refresh", json={"refresh_token": "invalid.token"})
    assert resp.status_code == 401


@pytest.mark.asyncio
async def test_login_usuario_bloqueado(client, db_session):
    from src.services.security import _login_blocker

    email = "blocked@example.com"
    password = "secret123"
    user = Usuario(
        email=email,
        hashed_pwd=hash_password(password),
        rol="admin"
    )
    db_session.add(user)
    await db_session.commit()

    _login_blocker.reset(email)
    for _ in range(5):
        _login_blocker.record_failure(email)

    response = await client.post(
        "/auth/login",
        data={"username": email, "password": password}
    )
    assert response.status_code == 429


@pytest.mark.asyncio
async def test_login_rate_limited(client):
    for _ in range(10):
        await client.post(
            "/auth/login",
            data={"username": "nonexistent@example.com", "password": "wrong"}
        )
    resp = await client.post(
        "/auth/login",
        data={"username": "nonexistent@example.com", "password": "wrong"}
    )
    assert resp.status_code == 429


@pytest.mark.asyncio
async def test_auto_link_oauth_por_email(client, db_session):
    email = "oauthlink@example.com"
    user = Usuario(
        email=email,
        hashed_pwd=hash_password("secret123"),
        rol="manager",
    )
    db_session.add(user)
    await db_session.commit()

    resp = await client.get("/auth/google/callback", params={"code": "invalid_code"})
    assert resp.status_code in (400, 422)

    from sqlalchemy import select
    result = await db_session.execute(select(Usuario).where(Usuario.email == email))
    found = result.scalar_one_or_none()
    assert found is not None
    assert found.email == email


@pytest.mark.asyncio
async def test_recuperar_password_oauth_skips_email(client, db_session):
    email = "oauthpasstest@example.com"
    user = Usuario(
        email=email,
        hashed_pwd=None,
        rol="manager",
        oauth_provider="google",
        oauth_id="12345",
    )
    db_session.add(user)
    await db_session.commit()

    resp = await client.post("/auth/recuperar-password", json={"email": email})
    assert resp.status_code == 200
    assert "message" in resp.json()


@pytest.mark.asyncio
async def test_oauth_user_cannot_password_login(client, db_session):
    email = "oauthonly@example.com"
    user = Usuario(
        email=email,
        hashed_pwd=None,
        rol="manager",
        oauth_provider="google",
        oauth_id="12345",
    )
    db_session.add(user)
    await db_session.commit()

    resp = await client.post(
        "/auth/login",
        data={"username": email, "password": "anypassword"}
    )
    assert resp.status_code == 401
