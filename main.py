import structlog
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

# Middleware para capturar excepciones no controladas y loguearlas en JSON
@app.middleware("http")
async def exception_logging_middleware(request: Request, call_next):
    try:
        return await call_next(request)
    except Exception as e:
        # Logueamos la excepción no controlada con structlog
        logger.error(
            "unhandled_exception",
            path=request.url.path,
            method=request.method,
            exception=type(e).__name__,
            exc_info=True # Esto añade el traceback al log
        )
        return JSONResponse(
            status_code=500,
            content={"detail": "Internal Server Error"}
        )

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
async def health_check():
    async with AsyncSessionLocal() as db:
        await db.execute(text("SELECT 1"))
    return {"status": "healthy"}
