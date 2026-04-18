import pytest
from src.db.models import Producto

@pytest.mark.asyncio
async def test_listar_productos_no_autorizado(client):
    """Verifica que no se puede acceder sin token."""
    response = await client.get("/productos/")
    assert response.status_code == 401

@pytest.mark.asyncio
async def test_listar_productos_autorizado(client, db_session, auth_headers):
    """Verifica acceso con token usando el fixture auth_headers."""
    # Añadimos un producto de prueba
    prod = Producto(nombre="Café", cantidad=10.0, unidad="kg", costo_unitario=5.0)
    db_session.add(prod)
    await db_session.commit()

    # Petición usando el fixture de cabeceras
    response = await client.get("/productos/", headers=auth_headers)

    assert response.status_code == 200
    data = response.json()
    assert len(data) >= 1
    assert data[0]["nombre"] == "Café"

@pytest.mark.asyncio
async def test_crear_producto_autorizado(client, auth_headers):
    """Verifica creación de producto usando el fixture auth_headers."""
    payload = {
        "nombre": "Leche",
        "cantidad": 50,
        "unidad": "litro",
        "costo_unitario": 1.2
    }

    response = await client.post(
        "/productos/",
        json=payload,
        headers=auth_headers
    )

    assert response.status_code == 201
    assert response.json()["nombre"] == "Leche"
