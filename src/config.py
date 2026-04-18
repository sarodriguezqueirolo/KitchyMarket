from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    """
    Carga y valida las variables de entorno definidas en el archivo .env.
    Utiliza pydantic-settings para garantizar que la app no arranque si faltan datos críticos.
    """
    POSTGRES_USER: str
    POSTGRES_PASSWORD: str
    POSTGRES_DB: str
    
    # Clave para firmar los tokens JWT (Obligatoria en el .env)
    SECRET_KEY: str

    model_config = SettingsConfigDict(
        env_file=".env", 
        env_file_encoding="utf-8",
        extra ="ignore" # Ignora variables extras que no estén definidas aquí
    )

# Instancia global de configuración
CONFIG = Settings()