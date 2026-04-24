from fastapi import HTTPException, status
from sqlalchemy import select, func
from sqlalchemy.orm import selectinload
from sqlalchemy.ext.asyncio import AsyncSession
from src.db.models import Usuario


async def puede_crear_cajero(manager: Usuario, db: AsyncSession) -> bool:
    """
    Valida si el manager puede crear un nuevo cajero basándose en su plan.
    Lanza HTTPException 403 si el límite está alcanzado.
    """
    result = await db.execute(
        select(Usuario)
        .options(selectinload(Usuario.plan))
        .where(Usuario.id == manager.id)
    )
    manager_with_plan = result.scalar_one()

    if manager_with_plan.plan is None:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="El manager no tiene un plan asignado"
        )

    result = await db.execute(
        select(func.count())
        .select_from(Usuario)
        .where(Usuario.manager_id == manager.id)
        .where(Usuario.esta_activo == True)
    )
    cajeros_activos = result.scalar()

    if cajeros_activos >= manager_with_plan.plan.max_cajeros:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Límite de cajeros alcanzado ({manager_with_plan.plan.max_cajeros}/{manager_with_plan.plan.max_cajeros})"
        )

    return True


async def get_cajero_resumen(manager_id: int, db: AsyncSession) -> dict:
    """
    Retorna el resumen de cajeros para un manager específico.
    Usado tanto por admin como por manager.

    Returns:
    {
        "cajeros_activos": int,
        "max_cajeros": int,
        "plan_nombre": str | None,
        "tiene_plan": bool
    }
    """
    result = await db.execute(
        select(Usuario)
        .options(selectinload(Usuario.plan))
        .where(Usuario.id == manager_id)
    )
    manager = result.scalar_one_or_none()

    if not manager:
        return {
            "cajeros_activos": 0,
            "max_cajeros": 0,
            "plan_nombre": None,
            "tiene_plan": False
        }

    tiene_plan = manager.plan is not None
    max_cajeros = manager.plan.max_cajeros if tiene_plan else 0
    plan_nombre = manager.plan.nombre if tiene_plan else None

    result_count = await db.execute(
        select(func.count())
        .select_from(Usuario)
        .where(Usuario.manager_id == manager_id)
        .where(Usuario.esta_activo == True)
    )
    cajeros_activos = result_count.scalar()

    return {
        "cajeros_activos": cajeros_activos,
        "max_cajeros": max_cajeros,
        "plan_nombre": plan_nombre,
        "tiene_plan": tiene_plan
    }


async def validar_usuario_activo(user: Usuario, db: AsyncSession) -> None:
    """
    Valida que el usuario pueda acceder al sistema.
    Lanza HTTPException 403 si el usuario está desactivado o su manager está desactivado.
    """
    if not user.esta_activo:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Usuario desactivado"
        )

    if user.rol == "cajero":
        if user.manager_id is None:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Cajero sin manager asignado"
            )
        
        manager = await db.get(Usuario, user.manager_id)
        if not manager:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Manager no encontrado"
            )
        
        if not manager.esta_activo:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Manager desactivado"
            )