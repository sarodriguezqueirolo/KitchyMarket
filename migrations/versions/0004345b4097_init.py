"""init

Revision ID: 0004345b4097
Revises: 
Create Date: 2026-05-18 22:56:41.159281

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '0004345b4097'
down_revision: Union[str, Sequence[str], None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table('planes',
    sa.Column('id', sa.Integer(), autoincrement=True, nullable=False),
    sa.Column('nombre', sa.String(length=50), nullable=False),
    sa.Column('max_cajeros', sa.Integer(), nullable=False),
    sa.Column('max_grupos', sa.Integer(), nullable=False),
    sa.PrimaryKeyConstraint('id'),
    sa.UniqueConstraint('nombre')
    )
    op.create_table('stock_grupos',
    sa.Column('id', sa.Integer(), autoincrement=True, nullable=False),
    sa.Column('nombre', sa.String(length=100), nullable=False),
    sa.Column('descripcion', sa.String(length=255), nullable=True),
    sa.Column('created_by_id', sa.Integer(), nullable=True),
    sa.Column('created_at', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
    sa.PrimaryKeyConstraint('id')
    )
    op.create_table('usuarios',
    sa.Column('id', sa.Integer(), autoincrement=True, nullable=False),
    sa.Column('email', sa.String(length=100), nullable=False),
    sa.Column('hashed_pwd', sa.String(length=255), nullable=False),
    sa.Column('rol', sa.String(length=20), nullable=False),
    sa.Column('esta_activo', sa.Boolean(), nullable=False),
    sa.Column('plan_id', sa.Integer(), nullable=True),
    sa.Column('manager_id', sa.Integer(), nullable=True),
    sa.Column('alerta_email', sa.String(length=255), nullable=True),
    sa.Column('alerta_email_activo', sa.Boolean(), nullable=False),
    sa.Column('alerta_whatsapp', sa.String(length=30), nullable=True),
    sa.Column('alerta_whatsapp_key', sa.String(length=100), nullable=True),
    sa.Column('alerta_whatsapp_activo', sa.Boolean(), nullable=False),
    sa.Column('alerta_grupo_id', sa.Integer(), nullable=True),
    sa.Column('grupo_id', sa.Integer(), nullable=True),
    sa.ForeignKeyConstraint(['alerta_grupo_id'], ['stock_grupos.id'], ondelete='SET NULL'),
    sa.ForeignKeyConstraint(['grupo_id'], ['stock_grupos.id'], ondelete='SET NULL'),
    sa.ForeignKeyConstraint(['manager_id'], ['usuarios.id'], ondelete='SET NULL'),
    sa.ForeignKeyConstraint(['plan_id'], ['planes.id'], ),
    sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_usuarios_email'), 'usuarios', ['email'], unique=True)
    op.create_foreign_key('fk_stock_grupos_created_by_id', 'stock_grupos', 'usuarios', ['created_by_id'], ['id'], ondelete='SET NULL')
    op.create_table('ordenes',
    sa.Column('id', sa.Integer(), autoincrement=True, nullable=False),
    sa.Column('creado_en', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
    sa.Column('status', sa.String(length=21), nullable=False),
    sa.Column('total', sa.Float(), nullable=False),
    sa.Column('created_by_id', sa.Integer(), nullable=True),
    sa.ForeignKeyConstraint(['created_by_id'], ['usuarios.id'], ondelete='SET NULL'),
    sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_ordenes_creado_en'), 'ordenes', ['creado_en'], unique=False)
    op.create_table('platos',
    sa.Column('id', sa.Integer(), autoincrement=True, nullable=False),
    sa.Column('nombre', sa.String(length=100), nullable=False),
    sa.Column('precio_venta', sa.Float(), nullable=False),
    sa.Column('esta_activo', sa.Boolean(), nullable=False),
    sa.Column('grupo_id', sa.Integer(), nullable=True),
    sa.Column('created_by_id', sa.Integer(), nullable=True),
    sa.ForeignKeyConstraint(['created_by_id'], ['usuarios.id'], ondelete='SET NULL'),
    sa.ForeignKeyConstraint(['grupo_id'], ['stock_grupos.id'], ondelete='SET NULL'),
    sa.PrimaryKeyConstraint('id')
    )
    op.create_table('productos',
    sa.Column('id', sa.Integer(), autoincrement=True, nullable=False),
    sa.Column('nombre', sa.String(), nullable=False),
    sa.Column('unidad', sa.String(length=20), nullable=False),
    sa.Column('unidad_preferida', sa.String(length=20), nullable=True),
    sa.Column('cantidad', sa.Float(), nullable=False),
    sa.Column('reposicion', sa.Float(), nullable=False),
    sa.Column('costo_unitario', sa.Float(), nullable=False),
    sa.Column('ultima_alerta', sa.DateTime(), nullable=True),
    sa.Column('esta_activo', sa.Boolean(), nullable=False),
    sa.Column('grupo_id', sa.Integer(), nullable=True),
    sa.Column('created_by_id', sa.Integer(), nullable=True),
    sa.ForeignKeyConstraint(['created_by_id'], ['usuarios.id'], ondelete='SET NULL'),
    sa.ForeignKeyConstraint(['grupo_id'], ['stock_grupos.id'], ondelete='SET NULL'),
    sa.PrimaryKeyConstraint('id')
    )
    op.create_table('orden_detalles',
    sa.Column('id', sa.Integer(), autoincrement=True, nullable=False),
    sa.Column('orden_id', sa.Integer(), nullable=False),
    sa.Column('plato_id', sa.Integer(), nullable=False),
    sa.Column('cantidad', sa.Integer(), nullable=False),
    sa.Column('precio_unitario', sa.Float(), nullable=False),
    sa.ForeignKeyConstraint(['orden_id'], ['ordenes.id'], ondelete='CASCADE'),
    sa.ForeignKeyConstraint(['plato_id'], ['platos.id'], ondelete='CASCADE'),
    sa.PrimaryKeyConstraint('id')
    )
    op.create_table('rendimientos_alimento',
    sa.Column('id', sa.Integer(), autoincrement=True, nullable=False),
    sa.Column('producto_id', sa.Integer(), nullable=False),
    sa.Column('nombre_trabajado', sa.String(length=150), nullable=False),
    sa.Column('porcentaje_rendimiento', sa.Float(), nullable=False),
    sa.Column('stock_trabajado', sa.Float(), nullable=False),
    sa.Column('reposicion_trabajado', sa.Float(), nullable=False),
    sa.Column('grupo_id', sa.Integer(), nullable=True),
    sa.Column('created_by_id', sa.Integer(), nullable=True),
    sa.Column('created_at', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
    sa.ForeignKeyConstraint(['created_by_id'], ['usuarios.id'], ondelete='SET NULL'),
    sa.ForeignKeyConstraint(['grupo_id'], ['stock_grupos.id'], ondelete='SET NULL'),
    sa.ForeignKeyConstraint(['producto_id'], ['productos.id'], ondelete='CASCADE'),
    sa.PrimaryKeyConstraint('id')
    )
    op.create_table('plato_ingredientes',
    sa.Column('id', sa.Integer(), autoincrement=True, nullable=False),
    sa.Column('plato_id', sa.Integer(), nullable=False),
    sa.Column('producto_id', sa.Integer(), nullable=False),
    sa.Column('rendimiento_id', sa.Integer(), nullable=True),
    sa.Column('cantidad', sa.Float(), nullable=False),
    sa.Column('unidad_receta', sa.String(length=20), nullable=True),
    sa.ForeignKeyConstraint(['plato_id'], ['platos.id'], ondelete='CASCADE'),
    sa.ForeignKeyConstraint(['producto_id'], ['productos.id'], ondelete='CASCADE'),
    sa.ForeignKeyConstraint(['rendimiento_id'], ['rendimientos_alimento.id'], ondelete='RESTRICT'),
    sa.PrimaryKeyConstraint('id')
    )


def downgrade() -> None:
    op.drop_table('plato_ingredientes')
    op.drop_table('rendimientos_alimento')
    op.drop_table('orden_detalles')
    op.drop_table('productos')
    op.drop_table('platos')
    op.drop_index(op.f('ix_ordenes_creado_en'), table_name='ordenes')
    op.drop_table('ordenes')
    op.drop_index(op.f('ix_usuarios_email'), table_name='usuarios')
    op.drop_constraint('fk_stock_grupos_created_by_id', 'stock_grupos', type_='foreignkey')
    op.drop_table('usuarios')
    op.drop_table('stock_grupos')
    op.drop_table('planes')
