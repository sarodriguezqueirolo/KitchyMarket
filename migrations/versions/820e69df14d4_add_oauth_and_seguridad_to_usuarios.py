"""add_oauth_and_seguridad_to_usuarios

Revision ID: 820e69df14d4
Revises: cc3a887158ed
Create Date: 2026-07-31 12:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '820e69df14d4'
down_revision: Union[str, Sequence[str], None] = '729f498904b3765d'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.alter_column('usuarios', 'hashed_pwd',
                    existing_type=sa.String(255),
                    nullable=True)
    op.add_column('usuarios', sa.Column('oauth_provider', sa.String(20), nullable=True))
    op.add_column('usuarios', sa.Column('oauth_id', sa.String(100), nullable=True))
    op.add_column('usuarios', sa.Column('nombre', sa.String(100), nullable=True))
    op.add_column('usuarios', sa.Column('avatar_url', sa.Text(), nullable=True))
    op.execute("CREATE UNIQUE INDEX uq_usuarios_oauth ON usuarios (oauth_provider, oauth_id) WHERE oauth_provider IS NOT NULL AND oauth_id IS NOT NULL")


def downgrade() -> None:
    op.execute('DROP INDEX IF EXISTS uq_usuarios_oauth')
    op.drop_column('usuarios', 'avatar_url')
    op.drop_column('usuarios', 'nombre')
    op.drop_column('usuarios', 'oauth_id')
    op.drop_column('usuarios', 'oauth_provider')
    op.alter_column('usuarios', 'hashed_pwd',
                    existing_type=sa.String(255),
                    nullable=False)
