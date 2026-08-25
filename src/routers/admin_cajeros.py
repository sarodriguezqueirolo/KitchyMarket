from fastapi import APIRouter, Depends, HTTPException, status
from typing import Annotated
from sqlalchemy import select, func
from sqlalchemy.orm import selectinload
from src.db.connection import SessionDep
from src.db.models import Usuario
from src.schemas.schemas import CajeroCreate, CajeroOut, CajeroUpdate
from src.db.connection import require_rol
from src.services.usuarios import puede_crear_cajero, get_cajero_resumen, create_cajero, update_cajero, delete_cajero



CAJERO_NO_ENCONTRADO_DETAIL = "Cajero no encontrado"

router = APIRouter(
    prefix="/admin/cajeros",
    tags=["Admin - Cajeros"]
)

AdminDep = Annotated[Usuario, Depends(require_rol("admin"))]


@router.get("/resumen")
async def resumen_cajeros(
    db: SessionDep,
    current_user: AdminDep
):
    """
    Retorna lista de todos los managers con su resumen de cajeros.
    No incluye la lista de cajeros para evitar payload pesado.
    """
    result = await db.execute(
        select(Usuario)
        .where(Usuario.rol == "manager")
        .options(selectinload(Usuario.plan))
    )
    managers = result.scalars().all()

    resumenes = []
    for manager in managers:
        resumen = await get_cajero_resumen(manager.id, db)
        resumenes.append({
            "manager_id": manager.id,
            "manager_email": manager.email,
            "plan_nombre": resumen["plan_nombre"],
            "max_cajeros": resumen["max_cajeros"],
            "cajeros_activos": resumen["cajeros_activos"],
            "tiene_plan": resumen["tiene_plan"]
        })

    return resumenes


@router.get("/managers/{manager_id}/cajeros", 
            response_model=list[CajeroOut],
            responses={404: {"description": "Manager no encontrado"}})
async def listar_cajeros_de_manager(
    manager_id: int,
    db: SessionDep,
    current_user: AdminDep
):
    """
    Retorna la lista de cajeros de un manager específico.
    Usado para carga lazy cuando el admin expande una fila.
    """
    result_manager = await db.execute(
        select(Usuario)
        .where(Usuario.id == manager_id)
        .where(Usuario.rol == "manager")
    )
    manager = result_manager.scalar_one_or_none()
    if not manager:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Manager no encontrado")

    result = await db.execute(
        select(Usuario)
        .where(Usuario.manager_id == manager_id)
        .where(Usuario.rol == "cajero")
        .options(selectinload(Usuario.grupo))
    )
    return result.scalars().all()


@router.post("", 
             response_model=CajeroOut, 
             status_code=status.HTTP_201_CREATED,
             responses={
                 404: {"description": "Manager no encontrado"},
                 400: {"description": "Email ya registrado"},
                 403: {"description": "Límite de plan alcanzado o sin plan"}
             })
async def crear_cajero_admin(
    data: CajeroCreate,
    db: SessionDep,
    current_user: AdminDep
):
    """
    Crea un cajero desde admin para un manager específico.
    Validaciones en orden:
    1. Manager existe → 404
    2. Tiene plan → 403
    3. Límite → 403
    4. Email no existe
    """
    result = await db.execute(
        select(Usuario)
        .where(Usuario.id == data.manager_id)
        .where(Usuario.rol == "manager")
    )
    manager = result.scalar_one_or_none()
    if not manager:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Manager no encontrado")

    await puede_crear_cajero(manager, db)

    return await create_cajero(db, data.email, data.password, data.manager_id, data.grupo_id)


@router.patch("/managers/{manager_id}/cajeros/{cajero_id}",
              response_model=CajeroOut,
              responses={404: {"description": CAJERO_NO_ENCONTRADO_DETAIL}})
async def editar_cajero_admin(
    manager_id: int,
    cajero_id: int,
    data: CajeroUpdate,
    db: SessionDep,
    current_user: AdminDep
):
    """Edita un cajero de un manager específico."""
    return await update_cajero(
        db, cajero_id, manager_id,
        email=data.email,
        password=data.password,
        grupo_id=data.grupo_id,
        esta_activo=data.esta_activo,
    )


@router.delete("/managers/{manager_id}/cajeros/{cajero_id}",
               status_code=status.HTTP_204_NO_CONTENT,
               responses={404: {"description": CAJERO_NO_ENCONTRADO_DETAIL}})
async def eliminar_cajero_admin(
    manager_id: int,
    cajero_id: int,
    db: SessionDep,
    current_user: AdminDep
):
    """Elimina físicamente un cajero. Sus órdenes históricas se conservan."""
    await delete_cajero(db, cajero_id, manager_id)


@router.delete("/cajeros/{cajero_id}",
               status_code=status.HTTP_204_NO_CONTENT,
               responses={404: {"description": CAJERO_NO_ENCONTRADO_DETAIL}})
async def eliminar_cajero_directo(
    cajero_id: int,
    db: SessionDep,
    current_user: AdminDep
):
    """
    Elimina un cajero directamente por su ID sin requerir manager_id.
    Útil para cajeros huérfanos que no tienen manager asignado.
    """
    result = await db.execute(
        select(Usuario)
        .where(Usuario.id == cajero_id)
        .where(Usuario.rol == "cajero")
    )
    cajero = result.scalar_one_or_none()
    if not cajero:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=CAJERO_NO_ENCONTRADO_DETAIL
        )
    await db.delete(cajero)
    await db.commit()