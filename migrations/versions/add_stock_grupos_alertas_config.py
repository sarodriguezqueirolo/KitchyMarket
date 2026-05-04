# migrations/versions/add_stock_grupos_y_alertas_config.py

"""Add stock_grupos table, rename stock_group_id and add alert config to usuarios

Revision ID: add_stock_grupos_alertas_config
Revises: 204a3227abc2
Create Date: 2026-05-03
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = 'add_stock_grupos_alertas_config'
down_revision: Union[str, Sequence[str], None] = '204a3227abc2'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # 1. Nueva tabla stock_grupos
    op.create_table(
        "stock_grupos",
        sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column("nombre", sa.String(100), nullable=False),
        sa.Column("descripcion", sa.String(255), nullable=True),
        sa.Column(
            "created_by_id", sa.Integer(),
            sa.ForeignKey("usuarios.id", ondelete="SET NULL"),
            nullable=True
        ),
        sa.Column("created_at", sa.DateTime(), server_default=sa.func.now(), nullable=False),
        sa.UniqueConstraint("nombre", name="uq_stock_grupos_nombre"),
    )

    # 2. Renombrar stock_group_id → grupo_id y añadir FK
    #    Los datos existentes (si los hay) se conservan por el rename
    op.alter_column("productos", "stock_group_id", new_column_name="grupo_id")
    op.create_foreign_key(
        "fk_productos_grupo_id",
        "productos", "stock_grupos",
        ["grupo_id"], ["id"],
        ondelete="SET NULL",
    )

    # 3. Columnas de config de alertas en usuarios
    op.add_column("usuarios", sa.Column("alerta_email", sa.String(255), nullable=True))
    op.add_column("usuarios", sa.Column(
        "alerta_email_activo", sa.Boolean(),
        server_default="false", nullable=False
    ))
    op.add_column("usuarios", sa.Column("alerta_whatsapp", sa.String(30), nullable=True))
    op.add_column("usuarios", sa.Column("alerta_whatsapp_key", sa.String(100), nullable=True))
    op.add_column("usuarios", sa.Column(
        "alerta_whatsapp_activo", sa.Boolean(),
        server_default="false", nullable=False
    ))
    op.add_column("usuarios", sa.Column(
        "alerta_grupo_id", sa.Integer(),
        sa.ForeignKey("stock_grupos.id", ondelete="SET NULL"),
        nullable=True
    ))


def downgrade() -> None:
    # Revertir en orden inverso
    for col in [
        "alerta_grupo_id", "alerta_whatsapp_activo", "alerta_whatsapp_key",
        "alerta_whatsapp", "alerta_email_activo", "alerta_email"
    ]:
        op.drop_column("usuarios", col)

    op.drop_constraint("fk_productos_grupo_id", "productos", type_="foreignkey")
    op.alter_column("productos", "grupo_id", new_column_name="stock_group_id")

    op.drop_table("stock_grupos")