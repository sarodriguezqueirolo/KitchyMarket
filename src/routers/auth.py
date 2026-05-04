import structlog
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy import select
from src.db.connection import SessionDep
from src.db.models import Usuario
from src.services.auth import verify_password, create_access_token
from typing import Annotated
from sqlalchemy.orm import selectinload

logger = structlog.get_logger()

# Router dedicado a la autenticación
router = APIRouter(
    prefix="/auth",
    tags=["Autenticación"]
)

@router.post("/login")
async def login(
    db: SessionDep,
    form_data: Annotated[OAuth2PasswordRequestForm, Depends()]
):
    """
    Endpoint principal para obtener un token de acceso.
    """
    
    # Buscamos al usuario por su email
    result = await db.execute(select(Usuario).options(selectinload(Usuario.plan)).where(Usuario.email == form_data.username))
    user = result.scalar_one_or_none()
    
    # Verificación de identidad
    if not user or not verify_password(form_data.password, user.hashed_pwd):
        logger.warning("login_failed", email=form_data.username, reason="invalid_credentials")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Email o contraseña incorrectos",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    # Verificación de estado de cuenta
    if not user.esta_activo:
        logger.warning("login_failed", email=form_data.username, reason="account_inactive")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cuenta desactivada"
        )

    # Generamos el token JWT
    access_token = create_access_token(data={"sub": user.email})
    
    logger.info("login_successful", email=user.email, rol=user.rol)
    
    plan_data = None
    if user.rol == "manager" and user.plan:
        plan_data = {
            "id": user.plan.id,
            "nombre": user.plan.nombre,
            "max_cajeros": user.plan.max_cajeros,
            "max_grupos": user.plan.max_grupos
    }

    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": {
            "email": user.email,
            "rol": user.rol
        },
        "plan": plan_data
    }
