from typing import Optional
from pydantic import BaseModel, Field


class VoucherCreateRequest(BaseModel):
    titulo: str = Field(..., min_length=3, max_length=120)
    regras_uso: Optional[str] = Field(None, max_length=255)
    valor_desconto: float = Field(..., gt=0, le=10000)
    custo_pontos: float = Field(..., gt=0, le=100000)
    validade_dias: int = Field(30, gt=0, le=365)
    empresa_id: Optional[int] = Field(
        None, description="Obrigatório apenas se criado por ADMIN; para PJ é automático"
    )