import structlog
import time
import uuid
import asyncio
from dotenv import load_dotenv
from fastapi import FastAPI, Request
from sqlalchemy import text

load_dotenv()

import os

_REQUIRED = ["SECRET_KEY", "DATABASE_URL", "BREVO_API_KEY", "SMTP_USER"]
_missing = [v for v in _REQUIRED if not os.getenv(v)]
if _missing:
    raise RuntimeError(f"Missing required environment variables: {', '.join(_missing)}")
from fastapi.responses import JSONResponse
from contextlib import asynccontextmanager
from fastapi.middleware.cors import CORSMiddleware
from src.config import CONFIG
from src.db.connection import init_db, AsyncSessionLocal
from src.routers import (
    productos,
    platos,
    ordenes,
    auth,
    admin_usuarios,
    manager_usuarios,
    admin_cajeros,
    stock_grupos,
    manager_alertas,
    rendimientos,
    admin_alertas,
    payments,
    onboarding
)
from src.utils.logging import setup_logging
from src.services.scheduler import start_scheduler, stop_scheduler

setup_logging()
logger = structlog.get_logger()


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("server_startup", message="El servidor se está iniciando...")
    await init_db()
    start_scheduler()
    yield
    stop_scheduler()
    logger.info("server_shutdown", message="El servidor se está deteniendo...")


app = FastAPI(
    title="Sistema de Inventario Gastronómico",
    description="API para gestionar productos, recetas y ventas con descuento automático de stock.",
    version="1.0.0",
    lifespan=lifespan,
    debug=CONFIG.DEBUG
)


# ─── Observability Middleware (contexto, logging, errores) ────────────────────
# Combina tres responsabilidades en un solo middleware para evitar overhead:
# 1. Vincular request_id y client_ip al contexto de structlog
# 2. Loguear cada request con método, path, status y duración
# 3. Capturar excepciones no manejadas

@app.middleware("http")
async def observability_middleware(request: Request, call_next):
    request_id = str(uuid.uuid4())[:8]
    client_ip = request.headers.get("X-Forwarded-For", "").split(",")[0].strip() or request.client.host if request.client else "unknown"
    structlog.contextvars.bind_contextvars(request_id=request_id, client_ip=client_ip)

    start_time = time.monotonic()
    try:
        response = await call_next(request)
        duration_ms = round((time.monotonic() - start_time) * 1000)
        logger.info(
            "request",
            method=request.method,
            path=request.url.path,
            status=response.status_code,
            duration_ms=duration_ms,
        )
        return response
    except Exception as e:
        duration_ms = round((time.monotonic() - start_time) * 1000)
        logger.error(
            "unhandled_exception",
            method=request.method,
            path=request.url.path,
            duration_ms=duration_ms,
            exception=type(e).__name__,
            exc_info=True,
        )
        return JSONResponse(
            status_code=500,
            content={"detail": "Internal Server Error"}
        )
    finally:
        structlog.contextvars.clear_contextvars()


# ─── Rate Limiting Middleware ────────────────────────────────────────────────
from src.services.security import _rate_limiter, get_client_ip

_rate_limited_paths = {"/auth/login", "/auth/registro", "/auth/recuperar-password"}

@app.middleware("http")
async def rate_limit_middleware(request: Request, call_next):
    if request.url.path in _rate_limited_paths:
        client_ip = get_client_ip(request)
        if not _rate_limiter.is_allowed(client_ip):
            return JSONResponse(
                status_code=429,
                content={"detail": "Demasiadas solicitudes. Intenta de nuevo en un minuto."}
            )
    return await call_next(request)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CONFIG.ALLOWED_ORIGINS.split(","),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(productos.router)
app.include_router(platos.router)
app.include_router(ordenes.router)
app.include_router(admin_usuarios.router)
app.include_router(manager_usuarios.router)
app.include_router(admin_cajeros.router)
app.include_router(stock_grupos.router)
app.include_router(manager_alertas.router)
app.include_router(rendimientos.router)
app.include_router(admin_alertas.router)
app.include_router(payments.router)
app.include_router(onboarding.router)

@app.get("/")
def main():
    return {"message": "API de Inventario Gastronómico funcionando correctamente"}


@app.get("/health")
def health_check():
    return {"status": "healthy"}


@app.get("/health/ready")
async def health_ready():
    """Health check de disponibilidad: verifica DB + servicios externos."""
    import httpx
    checks = {"database": False, "brevo": False, "stripe": False}

    # 1. Database
    try:
        async with AsyncSessionLocal() as db:
            await asyncio.wait_for(
                db.execute(text("SELECT 1")), timeout=5.0
            )
        checks["database"] = True
    except Exception:
        pass

    # 2. Brevo API (ping al endpoint de account)
    brevo_key = os.getenv("BREVO_API_KEY")
    if brevo_key:
        try:
            async with httpx.AsyncClient(timeout=5.0) as client:
                resp = await client.get(
                    "https://api.brevo.com/v3/account",
                    headers={"api-key": brevo_key},
                )
            checks["brevo"] = resp.status_code == 200
        except Exception:
            pass
    else:
        checks["brevo"] = None  # No configurado

    # 3. Stripe (verificar que la API key esté configurada)
    checks["stripe"] = bool(CONFIG.STRIPE_SECRET_KEY)

    all_ok = all(v is not False for v in checks.values())
    return {
        "status": "ready" if all_ok else "degraded",
        "checks": checks,
    }
