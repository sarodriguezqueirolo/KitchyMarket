"""
Endpoints para la gestión de grupos de stock.
Solo admin y manager tienen acceso.
"""
from fastapi import APIRouter, HTTPException, status, Depends, Query
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession
from typing import List, Annotated, Optional

from src.db.connection import get_current_user, get_db
from src.db.models import StockGrupo, Usuario
from src.schemas.schemas import StockGrupoCreate, StockGrupoUpdate, StockGrupoOut

DbSession = Annotated[AsyncSession, Depends(get_db)]
CurrentUser = Annotated[Usuario, Depends(get_current_user)]

router = APIRouter(
    prefix="/stock-grupos",
    tags=["Stock Grupos"]
)

GRUPO_NO_ENCONTRADO = "Grupo de stock no encontrado"
SIN_PERMISO = "Sin permiso"


@router.get("/", response_model=List[StockGrupoOut])
async def listar_grupos(db: DbSession, user: CurrentUser, manager_id: Annotated[Optional[int], Query()] = None):
    """Lista los grupos de stock. Manager solo ve los suyos, admin los ve todos."""
    if user.rol not in ("manager", "admin", "cajero"):
        raise HTTPException(status.HTTP_403_FORBIDDEN, SIN_PERMISO)

    query = select(StockGrupo)
    if user.rol == "manager":
        query = query.where(StockGrupo.created_by_id == user.id)
    elif user.rol == "cajero":
        query = query.where(StockGrupo.created_by_id == user.manager_id)
    elif user.rol == "admin" and manager_id is not None:
        query = query.where(StockGrupo.created_by_id == manager_id)

    resultado = await db.execute(query)
    return resultado.scalars().all()


@router.post("/", response_model=StockGrupoOut, status_code=status.HTTP_201_CREATED)
async def crear_grupo(data: StockGrupoCreate, db: DbSession, user: CurrentUser):
    if user.rol not in ("manager", "admin"):
        raise HTTPException(status.HTTP_403_FORBIDDEN, SIN_PERMISO)

    # Validar límite del plan (solo managers)
    if user.rol == "manager":
        if not user.plan:
            raise HTTPException(status.HTTP_403_FORBIDDEN, "No tienes un plan asignado")

        resultado_count = await db.execute(
            select(func.count(StockGrupo.id)).where(StockGrupo.created_by_id == user.id)
        )
        total_grupos = resultado_count.scalar()

        if total_grupos >= user.plan.max_grupos:
            raise HTTPException(
                status.HTTP_403_FORBIDDEN,
                f"Tu plan '{user.plan.nombre}' permite máximo {user.plan.max_grupos} grupo{'s' if user.plan.max_grupos > 1 else ''} de stock"
            )

    existente = await db.execute(select(StockGrupo).where(StockGrupo.nombre == data.nombre))
    if existente.scalar_one_or_none():
        raise HTTPException(status.HTTP_400_BAD_REQUEST, f"Ya existe un grupo llamado '{data.nombre}'")

    grupo = StockGrupo(**data.model_dump(exclude={"created_by_id"}), created_by_id=user.id)
    db.add(grupo)
    await db.commit()
    await db.refresh(grupo)
    return grupo


@router.patch("/{grupo_id}", response_model=StockGrupoOut)
async def actualizar_grupo(grupo_id: int, data: StockGrupoUpdate, db: DbSession, user: CurrentUser):
    """Actualiza un grupo de stock."""
    if user.rol not in ("manager", "admin"):
        raise HTTPException(status.HTTP_403_FORBIDDEN, SIN_PERMISO)

    resultado = await db.execute(select(StockGrupo).where(StockGrupo.id == grupo_id))
    grupo = resultado.scalar_one_or_none()
    if not grupo:
        raise HTTPException(status.HTTP_404_NOT_FOUND, GRUPO_NO_ENCONTRADO)

    # Manager solo puede editar sus propios grupos
    if user.rol == "manager" and grupo.created_by_id != user.id:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "No tienes permiso para editar este grupo")

    for campo, valor in data.model_dump(exclude_none=True).items():
        setattr(grupo, campo, valor)

    await db.commit()
    await db.refresh(grupo)
    return grupo


@router.delete("/{grupo_id}", status_code=status.HTTP_204_NO_CONTENT)
async def eliminar_grupo(grupo_id: int, db: DbSession, user: CurrentUser):
    """Elimina un grupo de stock. Los productos quedan con grupo_id = NULL."""
    if user.rol not in ("manager", "admin"):
        raise HTTPException(status.HTTP_403_FORBIDDEN, SIN_PERMISO)

    resultado = await db.execute(select(StockGrupo).where(StockGrupo.id == grupo_id))
    grupo = resultado.scalar_one_or_none()
    if not grupo:
        raise HTTPException(status.HTTP_404_NOT_FOUND, GRUPO_NO_ENCONTRADO)

    if user.rol == "manager" and grupo.created_by_id != user.id:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "No tienes permiso para eliminar este grupo")

    await db.delete(grupo)
    await db.commit()