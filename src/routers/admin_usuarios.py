import structlog
from fastapi import APIRouter, Depends, HTTPException, status
from typing import Annotated
from sqlalchemy import select, update, or_
from sqlalchemy import delete as sql_delete
from sqlalchemy.orm import selectinload
from sqlalchemy.ext.asyncio import AsyncSession
from src.db.connection import SessionDep
from src.db.models import Usuario, Plan, Suscripcion, Producto, Plato, PlatoIngrediente, RendimientoAlimento, StockGrupo
from src.schemas.schemas import UsuarioCreate, UsuarioOut, UsuarioUpdatePlan, PlanOut, ManagerUpdate
from src.db.connection import require_rol
from src.services.auth import hash_password
from sqlalchemy.exc import IntegrityError

logger = structlog.get_logger()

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
    result = await db.execute(
        select(Usuario)
        .options(selectinload(Usuario.plan))
        .where(Usuario.id == user.id)
    )
    return result.scalar_one()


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
    if not user.esta_activo:
        user.esta_activo = True

    # Buscar suscripción activa existente para no duplicar
    result = await db.execute(
        select(Suscripcion).where(
            Suscripcion.usuario_id == user.id,
            Suscripcion.estado.in_(["active", "past_due"]),
        ).limit(1)
    )
    suscripcion_existente = result.scalar_one_or_none()

    if suscripcion_existente:
        suscripcion_existente.plan_id = data.plan_id
        suscripcion_existente.estado = "active"
    else:
        suscripcion = Suscripcion(
            usuario_id=user.id,
            plan_id=data.plan_id,
            metodo="manual",
            estado="active",
        )
        db.add(suscripcion)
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


@router.patch("/{user_id}",
              response_model=UsuarioOut,
              responses={404: {"description": USER_NOT_FOUND}})
async def editar_manager(
    user_id: int,
    data: ManagerUpdate,
    db: SessionDep,
    current_user: AdminDep
):
    """Edita email y/o contraseña de un manager."""
    result = await db.execute(
        select(Usuario)
        .options(selectinload(Usuario.plan))
        .where(Usuario.id == user_id)
        .where(Usuario.rol == "manager")
    )
    manager = result.scalar_one_or_none()
    if not manager:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=USER_NOT_FOUND)

    if data.email is not None and data.email != manager.email:
        # Verificar que el email no esté en uso por otro usuario
        res = await db.execute(
            select(Usuario).where(Usuario.email == data.email).where(Usuario.id != user_id)
        )
        if res.scalar_one_or_none():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="El email ya está registrado"
            )
        manager.email = data.email

    if data.password is not None:
        manager.hashed_pwd = hash_password(data.password)

    await db.commit()
    result = await db.execute(
        select(Usuario).options(selectinload(Usuario.plan)).where(Usuario.id == user_id)
    )
    return result.scalar_one()


@router.delete("/{user_id}",
               status_code=status.HTTP_204_NO_CONTENT,
               responses={
                   404: {"description": USER_NOT_FOUND},
                   400: {"description": "No puedes eliminarte a ti mismo"}
               })
async def eliminar_manager(
    user_id: int,
    db: SessionDep,
    current_user: AdminDep
):
    """
    Elimina físicamente un manager y TODOS sus datos:
    plato_ingredientes → rendimientos → platos → productos → stock_grupos → cajeros → manager.
    Las órdenes históricas se conservan (SET NULL en created_by_id).
    """
    if current_user.id == user_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No puedes eliminarte a ti mismo"
        )

    result = await db.execute(
        select(Usuario).where(Usuario.id == user_id).where(Usuario.rol == "manager")
    )
    manager = result.scalar_one_or_none()
    if not manager:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=USER_NOT_FOUND)

    # Recopilar IDs necesarios para limpiar PlatoIngrediente antes de tocar rendimientos
    prod_ids_res = await db.execute(
        select(Producto.id).where(Producto.created_by_id == user_id)
    )
    prod_ids = prod_ids_res.scalars().all()

    rend_ids_res = await db.execute(
        select(RendimientoAlimento.id).where(RendimientoAlimento.created_by_id == user_id)
    )
    rend_ids = rend_ids_res.scalars().all()

    plato_ids_res = await db.execute(
        select(Plato.id).where(Plato.created_by_id == user_id)
    )
    plato_ids = plato_ids_res.scalars().all()

    # PASO 1 — PlatoIngrediente: OBLIGATORIO antes de rendimientos por FK RESTRICT en rendimiento_id
    if prod_ids or rend_ids or plato_ids:
        conditions = []
        if plato_ids:
            conditions.append(PlatoIngrediente.plato_id.in_(plato_ids))
        if prod_ids:
            conditions.append(PlatoIngrediente.producto_id.in_(prod_ids))
        if rend_ids:
            conditions.append(PlatoIngrediente.rendimiento_id.in_(rend_ids))
        await db.execute(sql_delete(PlatoIngrediente).where(or_(*conditions)))

    # PASO 2 — RendimientoAlimento
    await db.execute(sql_delete(RendimientoAlimento).where(RendimientoAlimento.created_by_id == user_id))

    # PASO 3 — Platos
    await db.execute(sql_delete(Plato).where(Plato.created_by_id == user_id))

    # PASO 4 — Productos
    await db.execute(sql_delete(Producto).where(Producto.created_by_id == user_id))

    # PASO 5 — StockGrupos
    await db.execute(sql_delete(StockGrupo).where(StockGrupo.created_by_id == user_id))

    # PASO 6 — Cajeros del manager
    await db.execute(
        sql_delete(Usuario).where(Usuario.manager_id == user_id).where(Usuario.rol == "cajero")
    )

    # PASO 7 — El propio manager (SQL directo, no ORM, para que el CASCADE de la BD
    # maneje suscripciones y pagos sin interferencia del ORM)
    await db.execute(sql_delete(Usuario).where(Usuario.id == user_id))
    await db.commit()

    logger.info("manager_deleted", manager_id=user_id, email=manager.email)