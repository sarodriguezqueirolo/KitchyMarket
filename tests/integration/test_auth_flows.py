import pytest
from datetime import timedelta
from src.services.auth import create_access_token


class TestAuthLogin:
    @pytest.mark.asyncio
    async def test_login_exitoso(self, client):
        response = await client.post("/auth/login", data={
            "username": "test@test.com",
            "password": "1234"
        })
        assert response.status_code == 200
        assert "access_token" in response.json()

    @pytest.mark.asyncio
    async def test_login_password_incorrecto(self, client):
        response = await client.post("/auth/login", data={
            "username": "test@test.com",
            "password": "password_incorrecto"
        })
        assert response.status_code == 401

    @pytest.mark.asyncio
    async def test_login_usuario_inexistente(self, client):
        response = await client.post("/auth/login", data={
            "username": "noexiste@test.com",
            "password": "1234"
        })
        assert response.status_code == 401


class TestAuthAcceso:
    @pytest.mark.asyncio
    async def test_acceso_sin_token(self, client):
        response = await client.get("/productos/")
        assert response.status_code == 401

    @pytest.mark.asyncio
    async def test_acceso_con_token(self, client, auth_headers):
        response = await client.get("/productos/", headers=auth_headers)
        assert response.status_code == 200


class TestTokenCicloVida:
    @pytest.mark.asyncio
    async def test_token_expirado_rechazado(self, client, db_session):
        token_expirado = create_access_token(
            {"sub": "test@test.com"},
            expires_delta=timedelta(seconds=-1)
        )
        headers = {"Authorization": f"Bearer {token_expirado}"}
        response = await client.get("/productos/", headers=headers)
        assert response.status_code == 401


class TestProductos:
    @pytest.mark.asyncio
    async def test_crear_producto(self, client, auth_headers):
        response = await client.post("/productos/", headers=auth_headers, json={
            "nombre": "TestProducto",
            "cantidad": 10.0,
            "unidad": "kg",
            "costo_unitario": 5.0
        })
        assert response.status_code == 201
        assert response.json()["nombre"] == "TestProducto"

    @pytest.mark.asyncio
    async def test_listar_productos(self, client, auth_headers):
        response = await client.get("/productos/", headers=auth_headers)
        assert response.status_code == 200
        assert isinstance(response.json(), list)

    @pytest.mark.asyncio
    async def test_obtener_producto_por_id(self, client, auth_headers):
        create_resp = await client.post("/productos/", headers=auth_headers, json={
            "nombre": "ProductoGet",
            "cantidad": 5.0,
            "unidad": "l",
            "costo_unitario": 3.0
        })
        producto_id = create_resp.json()["id"]

        response = await client.get(f"/productos/{producto_id}", headers=auth_headers)
        assert response.status_code == 200
        assert response.json()["nombre"] == "ProductoGet"

    @pytest.mark.asyncio
    async def test_actualizar_producto(self, client, auth_headers):
        create_resp = await client.post("/productos/", headers=auth_headers, json={
            "nombre": "ProductoPatch",
            "cantidad": 10.0,
            "unidad": "kg",
            "costo_unitario": 2.0
        })
        producto_id = create_resp.json()["id"]

        response = await client.patch(
            f"/productos/{producto_id}",
            headers=auth_headers,
            json={"cantidad": 20.0}
        )
        assert response.status_code == 200
        assert response.json()["cantidad"] == pytest.approx(20.0)

    @pytest.mark.asyncio
    async def test_eliminar_producto(self, client, auth_headers):
        create_resp = await client.post("/productos/", headers=auth_headers, json={
            "nombre": "ProductoDelete",
            "cantidad": 5.0,
            "unidad": "kg",
            "costo_unitario": 1.0
        })
        producto_id = create_resp.json()["id"]

        response = await client.delete(f"/productos/{producto_id}", headers=auth_headers)
        assert response.status_code == 204

        get_resp = await client.get(f"/productos/{producto_id}", headers=auth_headers)
        assert get_resp.status_code == 200
        assert get_resp.json()["esta_activo"] is False

    @pytest.mark.asyncio
    async def test_eliminar_producto_hard(self, client, auth_headers):
        create_resp = await client.post("/productos/", headers=auth_headers, json={
            "nombre": "ProductoHardDelete",
            "cantidad": 5.0,
            "unidad": "kg",
            "costo_unitario": 1.0
        })
        producto_id = create_resp.json()["id"]

        response = await client.delete(f"/productos/{producto_id}/hard", headers=auth_headers)
        assert response.status_code == 204

    @pytest.mark.asyncio
    async def test_probar_alertas(self, client, auth_headers):
        response = await client.post("/productos/alertas/probar", headers=auth_headers)
        assert response.status_code == 200


class TestPlatos:
    @pytest.mark.asyncio
    async def test_crear_plato(self, client, auth_headers):
        response = await client.post("/platos/", headers=auth_headers, json={
            "nombre": "TestPlato",
            "precio_venta": 10.0,
            "ingredientes": []
        })
        assert response.status_code == 201

    @pytest.mark.asyncio
    async def test_listar_platos(self, client, auth_headers):
        response = await client.get("/platos/", headers=auth_headers)
        assert response.status_code == 200
        assert isinstance(response.json(), list)

    @pytest.mark.asyncio
    async def test_obtener_plato_por_id(self, client, auth_headers):
        create_resp = await client.post("/platos/", headers=auth_headers, json={
            "nombre": "PlatoGet",
            "precio_venta": 15.0,
            "ingredientes": []
        })
        plato_id = create_resp.json()["id"]

        response = await client.get(f"/platos/{plato_id}", headers=auth_headers)
        assert response.status_code == 200

    @pytest.mark.asyncio
    async def test_actualizar_plato(self, client, auth_headers):
        create_resp = await client.post("/platos/", headers=auth_headers, json={
            "nombre": "PlatoPatch",
            "precio_venta": 20.0,
            "ingredientes": []
        })
        plato_id = create_resp.json()["id"]

        response = await client.patch(
            f"/platos/{plato_id}",
            headers=auth_headers,
            json={"precio_venta": 25.0}
        )
        assert response.status_code == 200
        assert response.json()["precio_venta"] == pytest.approx(25.0)

    @pytest.mark.asyncio
    async def test_eliminar_plato(self, client, auth_headers):
        create_resp = await client.post("/platos/", headers=auth_headers, json={
            "nombre": "PlatoDelete",
            "precio_venta": 10.0,
            "ingredientes": []
        })
        plato_id = create_resp.json()["id"]

        response = await client.delete(f"/platos/{plato_id}", headers=auth_headers)
        assert response.status_code == 204


class TestOrdenes:
    @pytest.mark.asyncio
    async def test_crear_orden_sin_items_rechazado(self, client, auth_headers):
        response = await client.post("/ordenes/", headers=auth_headers, json={
            "items": []
        })
        assert response.status_code == 400

    @pytest.mark.asyncio
    async def test_listar_ordenes(self, client, auth_headers):
        response = await client.get("/ordenes/", headers=auth_headers)
        assert response.status_code == 200
        assert isinstance(response.json(), list)

    @pytest.mark.asyncio
    async def test_obtener_reportes(self, client, auth_headers):
        response = await client.get("/ordenes/reportes", headers=auth_headers)
        assert response.status_code == 200