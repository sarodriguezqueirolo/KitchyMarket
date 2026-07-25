import asyncio
from sqlalchemy import select
from src.db.connection import AsyncSessionLocal
from src.db.models import Usuario, Plan
from src.services.auth import hash_password


async def seed():
    async with AsyncSessionLocal() as db:

        # Seed planes
        planes = [
            {'nombre': 'básico', 'max_cajeros': 2, 'max_grupos': 1, 'precio': 9.99, 'moneda': 'EUR', 'intervalo': 'monthly'},
            {'nombre': 'profesional', 'max_cajeros': 4, 'max_grupos': 2, 'precio': 19.99, 'moneda': 'EUR', 'intervalo': 'monthly'},
            {'nombre': 'enterprise', 'max_cajeros': 10, 'max_grupos': 5, 'precio': 49.99, 'moneda': 'EUR', 'intervalo': 'monthly'},
        ]
        for plan_data in planes:
            result = await db.execute(select(Plan).where(Plan.nombre == plan_data['nombre']))
            if not result.scalar_one_or_none():
                db.add(Plan(**plan_data))
                print(f"Plan creado: {plan_data['nombre']}")

        # Seed admin
        result = await db.execute(select(Usuario).where(Usuario.email == 'admin@admin.com'))
        if not result.scalar_one_or_none():
            db.add(Usuario(
                email='admin@admin.com',
                hashed_pwd=hash_password('admin123'),
                rol='admin',
                esta_activo=True
            ))
            print("Admin creado")

        await db.commit()
        print("Seeds completados")


if __name__ == "__main__":
    asyncio.run(seed())