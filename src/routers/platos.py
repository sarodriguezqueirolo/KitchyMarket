"""
Este módulo define los endpoints para la gestión de platos y sus recetas.
"""
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy import select, delete, or_
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import selectinload, joinedload
from src.db.connection import SessionDep, get_current_user
from src.db.models import Plato, PlatoIngrediente, Producto, Usuario
from src.schemas.schemas import PlatoCreate, PlatoOut, PlatoRelacionesOut, PlatoUpdate
from src.utils.conversiones import unidades_compatibles
from typing import List, Annotated, Optional

PLATO_NO_ENCONTRADO = "Plato no encontrado"

router = APIRouter(
    prefix="/platos",
    tags=["Platos"]
)


@router.get("/", response_model=List[PlatoRelacionesOut])
async def listar_platos(
    db: SessionDep,
    user: Annotated[Usuario, Depends(get_current_user)],
    manager_id: Annotated[Optional[int], Query()] = None,
    grupo_id: Annotated[Optional[int], Query()] = None,
):
    """Retorna todos los platos con su receta completa."""
    query = select(Plato).options(
        selectinload(Plato.ingredientes)
        .selectinload(PlatoIngrediente.producto)
        .selectinload(Producto.grupo),
        selectinload(Plato.ingredientes)
        .selectinload(PlatoIngrediente.rendimiento)
    )

    if user.rol == "manager":
        query = query.where(Plato.created_by_id == user.id)
    elif user.rol == "cajero":
        # El cajero ve platos de su manager o globales del sistema
        query = query.where(or_(Plato.created_by_id == user.manager_id, Plato.created_by_id == None))
        # Eliminamos la restricción obligatoria de grupo_id para evitar que el menú aparezca vacío 
        # si los platos no están perfectamente asignados al grupo del cajero.
        # Si se desea filtrar por grupo, se puede hacer mediante el parámetro grupo_id explícito.
    
    # Filtro explícito por grupo si se proporciona (para admin/manager o refinamiento)
    if grupo_id is not None:
        query = query.where(Plato.grupo_id == grupo_id)
    elif user.rol == "admin" and manager_id is not None:
        query = query.where(or_(Plato.created_by_id == manager_id, Plato.created_by_id == None))

    resultado = await db.execute(query)
    return resultado.scalars().all()


@router.get("/{plato_id}", response_model=PlatoRelacionesOut)
async def obtener_plato(
    plato_id: int, 
    db: SessionDep,
    user: Annotated[Usuario, Depends(get_current_user)]
):
    """Retorna un plato detallado con su lista de ingredientes."""
    resultado = await db.execute(
        select(Plato)
        .options(
            selectinload(Plato.ingredientes)
            .selectinload(PlatoIngrediente.producto)
            .selectinload(Producto.grupo),
            selectinload(Plato.ingredientes)
            .selectinload(PlatoIngrediente.rendimiento)
        )
        .where(Plato.id == plato_id)
    )
    plato = resultado.scalar_one_or_none()
    if not plato:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=PLATO_NO_ENCONTRADO)
    return plato


@router.post("/", responses={400: {"description": "Plato duplicado o unidad incompatible"}}, response_model=PlatoRelacionesOut, status_code=status.HTTP_201_CREATED)
async def crear_plato(
    data: PlatoCreate, 
    db: SessionDep,
    user: Annotated[Usuario, Depends(get_current_user)]
):
    """Crea un nuevo plato y registra su receta."""
    # Determinar el dueño del plato
    owner_id = user.id
    if user.rol == "admin" and data.created_by_id is not None:
        owner_id = data.created_by_id
    elif user.rol == "admin" and data.created_by_id is None:
        owner_id = None # Plato global/admin

    # Verificar unicidad por dueño
    existente = await db.execute(
        select(Plato).where(
            Plato.nombre == data.nombre,
            Plato.created_by_id == owner_id
        )
    )
    if existente.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, 
            detail=f"Ya existe un plato llamado '{data.nombre}' para este usuario."
        )

    nuevo_plato = Plato(
        nombre=data.nombre,
        precio_venta=data.precio_venta,
        created_by_id=owner_id,
        grupo_id=data.grupo_id
    )
    db.add(nuevo_plato)
    await db.flush()

    for item in data.ingredientes:
        res_prod = await db.execute(
            select(Producto)
            .options(selectinload(Producto.grupo))
            .where(Producto.id == item.producto_id)
        )
        producto = res_prod.scalar_one_or_none()
        if not producto:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Producto {item.producto_id} no encontrado")
        
        unidad_receta_efectiva = item.unidad_receta or producto.unidad_preferida or producto.unidad
        if unidad_receta_efectiva != producto.unidad and not unidades_compatibles(unidad_receta_efectiva, producto.unidad):
            raise HTTPException(status_code=400, detail="Unidad incompatible")

        db.add(PlatoIngrediente(
            plato_id=nuevo_plato.id,
            producto_id=producto.id,
            cantidad=item.cantidad,
            unidad_receta=unidad_receta_efectiva,
            rendimiento_id=item.rendimiento_id
        ))

    await db.commit()
    res_final = await db.execute(
        select(Plato)
        .options(
            selectinload(Plato.ingredientes)
            .selectinload(PlatoIngrediente.producto)
            .selectinload(Producto.grupo),
            selectinload(Plato.ingredientes)
            .selectinload(PlatoIngrediente.rendimiento)
        )
        .where(Plato.id == nuevo_plato.id)
    )
    return res_final.scalar_one()


