"""Add ON DELETE CASCADE to orden_detalles.plato_id

Revision ID: add_cascade_plato_orden_detalle
Revises: f8f7e9918fa2_crear_tabla_usuarios
Create Date: 2026-04-29
"""

from alembic import op
import sqlalchemy as sa

revision = "add_cascade_plato_orden_detalle"
down_revision = "add_planes_and_usuariorelations"
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Drop existing FK constraint and create new one with CASCADE
    with op.batch_alter_table("orden_detalles") as batch_op:
        batch_op.drop_constraint("orden_detalles_plato_id_fkey", type_="foreignkey")
        batch_op.create_foreign_key(
            "orden_detalles_plato_id_fkey",
            "platos",
            ["plato_id"],
            ["id"],
            ondelete="CASCADE",
        )


def downgrade() -> None:
    # Revert to FK without CASCADE
    with op.batch_alter_table("orden_detalles") as batch_op:
        batch_op.drop_constraint("orden_detalles_plato_id_fkey", type_="foreignkey")
        batch_op.create_foreign_key(
            "orden_detalles_plato_id_fkey",
            "platos",
            ["plato_id"],
            ["id"],
        )
