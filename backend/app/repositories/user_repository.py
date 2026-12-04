from typing import Optional
from pymysql.connections import Connection


class UserRepository:
    """Isola operações SQL das tabelas perfis e empresas."""

    def __init__(self, db: Connection) -> None:
        self._db = db

    def find_by_email(self, email: str) -> Optional[dict]:
        sql = """
            SELECT id, nome, email, senha_hash, role, saldo_pontos, ativo
            FROM perfis
            WHERE email = %s
        """
        with self._db.cursor() as cursor:
            cursor.execute(sql, (email,))
            return cursor.fetchone()

    def find_by_id(self, user_id: int) -> Optional[dict]:
        sql = """
            SELECT p.id, p.nome, p.email, p.role, p.cpf_cnpj, p.telefone, p.saldo_pontos,
                   e.id AS empresa_id, e.nome_fantasia, e.plano_saas, e.selo_verde
            FROM perfis p
            LEFT JOIN empresas e ON e.perfil_id = p.id
            WHERE p.id = %s
        """
        with self._db.cursor() as cursor:
            cursor.execute(sql, (user_id,))
            return cursor.fetchone()

    def create_perfil(
        self,
        nome: str,
        email: str,
        senha_hash: str,
        role: int,
        cpf_cnpj: Optional[str],
        telefone: Optional[str],
    ) -> int:
        sql = """
            INSERT INTO perfis (nome, email, senha_hash, role, cpf_cnpj, telefone)
            VALUES (%s, %s, %s, %s, %s, %s)
        """
        with self._db.cursor() as cursor:
            cursor.execute(sql, (nome, email, senha_hash, role, cpf_cnpj, telefone))
            return cursor.lastrowid

    def create_empresa(
        self,
        perfil_id: int,
        razao_social: str,
        nome_fantasia: str,
        cnpj: str,
    ) -> int:
        sql = """
            INSERT INTO empresas (perfil_id, razao_social, nome_fantasia, cnpj, plano_saas, selo_verde)
            VALUES (%s, %s, %s, %s, 1, TRUE)
        """
        with self._db.cursor() as cursor:
            cursor.execute(sql, (perfil_id, razao_social, nome_fantasia, cnpj))
            return cursor.lastrowid