"""
Este módulo define los endpoints para la gestión de productos (materias primas).
"""
# Importamos herramientas de FastAPI para rutas, dependencias y manejo de errores
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy import select, or_
from src.db.connection import get_current_user, get_db
from src.db.models import Producto, Usuario
from src.schemas.schemas import ProductoCreate, ProductoUpdate, ProductoOut
from typing import List, Annotated, Optional
from decimal import Decimal
from src.utils.conversiones import normalizar_cantidad
from src.services.stock import StockService
from src.services.scheduler import forzar_verificacion
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

PRODUCTO_NO_ENCONTRADO = "Producto no encontrado"

DbSession = Annotated[AsyncSession, Depends(get_db)]
CurrentUser = Annotated[Usuario, Depends(get_current_user)]
StockGroupId = Annotated[Optional[int], Query()]
ManagerId = Annotated[Optional[int], Query()]

# Creamos el router con el prefijo /productos y una etiqueta para la documentación
router = APIRouter(
    prefix="/productos",
    tags=["Productos"]
)


@router.get("/", response_model=List[ProductoOut])
async def listar_productos(
    db: DbSession, 
    user: CurrentUser,
    grupo_id: Annotated[Optional[int], Query()] = None,
    manager_id: Annotated[Optional[int], Query()] = None
):
    """Retorna todos los productos del inventario."""
    query = select(Producto).options(selectinload(Producto.grupo))

    if user.rol == "manager":
        query = query.where(Producto.created_by_id == user.id)
    elif user.rol == "cajero":
        # Solo ve productos de su manager o globales
        query = query.where(or_(Producto.created_by_id == user.manager_id, Producto.created_by_id == None))
        # Si el cajero tiene un grupo, ve los de su grupo + los globales del manager/admin
        if user.grupo_id:
            query = query.where(or_(Producto.grupo_id == user.grupo_id, Producto.grupo_id == None))
        else:
            # Si no tiene grupo, solo ve los globales
            query = query.where(Producto.grupo_id == None)
    elif user.rol == "admin" and manager_id is not None:
        query = query.where(Producto.created_by_id == manager_id)

    if grupo_id is not None:
        query = query.where(Producto.grupo_id == grupo_id)

    resultado = await db.execute(query)
    return resultado.scalars().all()


@router.get("/{producto_id}", response_model=ProductoOut)
async def obtener_producto(
    producto_id: int, 
    db: DbSession, 
    user: CurrentUser
):
    """Retorna un producto por su ID."""
    resultado = await db.execute(
        select(Producto)
        .options(selectinload(Producto.grupo))
        .where(Producto.id == producto_id)
    )
    producto = resultado.scalar_one_or_none()
    if not producto:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=PRODUCTO_NO_ENCONTRADO)

    # 🔒 Managers can only access their own products
    if user.rol == "manager" and producto.created_by_id != user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="No tienes permiso para ver este producto")

    return producto


@router.post("/", response_model=ProductoOut, status_code=status.HTTP_201_CREATED)
async def crear_producto(
    data: ProductoCreate, 
    db: DbSession, 
    user: CurrentUser
):
    """Crea un nuevo producto en el inventario."""
    # Verificamos si ya existe un producto con el mismo nombre (debe ser único)
    existente = await db.execute(select(Producto).where(Producto.nombre == data.nombre))
    if existente.scalar_one_or_none():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Ya existe un producto llamado '{data.nombre}'")

    # Creamos la instancia del modelo a partir de los datos validados del esquema
    # Aplicamos normalización a campos numéricos
    data_dict = data.model_dump()
    data_dict["cantidad"] = float(normalizar_cantidad(data_dict["cantidad"], data_dict["unidad"]))
    data_dict["reposicion"] = float(normalizar_cantidad(data_dict["reposicion"], data_dict["unidad"]))
    
    producto = Producto(**data_dict, created_by_id=user.id)

    # Agregamos el nuevo objeto a la sesión de base de datos
    db.add(producto)
    # Confirmamos los cambios de forma permanente
    await db.commit()
    # Refrescamos el objeto para obtener datos generados por el servidor (como el ID)
    resultado = await db.execute(
        select(Producto)
        .options(selectinload(Producto.grupo))
        .where(Producto.id == producto.id)
    )
    producto = resultado.scalar_one()

    # Si se crea con stock bajo, verificar alerta inmediatamente
    await StockService.verificar_alerta_stock(db, producto)

    return producto

