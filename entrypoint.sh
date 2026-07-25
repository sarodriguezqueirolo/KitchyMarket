#!/bin/sh
set -e
echo "Aplicando migraciones..."
uv run alembic upgrade head
echo "Ejecutando seeds..."
uv run python3 -m migrations.seeds
echo "Iniciando servidor..."
exec uv run fastapi dev --host 0.0.0.0 --port 8000