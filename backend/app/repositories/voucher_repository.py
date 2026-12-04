from typing import List, Optional
from pymysql.connections import Connection


class VoucherRepository:
    """Isola operações SQL das tabelas vouchers, resgates_voucher e saldo de perfis."""

    def __init__(self, db: Connection) -> None:
        self._db = db

    def find_empresa_by_perfil_id(self, perfil_id: int) -> Optional[dict]:
        sql = """
            SELECT id, perfil_id, nome_fantasia, plano_saas, selo_verde
            FROM empresas
            WHERE perfil_id = %s
        """
        with self._db.cursor() as cursor:
            cursor.execute(sql, (perfil_id,))
            return cursor.fetchone()

    def find_empresa_by_id(self, empresa_id: int) -> Optional[dict]:
        sql = """
            SELECT id, perfil_id, nome_fantasia, plano_saas, selo_verde
            FROM empresas
            WHERE id = %s
        """
        with self._db.cursor() as cursor:
            cursor.execute(sql, (empresa_id,))
            return cursor.fetchone()

    def list_vouchers_ativos(self) -> List[dict]:
        sql = """
            SELECT
                v.id,
                v.empresa_id,
                e.nome_fantasia AS empresa_nome,
                e.selo_verde,
                v.titulo,
                v.regras_uso,
                v.valor_desconto,
                v.custo_pontos,
                v.validade_dias,
                v.ativo
            FROM vouchers v
            INNER JOIN empresas e ON e.id = v.empresa_id
            WHERE v.ativo = TRUE
            ORDER BY v.id DESC
        """
        with self._db.cursor() as cursor:
            cursor.execute(sql)
            return cursor.fetchall()

    def find_voucher_by_id(self, voucher_id: int) -> Optional[dict]:
        sql = """
            SELECT
                v.id,
                v.empresa_id,
                e.nome_fantasia AS empresa_nome,
                v.titulo,
                v.valor_desconto,
                v.custo_pontos,
                v.validade_dias,
                v.ativo
            FROM vouchers v
            INNER JOIN empresas e ON e.id = v.empresa_id
            WHERE v.id = %s
        """
        with self._db.cursor() as cursor:
            cursor.execute(sql, (voucher_id,))
            return cursor.fetchone()

    def create_voucher(
        self,
        empresa_id: int,
        titulo: str,
        regras_uso: Optional[str],
        valor_desconto: float,
        custo_pontos: float,
        validade_dias: int,
    ) -> int:
        sql = """
            INSERT INTO vouchers (
                empresa_id, titulo, regras_uso, valor_desconto, custo_pontos, validade_dias, ativo
            )
            VALUES (%s, %s, %s, %s, %s, %s, TRUE)
        """
        with self._db.cursor() as cursor:
            cursor.execute(
                sql,
                (empresa_id, titulo, regras_uso, valor_desconto, custo_pontos, validade_dias),
            )
            return cursor.lastrowid

    def get_saldo_perfil(self, perfil_id: int) -> float:
        sql = "SELECT saldo_pontos FROM perfis WHERE id = %s"
        with self._db.cursor() as cursor:
            cursor.execute(sql, (perfil_id,))
            row = cursor.fetchone()
            return float(row["saldo_pontos"]) if row else 0.0

    def debitar_pontos_perfil(self, perfil_id: int, custo_pontos: float) -> None:
        sql = """
            UPDATE perfis
            SET saldo_pontos = saldo_pontos - %s
            WHERE id = %s
        """
        with self._db.cursor() as cursor:
            cursor.execute(sql, (custo_pontos, perfil_id))

    def create_resgate(
        self,
        voucher_id: int,
        perfil_id: int,
        codigo_alfanumerico: str,
        validade_dias: int,
    ) -> int:
        sql = """
            INSERT INTO resgates_voucher (
                voucher_id, perfil_id, codigo_alfanumerico, status, expira_em
            )
            VALUES (%s, %s, %s, 1, DATE_ADD(NOW(), INTERVAL %s DAY))
        """
        with self._db.cursor() as cursor:
            cursor.execute(
                sql, (voucher_id, perfil_id, codigo_alfanumerico, validade_dias)
            )
            return cursor.lastrowid

    def registrar_extrato_resgate(
        self,
        perfil_id: int,
        resgate_id: int,
        pontos_debitados: float,
        descricao: str,
    ) -> None:
        sql = """
            INSERT INTO pontuacao_extrato (
                perfil_id, resgate_id, tipo, pontos, descricao
            )
            VALUES (%s, %s, 2, %s, %s)
        """
        with self._db.cursor() as cursor:
            cursor.execute(sql, (perfil_id, resgate_id, -abs(pontos_debitados), descricao))

    def list_resgates_by_perfil(self, perfil_id: int) -> List[dict]:
        sql = """
            SELECT
                r.id,
                r.codigo_alfanumerico,
                r.status,
                r.resgatado_em,
                r.expira_em,
                v.titulo AS voucher_titulo,
                v.valor_desconto,
                e.nome_fantasia AS empresa_nome
            FROM resgates_voucher r
            INNER JOIN vouchers v ON v.id = r.voucher_id
            INNER JOIN empresas e ON e.id = v.empresa_id
            WHERE r.perfil_id = %s
            ORDER BY r.resgatado_em DESC
        """
        with self._db.cursor() as cursor:
            cursor.execute(sql, (perfil_id,))
            return cursor.fetchall()