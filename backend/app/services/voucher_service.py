import secrets
from typing import List
from fastapi import HTTPException, status
from pymysql.connections import Connection
from app.models.auth_models import CurrentUser, UserRole
from app.models.voucher_models import VoucherCreateRequest
from app.repositories.voucher_repository import VoucherRepository


class VoucherService:
    """Orquestra cadastro de cupons por PJ e resgate por PF com débito atômico."""

    def __init__(self, db: Connection, repo: VoucherRepository) -> None:
        self._db = db
        self._repo = repo

    def listar_vouchers(self) -> List[dict]:
        return self._repo.list_vouchers_ativos()

    def criar_voucher(self, current_user: CurrentUser, data: VoucherCreateRequest) -> dict:
        if current_user.role == UserRole.PJ:
            empresa = self._repo.find_empresa_by_perfil_id(current_user.user_id)
            if not empresa:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="Empresa não vinculada a este perfil PJ.",
                )
            empresa_id = empresa["id"]
            empresa_nome = empresa["nome_fantasia"]
        else:
            if not data.empresa_id:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="ADMIN deve informar o campo empresa_id.",
                )
            empresa = self._repo.find_empresa_by_id(data.empresa_id)
            if not empresa:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="Empresa não encontrada.",
                )
            empresa_id = empresa["id"]
            empresa_nome = empresa["nome_fantasia"]

        try:
            voucher_id = self._repo.create_voucher(
                empresa_id=empresa_id,
                titulo=data.titulo,
                regras_uso=data.regras_uso,
                valor_desconto=data.valor_desconto,
                custo_pontos=data.custo_pontos,
                validade_dias=data.validade_dias,
            )
            self._db.commit()
            return {
                "voucher_id": voucher_id,
                "empresa_nome": empresa_nome,
                "titulo": data.titulo,
                "custo_pontos": data.custo_pontos,
                "mensagem": "Cupom publicado no marketplace com sucesso!",
            }
        except Exception as exc:
            self._db.rollback()
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"Erro ao criar cupom: {str(exc)}",
            )

    def resgatar_voucher(self, voucher_id: int, perfil_id: int) -> dict:
        voucher = self._repo.find_voucher_by_id(voucher_id)
        if not voucher or not voucher["ativo"]:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Cupom não encontrado ou inativo.",
            )

        custo = float(voucher["custo_pontos"])
        saldo_atual = self._repo.get_saldo_perfil(perfil_id)

        if saldo_atual < custo:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Saldo insuficiente. Você possui {saldo_atual:.0f} pts e o cupom custa {custo:.0f} pts.",
            )

        codigo_gerado = f"REC-{secrets.token_hex(3).upper()}"

        try:
            self._repo.debitar_pontos_perfil(perfil_id, custo)
            resgate_id = self._repo.create_resgate(
                voucher_id=voucher_id,
                perfil_id=perfil_id,
                codigo_alfanumerico=codigo_gerado,
                validade_dias=int(voucher["validade_dias"]),
            )
            self._repo.registrar_extrato_resgate(
                perfil_id=perfil_id,
                resgate_id=resgate_id,
                pontos_debitados=custo,
                descricao=f"Resgate de cupom: {voucher['titulo']} ({codigo_gerado})",
            )
            self._db.commit()

            novo_saldo = round(saldo_atual - custo, 2)
            return {
                "resgate_id": resgate_id,
                "codigo_alfanumerico": codigo_gerado,
                "voucher_titulo": voucher["titulo"],
                "empresa_nome": voucher["empresa_nome"],
                "pontos_debitados": custo,
                "saldo_restante": novo_saldo,
                "mensagem": "Cupom resgatado! Apresente o código no estabelecimento parceiro.",
            }
        except Exception as exc:
            self._db.rollback()
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"Erro ao resgatar cupom: {str(exc)}",
            )

    def listar_meus_resgates(self, perfil_id: int) -> List[dict]:
        return self._repo.list_resgates_by_perfil(perfil_id)