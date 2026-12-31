FROM ghcr.io/astral-sh/uv:debian-slim

WORKDIR /app

COPY pyproject.toml uv.lock /app/

# Pin de Python: sin esto uv resuelve la última versión que cumpla
# requires-python (>=3.13) y hoy descarga CPython 3.15, para el cual
# asyncpg 0.31.0 no tiene wheel -> falla con --no-build.
ENV UV_PYTHON=3.13

RUN uv sync --no-build --frozen

COPY . /app/

EXPOSE 8000

#CMD ["uv", "run", "--no-build", "fastapi", "dev", "--host", "0.0.0.0", "--port", "8000"]
ENTRYPOINT ["sh", "entrypoint.sh"]