import structlog
from fastapi import APIRouter, Depends, status
from typing import Annotated
from src.db.connection import require_rol
from src.db.models import Usuario
from src.services.scheduler import forzar_verificacion

logger = structlog.get_logger()

router = APIRouter(
    prefix="/admin",
    tags=["Admin - Alertas"]
)

AdminDep = Annotated[Usuario, Depends(require_rol("admin"))]

@router.post("/forzar-alertas", status_code=status.HTTP_200_OK)
async def forzar_alertas(current_user: AdminDep):
    """
    Fuerza manualmente una verificación de stock y envío de alertas en background.
    Solo accesible por administradores.
    """
    logger.info("forzar_alertas_endpoint_triggered", user_id=current_user.id)
    forzar_verificacion()
    return {"message": "Verificación iniciada en background"}
