"""Seed de planes de suscripción

Ejecutar con: python -m migrations.seed_planes
"""
import asyncio
from sqlalchemy import select
from src.db.connection import AsyncSessionLocal
from src.db.models import Plan


PLANES = [
    {"nombre": "básico", "max_cajeros": 2},
    {"nombre": "profesional", "max_cajeros": 4},
    {"nombre": "enterprise", "max_cajeros": 10},
]


async def seed_planes():
    async with AsyncSessionLocal() as db:
        for plan_data in PLANES:
            result = await db.execute(
                select(Plan).where(Plan.nombre == plan_data["nombre"])
            )
            existing = result.scalar_one_or_none()

            if not existing:
                plan = Plan(**plan_data)
                db.add(plan)
                print(f"Creado plan: {plan_data['nombre']} (max {plan_data['max_cajeros']} cajeros)")
            else:
                print(f"Ya existe plan: {plan_data['nombre']}")

        await db.commit()
        print("Seed de planes completado")


if __name__ == "__main__":
    asyncio.run(seed_planes())