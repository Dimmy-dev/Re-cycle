from typing import List, Optional
from fastapi import HTTPException, status
from pymysql.connections import Connection
from app.models.coleta_models import ColetaCreateRequest, ColetaStatus
from app.repositories.coleta_repository import ColetaRepository


class ColetaService:
    """Orquestra criação de descartes, radar do catador e crédito de pontos."""

    def __init__(self, db: Connection, repo: ColetaRepository) -> None:
        self._db = db
        self._repo = repo

    def listar_materiais(self) -> List[dict]:
        return self._repo.list_materiais_ativos()

    def criar_coleta(self, gerador_id: int, data: ColetaCreateRequest) -> dict:
        unique_ids = list({item.material_id for item in data.itens})
        materiais_map = self._repo.get_materiais_by_ids(unique_ids)

        if len(materiais_map) != len(unique_ids):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Um ou mais materiais informados são inválidos ou inativos.",
            )

        try:
            localizacao_id = self._repo.create_localizacao(
                perfil_id=gerador_id,
                titulo=data.titulo_local or "Ponto de Descarte",
                endereco_texto=data.endereco_texto,
                regiao_df=data.regiao_df,
            )
            coleta_id = self._repo.create_coleta(gerador_id, localizacao_id)

            total_ganho = 0.0
            total_pontos = 0.0

            for item in data.itens:
                mat = materiais_map[item.material_id]
                preco_est = round(item.peso_estimado_kg * float(mat["preco_kg_referencia"]), 2)
                pontos = round(item.peso_estimado_kg * float(mat["pontos_por_kg"]), 2)

                self._repo.create_coleta_item(
                    coleta_id=coleta_id,
                    material_id=item.material_id,
                    peso_estimado_kg=item.peso_estimado_kg,
                    preco_estimado=preco_est,
                    pontos_gerados=pontos,
                )
                total_ganho += preco_est
                total_pontos += pontos

            self._db.commit()
            return {
                "coleta_id": coleta_id,
                "status": ColetaStatus.DISPONIVEL,
                "regiao_df": data.regiao_df,
                "ganho_estimado_catador": round(total_ganho, 2),
                "pontos_previstos_gerador": round(total_pontos, 2),
                "mensagem": "Descarte registrado no radar com sucesso!",
            }
        except Exception as exc:
            self._db.rollback()
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"Erro ao registrar descarte: {str(exc)}",
            )

    def listar_disponiveis(self, regiao: Optional[str] = None) -> List[dict]:
        return self._repo.list_coletas(
            status_filter=int(ColetaStatus.DISPONIVEL),
            regiao_df=regiao,
        )

    def listar_em_andamento_catador(self, catador_id: int) -> List[dict]:
        return self._repo.list_coletas(
            status_filter=int(ColetaStatus.EM_ANDAMENTO),
            catador_id=catador_id,
        )

    def aceitar_coleta(self, coleta_id: int, catador_id: int) -> dict:
        coleta = self._repo.find_coleta_resumo(coleta_id)
        if not coleta:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Coleta não encontrada.",
            )

        if coleta["status"] != int(ColetaStatus.DISPONIVEL):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Esta coleta não está mais disponível.",
            )

        try:
            self._repo.marcar_como_aceita(coleta_id, catador_id)
            self._db.commit()
            return {
                "coleta_id": coleta_id,
                "status": ColetaStatus.EM_ANDAMENTO,
                "mensagem": "Coleta aceita! Dirija-se ao local para confirmar.",
            }
        except Exception as exc:
            self._db.rollback()
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"Erro ao aceitar coleta: {str(exc)}",
            )

    def concluir_coleta(self, coleta_id: int, catador_id: int) -> dict:
        coleta = self._repo.find_coleta_resumo(coleta_id)
        if not coleta:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Coleta não encontrada.",
            )

        if coleta["status"] == int(ColetaStatus.CONCLUIDA):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Esta coleta já foi concluída anteriormente.",
            )

        if coleta["status"] != int(ColetaStatus.EM_ANDAMENTO) or coleta["catador_perfil_id"] != catador_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Apenas o catador que aceitou esta coleta pode concluí-la.",
            )

        pontos = round(float(coleta["total_pontos"]), 2)
        try:
            self._repo.marcar_como_concluida(coleta_id)
            self._repo.creditar_pontos_gerador(
                gerador_id=coleta["gerador_perfil_id"],
                coleta_id=coleta_id,
                pontos=pontos,
                descricao=f"Coleta #{coleta_id} confirmada limpa pelo catador",
            )
            self._db.commit()
            return {
                "coleta_id": coleta_id,
                "status": ColetaStatus.CONCLUIDA,
                "pontos_creditados_gerador": pontos,
                "mensagem": "Coleta limpa confirmada! Pontos liberados para o gerador.",
            }
        except Exception as exc:
            self._db.rollback()
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"Erro ao concluir coleta: {str(exc)}",
            )