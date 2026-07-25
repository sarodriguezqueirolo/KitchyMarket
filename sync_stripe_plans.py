"""
Synchronizes local Plan records with Stripe Products & Prices.
Creates Stripe products and prices for plans that don't have a stripe_price_id.
Run: uv run python3 sync_stripe_plans.py
"""
import asyncio
import os
import stripe
from sqlalchemy import select

stripe.api_key = os.getenv("STRIPE_SECRET_KEY", "")
if not stripe.api_key:
    print("ERROR: STRIPE_SECRET_KEY not set")
    exit(1)

from src.db.connection import AsyncSessionLocal
from src.db.models import Plan


async def sync():
    async with AsyncSessionLocal() as db:
        result = await db.execute(select(Plan))
        plans = result.scalars().all()

        for plan in plans:
            if plan.stripe_price_id:
                try:
                    price = stripe.Price.retrieve(plan.stripe_price_id)
                    print(f"  ✓ {plan.nombre}: price {price.id} exists")
                    continue
                except stripe.StripeError:
                    print(f"  ~ {plan.nombre}: price {plan.stripe_price_id} invalid, recreating...")

            product = stripe.Product.create(
                name=plan.nombre.capitalize(),
                description=f"Plan {plan.nombre}: {plan.max_cajeros} cajeros, {plan.max_grupos} grupos",
                metadata={"plan_id": str(plan.id)},
            )

            interval = "month" if plan.intervalo == "monthly" else "year"
            price = stripe.Price.create(
                product=product.id,
                unit_amount=int(round(plan.precio * 100)),
                currency=plan.moneda.lower(),
                recurring={"interval": interval},
            )

            plan.stripe_price_id = price.id
            print(f"  ✓ {plan.nombre}: product={product.id}, price={price.id}")

        await db.commit()
        print("\nAll plans synced to Stripe.")


asyncio.run(sync())