@router.patch("/{producto_id}", response_model=ProductoOut)
async def actualizar_producto(
    producto_id: int, 
    data: ProductoUpdate, 
    db: DbSession, 
    user: CurrentUser
):
    """Actualiza los campos de un producto existente."""
    resultado = await db.execute(
        select(Producto)
        .options(selectinload(Producto.grupo))
        .where(Producto.id == producto_id)
    )
    producto = resultado.scalar_one_or_none()
    if not producto:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=PRODUCTO_NO_ENCONTRADO)

    # 🔒 Managers can only update their own products
    if user.rol == "manager" and producto.created_by_id != user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="No tienes permiso para editar este producto")

    # Obtenemos los datos enviados ignorando los valores nulos (para actualización parcial)
    for campo, valor in data.model_dump(exclude_none=True).items():
        # Antes de asignar, normalizamos stock si el campo es numérico
        # Si es cantidad, usamos el servicio para manejar alertas
        if campo == "cantidad":
            delta = Decimal(str(valor)) - Decimal(str(producto.cantidad))
            await StockService.actualizar_stock(db, producto, delta, razon="Ajuste Manual")
        else:
            # Antes de asignar, normalizamos reposicion si es el campo
            if campo == "reposicion":
                valor = float(normalizar_cantidad(valor, producto.unidad))
            
            # Actualizamos dinámicamente cada atributo del objeto producto
            setattr(producto, campo, valor)
            
            # Si se bajó el mínimo, podría disparar una alerta
            if campo == "reposicion":
                await StockService.verificar_alerta_stock(db, producto)

    # Guardamos los cambios
    await db.commit()
    # Refrescamos los datos
    resultado = await db.execute(
        select(Producto)
        .options(selectinload(Producto.grupo))
        .where(Producto.id == producto.id)
    )
    producto = resultado.scalar_one()
    return producto


@router.delete("/{producto_id}", status_code=status.HTTP_204_NO_CONTENT)
async def eliminar_producto(
    producto_id: int, 
    db: DbSession, 
    user: CurrentUser
):
    """Elimina un producto del inventario."""
    resultado = await db.execute(select(Producto).where(Producto.id == producto_id))
    producto = resultado.scalar_one_or_none()
    if not producto:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=PRODUCTO_NO_ENCONTRADO)

    # 🔒 Managers can only delete their own products
    if user.rol == "manager" and producto.created_by_id != user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="No tienes permiso para eliminar este producto")

    # Borrado lógico: cambiamos el estado a inactivo en lugar de eliminar
    producto.esta_activo = False
    await db.commit()


@router.delete("/{producto_id}/hard", status_code=status.HTTP_204_NO_CONTENT)
async def eliminar_producto_fisico(
    producto_id: int, 
    db: DbSession, 
    user: CurrentUser
):
    """Elimina físicamente un producto del inventario."""
    resultado = await db.execute(select(Producto).where(Producto.id == producto_id))
    producto = resultado.scalar_one_or_none()
    
    if not producto:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=PRODUCTO_NO_ENCONTRADO)

    # 🔒 Managers can only hard-delete their own products
    if user.rol == "manager" and producto.created_by_id != user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="No tienes permiso para eliminar este producto")

    # Eliminación física
    await db.delete(producto)
    await db.commit()


@router.post("/alertas/probar", status_code=status.HTTP_200_OK)
async def probar_alertas(user: CurrentUser):
    """Fuerza una verificación manual de alertas para pruebas."""
    forzar_verificacion()
    return {"message": "Verificación de alertas iniciada"}