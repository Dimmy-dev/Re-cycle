from typing import Dict, List, Optional
from pymysql.connections import Connection


class ColetaRepository:
    """Isola operações SQL de materiais, localizações, coletas e extrato de pontos."""

    def __init__(self, db: Connection) -> None:
        self._db = db

    def list_materiais_ativos(self) -> List[dict]:
        sql = """
            SELECT id, nome, pontos_por_kg, preco_kg_referencia
            FROM materiais
            WHERE ativo = TRUE
            ORDER BY id ASC
        """
        with self._db.cursor() as cursor:
            cursor.execute(sql)
            return cursor.fetchall()

    def get_materiais_by_ids(self, material_ids: List[int]) -> Dict[int, dict]:
        if not material_ids:
            return {}
        sql = """
            SELECT id, nome, pontos_por_kg, preco_kg_referencia
            FROM materiais
            WHERE ativo = TRUE AND id IN %s
        """
        with self._db.cursor() as cursor:
            cursor.execute(sql, (tuple(material_ids),))
            rows = cursor.fetchall()
            return {row["id"]: row for row in rows}

    def create_localizacao(
        self, perfil_id: int, titulo: str, endereco_texto: str, regiao_df: str
    ) -> int:
        sql = """
            INSERT INTO localizacoes (perfil_id, titulo, endereco_texto, regiao_df)
            VALUES (%s, %s, %s, %s)
        """
        with self._db.cursor() as cursor:
            cursor.execute(sql, (perfil_id, titulo, endereco_texto, regiao_df))
            return cursor.lastrowid

    def create_coleta(self, gerador_perfil_id: int, localizacao_id: int) -> int:
        sql = """
            INSERT INTO coletas (gerador_perfil_id, localizacao_id, status)
            VALUES (%s, %s, 1)
        """
        with self._db.cursor() as cursor:
            cursor.execute(sql, (gerador_perfil_id, localizacao_id))
            return cursor.lastrowid

    def create_coleta_item(
        self,
        coleta_id: int,
        material_id: int,
        peso_estimado_kg: float,
        preco_estimado: float,
        pontos_gerados: float,
    ) -> None:
        sql = """
            INSERT INTO coleta_itens (
                coleta_id, material_id, peso_estimado_kg, preco_estimado, pontos_gerados
            )
            VALUES (%s, %s, %s, %s, %s)
        """
        with self._db.cursor() as cursor:
            cursor.execute(
                sql,
                (coleta_id, material_id, peso_estimado_kg, preco_estimado, pontos_gerados),
            )

    def list_coletas(
        self,
        status_filter: int,
        regiao_df: Optional[str] = None,
        catador_id: Optional[int] = None,
    ) -> List[dict]:
        conditions = ["c.status = %s"]
        params: list = [status_filter]

        if regiao_df:
            conditions.append("l.regiao_df = %s")
            params.append(regiao_df)

        if catador_id is not None:
            conditions.append("c.catador_perfil_id = %s")
            params.append(catador_id)

        where_clause = " AND ".join(conditions)
        sql = f"""
            SELECT
                c.id,
                c.status,
                c.solicitado_em,
                c.aceito_em,
                c.gerador_perfil_id,
                c.catador_perfil_id,
                p.nome AS gerador_nome,
                l.titulo AS local_titulo,
                l.endereco_texto,
                l.regiao_df
            FROM coletas c
            INNER JOIN perfis p ON p.id = c.gerador_perfil_id
            INNER JOIN localizacoes l ON l.id = c.localizacao_id
            WHERE {where_clause}
            ORDER BY c.solicitado_em DESC
        """
        with self._db.cursor() as cursor:
            cursor.execute(sql, tuple(params))
            coletas = cursor.fetchall()

        if not coletas:
            return []

        coleta_ids = [c["id"] for c in coletas]
        itens_sql = """
            SELECT
                ci.coleta_id,
                ci.material_id,
                m.nome AS material_nome,
                ci.peso_estimado_kg,
                ci.preco_estimado,
                ci.pontos_gerados
            FROM coleta_itens ci
            INNER JOIN materiais m ON m.id = ci.material_id
            WHERE ci.coleta_id IN %s
        """
        with self._db.cursor() as cursor:
            cursor.execute(itens_sql, (tuple(coleta_ids),))
            itens_rows = cursor.fetchall()

        itens_por_coleta: Dict[int, List[dict]] = {cid: [] for cid in coleta_ids}
        for item in itens_rows:
            itens_por_coleta[item["coleta_id"]].append(
                {
                    "material_id": item["material_id"],
                    "material_nome": item["material_nome"],
                    "peso_estimado_kg": float(item["peso_estimado_kg"]),
                    "preco_estimado": float(item["preco_estimado"]),
                    "pontos_gerados": float(item["pontos_gerados"]),
                }
            )

        for coleta in coletas:
            itens = itens_por_coleta.get(coleta["id"], [])
            coleta["itens"] = itens
            coleta["peso_total_kg"] = round(sum(i["peso_estimado_kg"] for i in itens), 2)
            coleta["ganho_estimado_total"] = round(sum(i["preco_estimado"] for i in itens), 2)
            coleta["pontos_totais"] = round(sum(i["pontos_gerados"] for i in itens), 2)

        return coletas

    def find_coleta_resumo(self, coleta_id: int) -> Optional[dict]:
        sql = """
            SELECT
                c.id,
                c.gerador_perfil_id,
                c.catador_perfil_id,
                c.status,
                COALESCE(SUM(ci.pontos_gerados), 0) AS total_pontos
            FROM coletas c
            LEFT JOIN coleta_itens ci ON ci.coleta_id = c.id
            WHERE c.id = %s
            GROUP BY c.id, c.gerador_perfil_id, c.catador_perfil_id, c.status
        """
        with self._db.cursor() as cursor:
            cursor.execute(sql, (coleta_id,))
            return cursor.fetchone()

    def marcar_como_aceita(self, coleta_id: int, catador_id: int) -> None:
        sql = """
            UPDATE coletas
            SET status = 2, catador_perfil_id = %s, aceito_em = NOW()
            WHERE id = %s
        """
        with self._db.cursor() as cursor:
            cursor.execute(sql, (catador_id, coleta_id))

    def marcar_como_concluida(self, coleta_id: int) -> None:
        sql = """
            UPDATE coletas
            SET status = 3, concluido_em = NOW()
            WHERE id = %s
        """
        with self._db.cursor() as cursor:
            cursor.execute(sql, (coleta_id,))

    def creditar_pontos_gerador(
        self, gerador_id: int, coleta_id: int, pontos: float, descricao: str
    ) -> None:
        update_saldo = """
            UPDATE perfis
            SET saldo_pontos = saldo_pontos + %s
            WHERE id = %s
        """
        insert_extrato = """
            INSERT INTO pontuacao_extrato (perfil_id, coleta_id, tipo, pontos, descricao)
            VALUES (%s, %s, 1, %s, %s)
        """
        with self._db.cursor() as cursor:
            cursor.execute(update_saldo, (pontos, gerador_id))
            cursor.execute(insert_extrato, (gerador_id, coleta_id, pontos, descricao))