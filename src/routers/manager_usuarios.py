from fastapi import APIRouter, Depends, HTTPException, status
from typing import Annotated
from sqlalchemy import select, func
from sqlalchemy.orm import selectinload
from src.db.connection import SessionDep
from src.db.models import Usuario
from src.schemas.schemas import CajeroManagerCreate, UsuarioOut, UsuarioUpdateActivo, CajeroOut, CajeroUpdate
from src.db.connection import require_rol
from src.services.auth import hash_password
from src.services.usuarios import puede_crear_cajero, get_cajero_resumen

CAJERO_NO_ENCONTRADO="Cajero no encontrado"

router = APIRouter(
    prefix="/manager/usuarios",
    tags=["Manager - Usuarios"]
)

ManagerDep = Annotated[Usuario, Depends(require_rol("manager"))]


@router.post("", response_model=CajeroOut, status_code=status.HTTP_201_CREATED)
async def crear_cajero(
    data: CajeroManagerCreate,
    db: SessionDep,
    manager: ManagerDep
):
    await puede_crear_cajero(manager, db)

    result = await db.execute(select(Usuario).where(Usuario.email == data.email))
    if result.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="El email ya está registrado"
        )

    cajero = Usuario(
        email=data.email,
        hashed_pwd=hash_password(data.password),
        rol="cajero",
        manager_id=manager.id,
        grupo_id=data.grupo_id
    )
    db.add(cajero)
    await db.commit()

    # Recargar con el grupo incluido
    res = await db.execute(
        select(Usuario)
        .options(selectinload(Usuario.grupo))
        .where(Usuario.id == cajero.id)
    )
    return res.scalar_one()


@router.get("", response_model=list[CajeroOut])
async def listar_mis_cajeros(
    db: SessionDep,
    manager: ManagerDep
):
    result = await db.execute(
        select(Usuario)
        .where(Usuario.manager_id == manager.id)
        .options(selectinload(Usuario.grupo))
    )
    return result.scalars().all()


@router.get("/mi-plan")
async def mi_plan(
    db: SessionDep,
    manager: ManagerDep
):
    result = await db.execute(
        select(Usuario)
        .options(selectinload(Usuario.plan))
        .where(Usuario.id == manager.id)
    )
    manager_with_plan = result.scalar_one()

    result_count = await db.execute(
        select(func.count())
        .select_from(Usuario)
        .where(Usuario.manager_id == manager.id)
        .where(Usuario.esta_activo == True)
    )
    cajeros_usados = result_count.scalar()

    return {
        "plan": {
            "id": manager_with_plan.plan.id,
            "nombre": manager_with_plan.plan.nombre,
            "max_cajeros": manager_with_plan.plan.max_cajeros
        } if manager_with_plan.plan else None,
        "cajeros_usados": cajeros_usados,
        "puede_crear": cajeros_usados < manager_with_plan.plan.max_cajeros if manager_with_plan.plan else False
    }


@router.patch("/{cajero_id}", 
              response_model=UsuarioOut,
              responses={404: {"description": CAJERO_NO_ENCONTRADO}})
async def toggle_activo(
    cajero_id: int,
    data: UsuarioUpdateActivo,
    db: SessionDep,
    manager: ManagerDep
):
    result = await db.execute(
        select(Usuario)
        .where(Usuario.id == cajero_id)
        .where(Usuario.manager_id == manager.id)
        .options(selectinload(Usuario.plan))
    )
    cajero = result.scalar_one_or_none()
    if not cajero:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=CAJERO_NO_ENCONTRADO)

    cajero.esta_activo = data.esta_activo
    await db.commit()
    await db.refresh(cajero)
    return cajero


@router.get("/resumen")
async def cajeros_resumen(
    db: SessionDep,
    manager: ManagerDep
):
    return await get_cajero_resumen(manager.id, db)


@router.patch("/{cajero_id}/editar",
              response_model=CajeroOut,
              responses={404: {"description": CAJERO_NO_ENCONTRADO}})
async def editar_cajero(
    cajero_id: int,
    data: CajeroUpdate,
    db: SessionDep,
    manager: ManagerDep
):
    """Edita un cajero del manager autenticado."""
    result = await db.execute(
        select(Usuario)
        .where(Usuario.id == cajero_id)
        .where(Usuario.manager_id == manager.id)
        .options(selectinload(Usuario.grupo))
    )
    cajero = result.scalar_one_or_none()
    if not cajero:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=CAJERO_NO_ENCONTRADO)

    if data.email is not None:
        res = await db.execute(
            select(Usuario).where(Usuario.email == data.email).where(Usuario.id != cajero_id)
        )
        if res.scalar_one_or_none():
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="El email ya está registrado")
        cajero.email = data.email

    if data.password is not None:
        cajero.hashed_pwd = hash_password(data.password)

    if data.grupo_id is not None:
        cajero.grupo_id = data.grupo_id
    elif data.grupo_id == 0:
        cajero.grupo_id = None

    if data.esta_activo is not None:
        cajero.esta_activo = data.esta_activo

    await db.commit()
    res = await db.execute(
        select(Usuario).options(selectinload(Usuario.grupo)).where(Usuario.id == cajero_id)
    )
    return res.scalar_one()


@router.delete("/{cajero_id}",
               status_code=status.HTTP_204_NO_CONTENT,
               responses={404: {"description": CAJERO_NO_ENCONTRADO}})
async def eliminar_cajero(
    cajero_id: int,
    db: SessionDep,
    manager: ManagerDep
):
    """Elimina físicamente un cajero del manager autenticado."""
    result = await db.execute(
        select(Usuario)
        .where(Usuario.id == cajero_id)
        .where(Usuario.manager_id == manager.id)
        .where(Usuario.rol == "cajero")
    )
    cajero = result.scalar_one_or_none()
    if not cajero:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=CAJERO_NO_ENCONTRADO)

    await db.delete(cajero)
    await db.commit()