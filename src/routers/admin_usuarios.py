from fastapi import APIRouter, Depends, HTTPException, status
from typing import Annotated
from sqlalchemy import select, update
from sqlalchemy.orm import selectinload
from sqlalchemy.ext.asyncio import AsyncSession
from src.db.connection import SessionDep
from src.db.models import Usuario, Plan
from src.schemas.schemas import UsuarioCreate, UsuarioOut, UsuarioUpdatePlan, PlanOut
from src.db.connection import require_rol
from src.services.auth import hash_password

router = APIRouter(
    prefix="/admin/usuarios",
    tags=["Admin - Usuarios"]
)

USER_NOT_FOUND = "Usuario no encontrado"
AdminDep = Annotated[Usuario, Depends(require_rol("admin"))]


@router.post("", 
             response_model=UsuarioOut, 
             status_code=status.HTTP_201_CREATED,
             responses={400: {"description": "Email ya registrado"}})
async def crear_manager(
    data: UsuarioCreate,
    db: SessionDep,
    current_user: AdminDep
):
    result = await db.execute(select(Usuario).where(Usuario.email == data.email))
    if result.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="El email ya está registrado"
        )

    user = Usuario(
        email=data.email,
        hashed_pwd=hash_password(data.password),
        rol="manager",
        plan_id=data.plan_id
    )
    db.add(user)
    await db.commit()
    await db.refresh(user)
    return user


@router.patch("/{user_id}/plan", 
              response_model=UsuarioOut,
              responses={
                  404: {"description": "Usuario o Plan no encontrado"},
                  400: {"description": "Solo managers pueden tener plan"}
              })
async def asignar_plan(
    user_id: int,
    data: UsuarioUpdatePlan,
    db: SessionDep,
    current_user: AdminDep
):
    result = await db.execute(select(Usuario).where(Usuario.id == user_id))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=USER_NOT_FOUND)

    if user.rol != "manager":
        raise HTTPException(status_code=400, detail="Solo los managers pueden tener plan asignado")

    result = await db.execute(select(Plan).where(Plan.id == data.plan_id))
    plan = result.scalar_one_or_none()
    if not plan:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Plan no encontrado")

    user.plan_id = data.plan_id
    await db.commit()
    
    result = await db.execute(
        select(Usuario)
        .options(selectinload(Usuario.plan))
        .where(Usuario.id == user_id)
    )
    user = result.scalar_one()
    return user


@router.get("", response_model=list[UsuarioOut])
async def listar_usuarios(
    db: SessionDep,
    current_user: AdminDep
):
    result = await db.execute(
        select(Usuario).options(selectinload(Usuario.plan))
    )
    return result.scalars().all()


@router.get("/planes", response_model=list[PlanOut])
async def listar_planes(
    db: SessionDep,
    current_user: AdminDep
):
    result = await db.execute(select(Plan))
    return result.scalars().all()


@router.patch("/{user_id}/desactivar",
              responses={
                  404: {"description": USER_NOT_FOUND},
                  400: {"description": "No puedes desactivarte a ti mismo"}
              })
async def desactivar_usuario(
    user_id: int,
    db: SessionDep,
    current_user: AdminDep
):
    result = await db.execute(select(Usuario).where(Usuario.id == user_id))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=USER_NOT_FOUND)

    if current_user.id == user.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No puedes desactivarte a ti mismo"
        )

    if user.rol == "manager":
        # Bulk update (más eficiente)
        await db.execute(
            update(Usuario)
            .where(Usuario.manager_id == user.id)
            .values(esta_activo=False)
        )

    user.esta_activo = False
    await db.commit()
    return {"success": True, "message": f"Usuario {user.email} desactivado"}


@router.patch("/{user_id}/activar",
              responses={404: {"description": USER_NOT_FOUND}})
async def activar_usuario(
    user_id: int,
    db: SessionDep,
    current_user: AdminDep
):
    result = await db.execute(select(Usuario).where(Usuario.id == user_id))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=USER_NOT_FOUND)

    user.esta_activo = True
    await db.commit()
    return {"success": True, "message": f"Usuario {user.email} activado"}


@router.get("/arbol", response_model=list)
async def listar_usuarios_arbol(
    db: SessionDep,
    current_user: AdminDep
):
    """
    Retorna estructura jerárquica: managers con sus cajeros.
    Incluye cajeros huérfanos (sin manager asignado).
    """
    result = await db.execute(
        select(Usuario)
        .where(Usuario.rol == "manager")
        .options(selectinload(Usuario.cajeros))
    )
    managers = result.scalars().all()

    # Cajeros huérfanos (sin manager)
    result_orphan = await db.execute(
        select(Usuario)
        .where(Usuario.rol == "cajero")
        .where(Usuario.manager_id == None)
    )
    orphans = result_orphan.scalars().all()

    lista = []
    for manager in managers:
        lista.append({
            "id": manager.id,
            "email": manager.email,
            "rol": manager.rol,
            "esta_activo": manager.esta_activo,
            "plan_id": manager.plan_id,
            "cajeros": [{
                "id": c.id,
                "email": c.email,
                "rol": c.rol,
                "esta_activo": c.esta_activo
            } for c in manager.cajeros]
        })

    # Agregar cajeros huérfanos
    if orphans:
        lista.append({
            "id": None,
            "email": "(sin asignar)",
            "rol": "manager",
            "esta_activo": False,
            "plan_id": None,
            "cajeros": [{
                "id": o.id,
                "email": o.email,
                "rol": o.rol,
                "esta_activo": o.esta_activo
            } for o in orphans],
            "orphan": True
        })

    return lista