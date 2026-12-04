from typing import Generator
import pymysql
from pymysql.connections import Connection
from pymysql.cursors import DictCursor
from app.config.settings import Settings, settings


class DatabaseManager:
    """Gerencia conexões com o MySQL usando DictCursor (retorna dicionários)."""

    def __init__(self, config: Settings) -> None:
        self._config = config

    def create_connection(self) -> Connection:
        return pymysql.connect(
            host=self._config.db_host,
            port=self._config.db_port,
            user=self._config.db_user,
            password=self._config.db_password,
            database=self._config.db_name,
            charset="utf8mb4",
            cursorclass=DictCursor,
            autocommit=False,
        )


db_manager = DatabaseManager(settings)


def get_db() -> Generator[Connection, None, None]:
    """Dependência do FastAPI: abre conexão por requisição e garante fechamento."""
    conn = db_manager.create_connection()
    try:
        yield conn
    finally:
        conn.close()