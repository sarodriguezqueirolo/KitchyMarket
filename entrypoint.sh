#!/bin/sh
set -e

echo "Ejecutando seeds..."
uv run python3 seeds.py

echo "Marcando migraciones como aplicadas..."
uv run alembic stamp head

echo "Iniciando servidor..."
exec uv run uvicorn main:app --host 0.0.0.0 --port 8000