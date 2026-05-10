"""cambiar ondelete rendimiento_id a RESTRICT en plato_ingredientes

Revision ID: cambiar_ondelete_rendimiento
Revises: 6d24a91577fe
Create Date: 2026-05-10 17:27:29
"""
from alembic import op

revision = 'cambiar_ondelete_rendimiento'
down_revision = '6d24a91577fe'
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Eliminar la FK existente con SET NULL
    op.drop_constraint(
        'plato_ingredientes_rendimiento_id_fkey',
        'plato_ingredientes',
        type_='foreignkey'
    )
    # Recrear con RESTRICT
    op.create_foreign_key(
        'plato_ingredientes_rendimiento_id_fkey',
        'plato_ingredientes',
        'rendimientos_alimento',
        ['rendimiento_id'],
        ['id'],
        ondelete='RESTRICT'
    )


def downgrade() -> None:
    # Revertir a SET NULL si es necesario
    op.drop_constraint(
        'plato_ingredientes_rendimiento_id_fkey',
        'plato_ingredientes',
        type_='foreignkey'
    )
    op.create_foreign_key(
        'plato_ingredientes_rendimiento_id_fkey',
        'plato_ingredientes',
        'rendimientos_alimento',
        ['rendimiento_id'],
        ['id'],
        ondelete='SET NULL'
    )
