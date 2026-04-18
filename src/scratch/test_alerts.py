import requests
import time

BASE_URL = "http://localhost:8000"

def test_stock_alert():
    # 1. Crear producto con stock 10 y reposición 5
    producto_data = {
        "nombre": "Test Alert Product",
        "unidad": "kg",
        "cantidad": 10.0,
        "reposicion": 5.0,
        "costo_unitario": 1.0
    }
    
    print("--- Creando producto de prueba ---")
    res = requests.post(f"{BASE_URL}/productos/", json=producto_data)
    if res.status_code != 201:
        print(f"Error creando producto: {res.text}")
        return
    
    producto = res.json()
    producto_id = producto["id"]
    print(f"Producto creado ID: {producto_id}")

    # 2. Bajar stock a 4 (por debajo de 5)
    print("\n--- Bajando stock a 4 (debería disparar alerta) ---")
    res = requests.patch(f"{BASE_URL}/productos/{producto_id}", json={"cantidad": 4.0})
    if res.status_code == 200:
        print("Stock actualizado a 4.0")
        actualizado = res.json()
        print(f"Ultima alerta: {actualizado['ultima_alerta']}")
    else:
        print(f"Error actualizando stock: {res.text}")

    # 3. Intentar bajar stock de nuevo a 3 (cooldown de 24h debería evitar otra alerta)
    print("\n--- Bajando stock a 3 (cooldown activo, no debería alertar) ---")
    res = requests.patch(f"{BASE_URL}/productos/{producto_id}", json={"cantidad": 3.0})
    if res.status_code == 200:
        actualizado = res.json()
        print(f"Stock actualizado a 3.0. Ultima alerta sigue igual: {actualizado['ultima_alerta']}")
    else:
        print(f"Error actualizando stock: {res.text}")

if __name__ == "__main__":
    test_stock_alert()
