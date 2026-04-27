# Importamos el nucleo de FastAPI
from fastapi import FastAPI
# Importamos la función para inicializar las tablas de la base de datos
from src.db.connection import init_db
# Importamos contextmanager para gestionar el ciclo de vida de la aplicación
from contextlib import asynccontextmanager
# Importamos los routers (los diferentes módulos de la API)
from src.routers import productos, platos, ordenes

# Definimos el ciclo de vida de la aplicación (lifespan)
@asynccontextmanager
async def lifespan(app: FastAPI):
    # Este bloque se ejecuta al iniciar el servidor
    print("El servidor se está iniciando...")
    # Creamos las tablas en la base de datos si no existen
    await init_db()
    yield # Aquí la aplicación empieza a recibir peticiones

    # Este bloque se ejecuta cuando el servidor se apaga
    print("El servidor se está deteniendo...")


# Instanciamos la aplicación FastAPI con metadatos personalizados
app = FastAPI(
    title="Sistema de Inventario Gastronómico",
    description="API para gestionar productos, recetas y ventas con descuento automático de stock.",
    version="1.0.0",
    lifespan=lifespan # Vinculamos el ciclo de vida definido arriba
)

# Registro de routers: esto vincula los archivos de rutas a la aplicación principal
app.include_router(productos.router) # Endpoints de materias primas
app.include_router(platos.router)    # Endpoints de recetas y platos
app.include_router(ordenes.router)   # Endpoints de ventas e inventario

# Ruta raíz para verificar que el servidor funciona correctamente
@app.get("/")
def main():
    return {"message": "API de Inventario Gastronómico funcionando correctamente"}
