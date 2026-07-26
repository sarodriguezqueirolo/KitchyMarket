"""add pagos table

Revision ID: 4d989fde93ff
Revises: 22b6d04c2512
Create Date: 2026-07-26 13:06:37.338099

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = '4d989fde93ff'
down_revision: Union[str, Sequence[str], None] = '22b6d04c2512'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table('pagos',
        sa.Column('id', sa.Integer(), autoincrement=True, nullable=False),
        sa.Column('usuario_id', sa.Integer(), nullable=False),
        sa.Column('suscripcion_id', sa.Integer(), nullable=True),
        sa.Column('plan_nombre', sa.String(length=50), nullable=False),
        sa.Column('monto', sa.Float(), nullable=False),
        sa.Column('moneda', sa.String(length=10), nullable=False),
        sa.Column('metodo', sa.String(length=20), nullable=False),
        sa.Column('gateway_pago_id', sa.String(length=255), nullable=True),
        sa.Column('hosted_invoice_url', sa.String(length=500), nullable=True),
        sa.Column('estado', sa.String(length=20), nullable=False, server_default='completed'),
        sa.Column('creado_en', sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.ForeignKeyConstraint(['usuario_id'], ['usuarios.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['suscripcion_id'], ['suscripciones.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )


def downgrade() -> None:
    op.drop_table('pagos')
