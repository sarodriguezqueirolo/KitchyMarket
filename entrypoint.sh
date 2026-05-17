#!/bin/sh
set -e

echo "Creando tablas desde modelos..."
uv run python3 -c "
import asyncio
from src.db.connection import engine, AsyncSessionLocal
from src.db.models import Base, Usuario
from src.services.auth import hash_password
from sqlalchemy import select

async def setup():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    
    async with AsyncSessionLocal() as db:
        result = await db.execute(select(Usuario).where(Usuario.email == 'admin@admin.com'))
        if not result.scalar_one_or_none():
            admin = Usuario(
                email='admin@admin.com',
                hashed_pwd=hash_password('admin123'),
                rol='admin',
                esta_activo=True
            )
            db.add(admin)
            await db.commit()
            print('Admin creado')

asyncio.run(setup())
"

echo "Marcando migraciones como aplicadas..."
uv run alembic stamp head

echo "Iniciando servidor..."
exec uv run uvicorn main:app --host 0.0.0.0 --port 8000