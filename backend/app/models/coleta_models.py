from enum import IntEnum
from typing import List, Optional
from pydantic import BaseModel, Field


class ColetaStatus(IntEnum):
    DISPONIVEL = 1
    EM_ANDAMENTO = 2
    CONCLUIDA = 3


class ColetaItemCreate(BaseModel):
    material_id: int = Field(..., gt=0)
    peso_estimado_kg: float = Field(..., gt=0, le=5000)


class ColetaCreateRequest(BaseModel):
    titulo_local: Optional[str] = Field("Ponto de Descarte", max_length=120)
    endereco_texto: str = Field(..., min_length=3, max_length=255)
    regiao_df: str = Field(..., min_length=2, max_length=80)
    itens: List[ColetaItemCreate] = Field(..., min_length=1)