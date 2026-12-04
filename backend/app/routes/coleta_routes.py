from typing import List, Optional
from fastapi import APIRouter, Depends, Query, status
from pymysql.connections import Connection
from app.auth.security import require_roles
from app.config.database import get_db
from app.models.auth_models import CurrentUser, UserRole
from app.models.coleta_models import ColetaCreateRequest
from app.repositories.coleta_repository import ColetaRepository
from app.services.coleta_service import ColetaService

router = APIRouter(tags=["Materiais & Coletas"])


def get_coleta_service(db: Connection = Depends(get_db)) -> ColetaService:
    repo = ColetaRepository(db)
    return ColetaService(db, repo)


@router.get("/materiais")
def listar_materiais(service: ColetaService = Depends(get_coleta_service)) -> List[dict]:
    return service.listar_materiais()


@router.post("/coletas", status_code=status.HTTP_201_CREATED)
def criar_coleta(
    payload: ColetaCreateRequest,
    current_user: CurrentUser = Depends(
        require_roles([UserRole.PF, UserRole.PJ, UserRole.ADMIN])
    ),
    service: ColetaService = Depends(get_coleta_service),
) -> dict:
    return service.criar_coleta(current_user.user_id, payload)


@router.get("/coletas/disponiveis")
def listar_coletas_disponiveis(
    regiao: Optional[str] = Query(None, description="Filtrar por Região Administrativa do DF"),
    _: CurrentUser = Depends(require_roles([UserRole.CATADOR, UserRole.ADMIN])),
    service: ColetaService = Depends(get_coleta_service),
) -> List[dict]:
    return service.listar_disponiveis(regiao)


@router.get("/coletas/minhas")
def listar_minhas_coletas_em_andamento(
    current_user: CurrentUser = Depends(require_roles([UserRole.CATADOR, UserRole.ADMIN])),
    service: ColetaService = Depends(get_coleta_service),
) -> List[dict]:
    return service.listar_em_andamento_catador(current_user.user_id)


@router.patch("/coletas/{coleta_id}/aceitar")
def aceitar_coleta(
    coleta_id: int,
    current_user: CurrentUser = Depends(require_roles([UserRole.CATADOR])),
    service: ColetaService = Depends(get_coleta_service),
) -> dict:
    return service.aceitar_coleta(coleta_id, current_user.user_id)


@router.patch("/coletas/{coleta_id}/concluir")
def concluir_coleta(
    coleta_id: int,
    current_user: CurrentUser = Depends(require_roles([UserRole.CATADOR])),
    service: ColetaService = Depends(get_coleta_service),
) -> dict:
    return service.concluir_coleta(coleta_id, current_user.user_id)