@router.patch("/{plato_id}", response_model=PlatoRelacionesOut)
async def actualizar_plato(
    plato_id: int, 
    data: PlatoUpdate, 
    db: SessionDep,
    user: Annotated[Usuario, Depends(get_current_user)]
):
    """Actualiza un plato y su receta."""
    resultado = await db.execute(
        select(Plato)
        .options(selectinload(Plato.ingredientes))
        .where(Plato.id == plato_id)
        )
    plato = resultado.scalar_one_or_none()
    if not plato:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=PLATO_NO_ENCONTRADO)

    for campo, valor in data.model_dump(exclude={"ingredientes"}, exclude_none=True).items():
        setattr(plato, campo, valor)

    if data.ingredientes is not None:
        await db.execute(delete(PlatoIngrediente).where(PlatoIngrediente.plato_id == plato_id))
        for item in data.ingredientes:
            res_prod = await db.execute(
                select(Producto)
                .options(selectinload(Producto.grupo))
                .where(Producto.id == item.producto_id))
            producto = res_prod.scalar_one()
            if not producto:
                raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Producto {item.producto_id} no encontrado")
            unidad_receta_efectiva = item.unidad_receta or producto.unidad_preferida or producto.unidad
            if unidad_receta_efectiva != producto.unidad and not unidades_compatibles(unidad_receta_efectiva, producto.unidad):
                raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Unidad incompatible")
            db.add(PlatoIngrediente(
                plato_id=plato_id,
                producto_id=producto.id,
                cantidad=item.cantidad,
                unidad_receta=unidad_receta_efectiva,
                rendimiento_id=item.rendimiento_id
            ))

    await db.flush()
    await db.commit()
    await db.refresh(plato)
    res_final = await db.execute(
        select(Plato)
        .options(
            selectinload(Plato.ingredientes).selectinload(PlatoIngrediente.producto),
            selectinload(Plato.ingredientes).selectinload(PlatoIngrediente.rendimiento)
        )
        .where(Plato.id == plato_id)
    )
    return res_final.scalar_one()


@router.delete("/{plato_id}", status_code=status.HTTP_204_NO_CONTENT)
async def eliminar_plato(
    plato_id: int, 
    db: SessionDep,
    user: Annotated[Usuario, Depends(get_current_user)]
):
    """Borrado lógico de un plato."""
    resultado = await db.execute(select(Plato).where(Plato.id == plato_id))
    plato = resultado.scalar_one_or_none()
    if not plato:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=PLATO_NO_ENCONTRADO)
    plato.esta_activo = False
    await db.commit()


@router.delete("/{plato_id}/hard", status_code=status.HTTP_204_NO_CONTENT)
async def eliminar_plato_fisico(
    plato_id: int,
    db: SessionDep,
    user: Annotated[Usuario, Depends(get_current_user)]
):
    """Elimina físicamente un plato y su receta."""
    try:
        resultado = await db.execute(select(Plato).where(Plato.id == plato_id))
        plato = resultado.scalar_one_or_none()
        if not plato:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=PLATO_NO_ENCONTRADO)
        await db.delete(plato)
        await db.commit()
    except IntegrityError:
        await db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="No se puede eliminar: el plato tiene referencias en órdenes"
        )
    except Exception:
        await db.rollback()
        raise
