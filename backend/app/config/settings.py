import os
from dotenv import load_dotenv

load_dotenv()


class Settings:
    """Centraliza as variáveis de ambiente da aplicação."""

    def __init__(self) -> None:
        self.db_host: str = os.getenv("DB_HOST")
        self.db_port: int = int(os.getenv("DB_PORT"))
        self.db_user: str = os.getenv("DB_USER")
        self.db_password: str = os.getenv("DB_PASSWORD")
        self.db_name: str = os.getenv("DB_NAME")

        self.jwt_secret: str = os.getenv("JWT_SECRET")
        self.jwt_algorithm: str = os.getenv("JWT_ALGORITHM")
        self.jwt_expire_minutes: int = int(os.getenv("JWT_EXPIRE_MINUTES"))


settings = Settings()