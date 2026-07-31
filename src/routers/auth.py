import asyncio
import os
import structlog
from fastapi import APIRouter, Depends, HTTPException, Request, status
from fastapi.responses import RedirectResponse
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy import select
from sqlalchemy.orm import selectinload
from src.db.connection import SessionDep, get_current_user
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
    create_refresh_token,
    verify_refresh_token,
    create_verification_token,
    create_reset_token,
    hash_password,
    verify_password,
    verify_verification_token,
    verify_reset_token,
)
from src.services.security import (
    _login_blocker,
    generate_oauth_state,
    verify_oauth_state,
    verify_google_token,
)
from pydantic import BaseModel
from typing import Annotated, Optional

logger = structlog.get_logger()

router = APIRouter(
    prefix="/auth",
    tags=["Autenticacion"]
)

# ─── Schemas locales ───────────────────────────────────────────────────────────
class RefreshTokenRequest(BaseModel):
    refresh_token: str


@router.post("/login")
async def login(
    request: Request,
    db: SessionDep,
    form_data: Annotated[OAuth2PasswordRequestForm, Depends()]
):
    email = form_data.username.strip().lower()

    if _login_blocker.is_blocked(email):
        logger.warning("login_blocked", email=email)
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Demasiados intentos fallidos. Intenta de nuevo en 15 minutos.",
        )

    result = await db.execute(
        select(Usuario).options(selectinload(Usuario.plan)).where(Usuario.email == email)
    )
    user = result.scalar_one_or_none()

    if not user or not user.hashed_pwd or not verify_password(form_data.password, user.hashed_pwd):
        _login_blocker.record_failure(email)
        logger.warning("login_failed", email=email, reason="invalid_credentials")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Email o contrasena incorrectos",
            headers={"WWW-Authenticate": "Bearer"},
        )

    if not user.esta_activo:
        logger.warning("login_failed", email=email, reason="account_inactive")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cuenta desactivada"
        )

    _login_blocker.reset(email)

    access_token = create_access_token(data={"sub": user.email, "type": "access"})
    refresh_token = create_refresh_token(data={"sub": user.email})

    logger.info("login_successful", email=user.email, rol=user.rol)

    plan_data = None
    if user.rol == "manager" and user.plan:
        plan_data = {
            "id": user.plan.id,
            "nombre": user.plan.nombre,
            "max_cajeros": user.plan.max_cajeros,
            "max_grupos": user.plan.max_grupos,
        }

    return {
        "access_token": access_token,
        "refresh_token": refresh_token,
        "token_type": "bearer",
        "user": {
            "email": user.email,
            "rol": user.rol
        },
        "plan": plan_data
    }


@router.post("/refresh")
async def refresh_token(
    db: SessionDep,
    data: RefreshTokenRequest,
):
    payload = verify_refresh_token(data.refresh_token)
    if not payload:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Refresh token invalido o expirado",
        )

    email = payload.get("sub")
    result = await db.execute(select(Usuario).where(Usuario.email == email))
    user = result.scalar_one_or_none()

    if not user or not user.esta_activo:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Usuario no encontrado o inactivo",
        )

    new_access = create_access_token(data={"sub": user.email, "type": "access"})
    new_refresh = create_refresh_token(data={"sub": user.email})

    logger.info("token_refreshed", email=user.email)

    return {
        "access_token": new_access,
        "refresh_token": new_refresh,
        "token_type": "bearer",
    }


@router.post("/registro", status_code=status.HTTP_201_CREATED)
async def registrar_manager(
    data: ManagerRegisterRequest,
    request: Request,
    db: SessionDep
):
    email = data.email.strip().lower()

    if data.password != data.password_confirm:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Las contrasenas no coinciden"
        )

    result = await db.execute(select(Usuario).where(Usuario.email == email))
    existing = result.scalar_one_or_none()
    if existing:
        if existing.oauth_provider:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Este email ya esta registrado via Google. Inicia sesion con Google."
            )
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="El email ya esta registrado"
        )

    nuevo_manager = Usuario(
        email=email,
        hashed_pwd=hash_password(data.password),
        rol="manager",
        esta_activo=False
    )
    db.add(nuevo_manager)
    await db.commit()

    token = create_verification_token(email)
    frontend_url = os.getenv("FRONTEND_URL", str(request.base_url).rstrip("/"))
    await asyncio.to_thread(
        AlertService.enviar_email_verificacion,
        email,
        token,
        frontend_url
    )

    logger.info("manager_registered", email=email)
    return {"message": "Cuenta creada. Revisa tu email para verificarla."}


@router.post("/verificar-email")
async def verificar_email(
    data: VerificarEmailRequest,
    db: SessionDep
):
    email = verify_verification_token(data.token)
    if not email:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Token invalido o expirado. Solicita un nuevo registro."
        )

    result = await db.execute(select(Usuario).where(Usuario.email == email))
    usuario = result.scalar_one_or_none()

    if not usuario:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Usuario no encontrado"
        )

    if usuario.esta_activo:
        return {"message": "La cuenta ya estaba verificada. Puedes iniciar sesion."}

    usuario.esta_activo = True
    await db.commit()

    logger.info("email_verified", email=email)
    return {"message": "Cuenta verificada. Ya puedes iniciar sesion."}


