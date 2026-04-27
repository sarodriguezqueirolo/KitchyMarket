"""Seed de usuario administrador

Ejecutar con: python -m migrations.seed_usuario_admin
"""
import asyncio
from sqlalchemy import select
from src.db.connection import AsyncSessionLocal
from src.db.models import Usuario
from src.services.auth import hash_password


async def seed_admin():
    async with AsyncSessionLocal() as db:
        result = await db.execute(
            select(Usuario).where(Usuario.email == "admin@ejemplo.com")
        )
        existing = result.scalar_one_or_none()

        if existing:
            print(f"Ya existe usuario: admin@ejemplo.com")
            return

        hashed_pwd = hash_password("admin123")
        admin = Usuario(
            email="admin@ejemplo.com",
            hashed_pwd=hashed_pwd,
            rol="admin",
            esta_activo=True
        )
        db.add(admin)
        await db.commit()
        print(f"Creado usuario admin: admin@ejemplo.com (contraseña: admin123)")


if __name__ == "__main__":
    asyncio.run(seed_admin())