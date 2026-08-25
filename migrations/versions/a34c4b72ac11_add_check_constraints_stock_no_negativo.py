"""add check constraints stock no negativo

Revision ID: a34c4b72ac11
Revises: 820e69df14d4
Create Date: 2026-08-25 21:09:28.425612

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'a34c4b72ac11'
down_revision: Union[str, Sequence[str], None] = '820e69df14d4'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    # Limpieza defensiva: datos sucios existentes romperían el ADD CONSTRAINT
    op.execute("UPDATE productos SET cantidad = 0 WHERE cantidad < 0")
    op.execute("UPDATE rendimientos_alimento SET stock_trabajado = 0 WHERE stock_trabajado < 0")
    op.create_check_constraint(
        "ck_productos_cantidad_no_negativa", "productos", "cantidad >= 0"
    )
    op.create_check_constraint(
        "ck_rendimientos_stock_trabajado_no_negativa",
        "rendimientos_alimento", "stock_trabajado >= 0",
    )


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_constraint("ck_productos_cantidad_no_negativa", "productos", type_="check")
    op.drop_constraint("ck_rendimientos_stock_trabajado_no_negativa", "rendimientos_alimento", type_="check")
