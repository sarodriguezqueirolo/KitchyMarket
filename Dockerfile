FROM ghcr.io/astral-sh/uv:debian-slim

WORKDIR /app

COPY pyproject.toml uv.lock /app/

RUN uv sync --no-build --frozen

COPY . /app/

EXPOSE 8000

#CMD ["uv", "run", "--no-build", "fastapi", "dev", "--host", "0.0.0.0", "--port", "8000"]
ENTRYPOINT ["sh", "entrypoint.sh"]