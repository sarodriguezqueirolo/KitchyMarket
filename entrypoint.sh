#!/bin/sh
set -e

echo "Creando tablas desde modelos..."
uv run python3 -c "
import asyncio
from src.db.connection import engine
from src.db.models import Base

async def create():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

asyncio.run(create())
"

echo "Ejecutando seeds..."
uv run python3 seeds.py

echo "Marcando migraciones como aplicadas..."
uv run alembic stamp head

echo "Iniciando servidor..."
exec uv run uvicorn main:app --host 0.0.0.0 --port 8000