@router.post("/recuperar-password")
async def recuperar_password(
    data: RecuperarPasswordRequest,
    request: Request,
    db: SessionDep
):
    email = data.email.strip().lower()

    result = await db.execute(
        select(Usuario).where(Usuario.email == email)
    )
    usuario = result.scalar_one_or_none()

    if usuario and usuario.esta_activo:
        # ponytail: OAuth users without password get no email, but response is the same
        if not usuario.hashed_pwd:
            logger.info("password_reset_skipped_oauth", email=email)
        else:
            token = create_reset_token(email)
            frontend_url = os.getenv("FRONTEND_URL", str(request.base_url).rstrip("/"))
            await asyncio.to_thread(
                AlertService.enviar_email_reset_password,
                email,
                token,
                frontend_url
            )
            logger.info("password_reset_requested", email=email)

    return {"message": "Si el email esta registrado, recibiras un enlace de recuperacion en breve."}


@router.post("/reset-password")
async def reset_password(
    data: ResetPasswordRequest,
    db: SessionDep
):
    if data.password != data.password_confirm:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Las contrasenas no coinciden"
        )

    email = verify_reset_token(data.token)
    if not email:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Token invalido o expirado. Solicita un nuevo enlace de recuperacion."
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

    usuario.hashed_pwd = hash_password(data.password)
    await db.commit()

    logger.info("password_reset_completed", email=email)
    return {"message": "Contrasena actualizada correctamente. Ya puedes iniciar sesion."}


# ─── Google OAuth ───────────────────────────────────────────────────────────────
FRONTEND_URL = os.getenv("FRONTEND_URL", "http://localhost:5173")


@router.get("/google/login")
async def google_login():
    state = generate_oauth_state()

    from urllib.parse import urlencode
    params = urlencode({
        "client_id": os.getenv("GOOGLE_CLIENT_ID", ""),
        "redirect_uri": os.getenv("GOOGLE_REDIRECT_URI", "http://localhost:8000/auth/google/callback"),
        "response_type": "code",
        "scope": "openid email profile",
        "state": state,
        "access_type": "online",
    })
    auth_url = f"https://accounts.google.com/o/oauth2/v2/auth?{params}"

    response = RedirectResponse(url=auth_url, status_code=302)
    response.set_cookie(
        key="oauth_state",
        value=state,
        httponly=True,
        secure=False,
        samesite="lax",
        max_age=300,
    )
    return response


@router.get("/google/callback")
async def google_callback(code: str, state: str, request: Request, db: SessionDep):
    if not verify_oauth_state(state):
        raise HTTPException(status_code=400, detail="State invalido o expirado")
    cookie_state = request.cookies.get("oauth_state")
    if not cookie_state or cookie_state != state:
        raise HTTPException(status_code=400, detail="State no coincide")

    try:
        user_info = await verify_google_token(code)
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No se pudo autenticar con Google",
        )
    if not user_info or not user_info.get("email"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No se pudo autenticar con Google",
        )

    email = user_info["email"]
    oauth_provider = user_info["oauth_provider"]
    oauth_id = user_info["oauth_id"]

    result = await db.execute(
        select(Usuario).where(Usuario.email == email)
    )
    user = result.scalar_one_or_none()

    if user:
        if user.oauth_provider and user.oauth_provider != oauth_provider:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Este email ya esta registrado con otro proveedor OAuth",
            )
        user.oauth_provider = user.oauth_provider or oauth_provider
        user.oauth_id = user.oauth_id or oauth_id
        user.nombre = user.nombre or user_info.get("nombre")
        user.avatar_url = user.avatar_url or user_info.get("avatar_url")
        if not user.esta_activo:
            user.esta_activo = True
    else:
        user = Usuario(
            email=email,
            hashed_pwd=None,
            rol="manager",
            esta_activo=True,
            oauth_provider=oauth_provider,
            oauth_id=oauth_id,
            nombre=user_info.get("nombre"),
            avatar_url=user_info.get("avatar_url"),
        )
        db.add(user)

    await db.commit()
    await db.refresh(user)

    access_token = create_access_token(data={"sub": user.email, "type": "access"})
    refresh_token = create_refresh_token(data={"sub": user.email})

    logger.info("oauth_login_successful", email=user.email, provider=oauth_provider)

    from urllib.parse import urlencode
    params = urlencode({
        "access_token": access_token,
        "refresh_token": refresh_token,
        "email": user.email,
        "rol": user.rol,
    })
    redirect_url = f"{FRONTEND_URL}/auth/callback?{params}"
    return RedirectResponse(url=redirect_url, status_code=302)



@router.get("/me")
async def get_me(user: Usuario = Depends(get_current_user)):
    return {
        "email": user.email,
        "rol": user.rol,
        "nombre": user.nombre,
        "avatar_url": user.avatar_url,
        "oauth_provider": user.oauth_provider,
    }
