"""add_grupo_id_to_cajeros_and_platos

Revision ID: add_grupo_cajero_plato
Revises: add_max_grupos_to_planes
Create Date: 2025-...
"""
from alembic import op
import sqlalchemy as sa

revision = 'add_grupo_cajero_plato'
down_revision = 'add_max_grupos_to_planes'
branch_labels = None
depends_on = None


def upgrade() -> None:
    # grupo_id en usuarios (para cajeros)
    op.add_column(
        'usuarios',
        sa.Column('grupo_id', sa.Integer(), nullable=True)
    )
    op.create_foreign_key(
        'fk_usuarios_grupo_id_stock_grupos',
        'usuarios', 'stock_grupos',
        ['grupo_id'], ['id'],
        ondelete='SET NULL'
    )

    # grupo_id en platos (Opción A elegida)
    op.add_column(
        'platos',
        sa.Column('grupo_id', sa.Integer(), nullable=True)
    )
    op.create_foreign_key(
        'fk_platos_grupo_id_stock_grupos',
        'platos', 'stock_grupos',
        ['grupo_id'], ['id'],
        ondelete='SET NULL'
    )


def downgrade() -> None:
    op.drop_constraint('fk_platos_grupo_id_stock_grupos', 'platos', type_='foreignkey')
    op.drop_column('platos', 'grupo_id')
    op.drop_constraint('fk_usuarios_grupo_id_stock_grupos', 'usuarios', type_='foreignkey')
    op.drop_column('usuarios', 'grupo_id')