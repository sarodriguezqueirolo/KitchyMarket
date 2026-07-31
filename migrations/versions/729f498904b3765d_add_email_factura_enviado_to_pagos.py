"""add email_factura_enviado to pagos

Revision ID: 729f498904b3765d
Revises: 4d989fde93ff
Create Date: 2026-07-31

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = '729f498904b3765d'
down_revision: Union[str, Sequence[str], None] = '4d989fde93ff'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column('pagos', sa.Column('email_factura_enviado', sa.Boolean(), nullable=False, server_default=sa.false()))


def downgrade() -> None:
    op.drop_column('pagos', 'email_factura_enviado')
