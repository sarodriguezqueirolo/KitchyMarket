"""
Endpoints para que el manager configure sus alertas de email y WhatsApp.
"""
from fastapi import APIRouter, HTTPException, status, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from typing import Annotated

from src.db.connection import get_current_user, get_db
from src.db.models import Usuario
from src.schemas.schemas import AlertaConfigUpdate, AlertaConfigOut

DbSession = Annotated[AsyncSession, Depends(get_db)]
CurrentUser = Annotated[Usuario, Depends(get_current_user)]

router = APIRouter(
    prefix="/manager/alertas",
    tags=["Manager Alertas"]
)


@router.get("/", response_model=AlertaConfigOut)
async def obtener_config_alertas(user: CurrentUser):
    """Retorna la configuración de alertas del manager autenticado."""
    if user.rol != "manager":
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Solo managers pueden acceder a esta configuración")
    return user


@router.patch("/", response_model=AlertaConfigOut)
async def actualizar_config_alertas(
    data: AlertaConfigUpdate,
    db: DbSession,
    user: CurrentUser
):
    """Actualiza la configuración de alertas del manager autenticado."""
    if user.rol != "manager":
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Solo managers pueden modificar esta configuración")

    for campo, valor in data.model_dump(exclude_none=True).items():
        setattr(user, campo, valor)

    await db.commit()
    await db.refresh(user)
    return user