"""add_unique_gateway_suscripcion_id

Revision ID: 22b6d04c2512
Revises: cc3a887158ed
Create Date: 2026-07-24 17:16:37.169912

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = '22b6d04c2512'
down_revision: Union[str, Sequence[str], None] = 'cc3a887158ed'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_unique_constraint(
        'uq_suscripciones_gateway_suscripcion_id',
        'suscripciones',
        ['gateway_suscripcion_id']
    )


def downgrade() -> None:
    op.drop_constraint(
        'uq_suscripciones_gateway_suscripcion_id',
        'suscripciones',
        type_='unique'
    )
