# migrations/versions/add_max_grupos_to_planes.py

"""Add max_grupos to planes table

Revision ID: add_max_grupos_to_planes
Revises: add_stock_grupos_alertas_config
Create Date: 2026-05-03
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = 'add_max_grupos_to_planes'
down_revision: Union[str, Sequence[str], None] = 'add_stock_grupos_alertas_config'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("planes", sa.Column("max_grupos", sa.Integer(), server_default="1", nullable=False))

    # Actualizar valores por plan
    op.execute("UPDATE planes SET max_grupos = 1 WHERE nombre = 'básico'")
    op.execute("UPDATE planes SET max_grupos = 2 WHERE nombre = 'profesional'")
    op.execute("UPDATE planes SET max_grupos = 5 WHERE nombre = 'enterprise'")


def downgrade() -> None:
    op.drop_column("planes", "max_grupos")