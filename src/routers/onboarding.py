from fastapi import APIRouter, Depends
from sqlalchemy import func, select

from src.db.connection import SessionDep, require_rol
from src.db.models import Orden, Plato, Producto

router = APIRouter(prefix="/onboarding", tags=["Onboarding"])


@router.get("/estado")
async def obtener_estado(
    db: SessionDep,
    _user=Depends(require_rol("manager")),
):
    # ponytail: counts globales (no filtrados por manager), suficiente para el checklist de onboarding
    total_productos = await db.scalar(
        select(func.count()).select_from(Producto).where(Producto.esta_activo == True)  # noqa: E712
    )
    total_platos = await db.scalar(
        select(func.count()).select_from(Plato).where(Plato.esta_activo == True)  # noqa: E712
    )
    total_ordenes = await db.scalar(select(func.count()).select_from(Orden))

    pasos = {
        "producto": (total_productos or 0) > 0,
        "plato": (total_platos or 0) > 0,
        "orden": (total_ordenes or 0) > 0,
    }
    return {"completo": all(pasos.values()), "pasos": pasos}
