#!/bin/sh
set -e

echo "Contenido de .venv/bin:"
ls /app/.venv/bin/

echo "Iniciando servidor..."
exec /app/.venv/bin/fastapi run main.py --host 0.0.0.0 --port 8000