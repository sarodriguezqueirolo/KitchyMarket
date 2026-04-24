"""add_planes_and_usuariorelations

Revision ID: add_planes_and_usuariorelations
Revises: f8f7e9918fa2
Create Date: 2026-04-24 00:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = 'add_planes_and_usuariorelations'
down_revision: Union[str, Sequence[str], None] = 'f8f7e9918fa2'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        'planes',
        sa.Column('id', sa.Integer(), autoincrement=True, nullable=False),
        sa.Column('nombre', sa.String(length=50), nullable=False),
        sa.Column('max_cajeros', sa.Integer(), nullable=False),
        sa.PrimaryKeyConstraint('id', name=op.f('planes_pkey')),
        sa.UniqueConstraint('nombre', name=op.f('planes_nombre_key'))
    )

    op.add_column('usuarios', sa.Column('plan_id', sa.Integer(), nullable=True))
    op.add_column('usuarios', sa.Column('manager_id', sa.Integer(), nullable=True))

    op.create_foreign_key(
        'usuarios_plan_fk', 'usuarios', 'planes',
        ['plan_id'], ['id']
    )
    op.create_foreign_key(
        'usuarios_manager_fk', 'usuarios', 'usuarios',
        ['manager_id'], ['id']
    )


def downgrade() -> None:
    op.drop_constraint('usuarios_manager_fk', 'usuarios', type_='foreignkey')
    op.drop_constraint('usuarios_plan_fk', 'usuarios', type_='foreignkey')

    op.drop_column('usuarios', 'manager_id')
    op.drop_column('usuarios', 'plan_id')

    op.drop_table('planes')