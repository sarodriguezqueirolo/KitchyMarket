from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    """
    Carga y valida las variables de entorno definidas en el archivo .env.
    Utiliza pydantic-settings para garantizar que la app no arranque si faltan datos críticos.
    """
    POSTGRES_USER: str
    POSTGRES_PASSWORD: str
    POSTGRES_DB: str

    SECRET_KEY: str

    ALLOWED_ORIGINS: str = "http://localhost:5173"
    DEBUG: bool = True
    STRIPE_SECRET_KEY: str = ""
    STRIPE_WEBHOOK_SECRET: str = ""
    STRIPE_PUBLISHABLE_KEY: str = ""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore"
    )

# Instancia global de configuración
CONFIG = Settings()