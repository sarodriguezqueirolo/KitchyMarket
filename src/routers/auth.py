import asyncio
import os
import structlog
from fastapi import APIRouter, Depends, HTTPException, Request, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy import select
from src.db.connection import SessionDep
from src.db.models import Usuario
from src.schemas.schemas import (
    ManagerRegisterRequest,
    VerificarEmailRequest,
    RecuperarPasswordRequest,
    ResetPasswordRequest,
)
from src.services.alerts import AlertService
from src.services.auth import (
    create_access_token,
    create_verification_token,
    create_reset_token,
    hash_password,
    verify_password,
    verify_verification_token,
    verify_reset_token,
)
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


@router.post("/registro", status_code=status.HTTP_201_CREATED)
async def registrar_manager(
    data: ManagerRegisterRequest,
    request: Request,
    db: SessionDep
):
    """
    Registra un nuevo manager. La cuenta queda inactiva hasta verificar el email.
    """
    # Validar que las contraseñas coincidan
    if data.password != data.password_confirm:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Las contraseñas no coinciden"
        )

    # Verificar que el email no esté registrado
    result = await db.execute(select(Usuario).where(Usuario.email == data.email))
    if result.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="El email ya está registrado"
        )

    # Crear el manager con cuenta inactiva
    nuevo_manager = Usuario(
        email=data.email,
        hashed_pwd=hash_password(data.password),
        rol="manager",
        esta_activo=False  # inactivo hasta verificar email
    )
    db.add(nuevo_manager)
    await db.commit()

    # Generar token de verificación y enviar email al nuevo manager
    token = create_verification_token(data.email)
    # Usar FRONTEND_URL del entorno para que el link apunte al frontend, no al backend
    frontend_url = os.getenv("FRONTEND_URL", str(request.base_url).rstrip("/"))

    await asyncio.to_thread(
        AlertService.enviar_email_verificacion,
        data.email,
        token,
        frontend_url
    )

    logger.info("manager_registered", email=data.email)
    return {"message": "Cuenta creada. Revisa tu email para verificarla."}


@router.post("/verificar-email")
async def verificar_email(
    data: VerificarEmailRequest,
    db: SessionDep
):
    """
    Verifica el token de email y activa la cuenta del manager.
    """
    email = verify_verification_token(data.token)
    if not email:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Token inválido o expirado. Solicita un nuevo registro."
        )

    result = await db.execute(select(Usuario).where(Usuario.email == email))
    usuario = result.scalar_one_or_none()

    if not usuario:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Usuario no encontrado"
        )

    if usuario.esta_activo:
        return {"message": "La cuenta ya estaba verificada. Puedes iniciar sesión."}

    # Activar la cuenta
    usuario.esta_activo = True
    await db.commit()

    logger.info("email_verified", email=email)
    return {"message": "¡Cuenta verificada! Ya puedes iniciar sesión."}


@router.post("/recuperar-password")
async def recuperar_password(
    data: RecuperarPasswordRequest,
    request: Request,
    db: SessionDep
):
    """
    Envía email de recuperación si el email existe.
    Siempre devuelve 200 para no revelar si el email está registrado.
    """
    result = await db.execute(
        select(Usuario).where(Usuario.email == data.email)
    )
    usuario = result.scalar_one_or_none()

    # Solo enviamos si el usuario existe Y está activo— la respuesta es siempre la misma
    if usuario and usuario.esta_activo:
        token = create_reset_token(data.email)
        frontend_url = os.getenv("FRONTEND_URL", str(request.base_url).rstrip("/"))
        await asyncio.to_thread(
            AlertService.enviar_email_reset_password,
            data.email,
            token,
            frontend_url
        )
        logger.info("password_reset_requested", email=data.email)

    return {"message": "Si el email está registrado, recibirás un enlace de recuperación en breve."}


@router.post("/reset-password")
async def reset_password(
    data: ResetPasswordRequest,
    db: SessionDep
):
    """
    Valida el token y actualiza la contraseña del usuario.
    """
    if data.password != data.password_confirm:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Las contraseñas no coinciden"
        )

    email = verify_reset_token(data.token)
    if not email:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Token inválido o expirado. Solicita un nuevo enlace de recuperación."
        )

    result = await db.execute(
        select(Usuario).where(Usuario.email == email)
    )
    usuario = result.scalar_one_or_none()
    if not usuario:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Usuario no encontrado"
        )

    # Actualizar el hash de contraseña
    usuario.hashed_pwd = hash_password(data.password)
    await db.commit()

    logger.info("password_reset_completed", email=email)
    return {"message": "Contraseña actualizada correctamente. Ya puedes iniciar sesión."}
