#!/bin/sh
set -e

. /app/.venv/bin/activate

echo "Creando tablas..."
python3 -c "
import asyncio
from src.db.connection import engine
from src.db.models import Base

async def create():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

asyncio.run(create())
"

echo "Iniciando servidor..."
sleep 5
exec uv run uvicorn main:app --host 0.0.0.0 --port 8000