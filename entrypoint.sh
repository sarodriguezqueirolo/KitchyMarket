#!/bin/sh
set -e

echo "Ejecutando migraciones..."
uv run alembic upgrade head

echo "Iniciando servidor..."
exec fastapi run main.py --host 0.0.0.0 --port 8000