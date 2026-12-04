from typing import List
from fastapi import APIRouter, Depends, status
from pymysql.connections import Connection
from app.auth.security import require_roles
from app.config.database import get_db
from app.models.auth_models import CurrentUser, UserRole
from app.models.voucher_models import VoucherCreateRequest
from app.repositories.voucher_repository import VoucherRepository
from app.services.voucher_service import VoucherService

router = APIRouter(prefix="/vouchers", tags=["Marketplace de Cupons"])


def get_voucher_service(db: Connection = Depends(get_db)) -> VoucherService:
    repo = VoucherRepository(db)
    return VoucherService(db, repo)


@router.get("")
def listar_vouchers(
    _: CurrentUser = Depends(require_roles([UserRole.PF, UserRole.PJ, UserRole.ADMIN])),
    service: VoucherService = Depends(get_voucher_service),
) -> List[dict]:
    return service.listar_vouchers()


@router.post("", status_code=status.HTTP_201_CREATED)
def criar_voucher(
    payload: VoucherCreateRequest,
    current_user: CurrentUser = Depends(require_roles([UserRole.PJ, UserRole.ADMIN])),
    service: VoucherService = Depends(get_voucher_service),
) -> dict:
    return service.criar_voucher(current_user, payload)


@router.post("/{voucher_id}/resgatar")
def resgatar_voucher(
    voucher_id: int,
    current_user: CurrentUser = Depends(require_roles([UserRole.PF])),
    service: VoucherService = Depends(get_voucher_service),
) -> dict:
    return service.resgatar_voucher(voucher_id, current_user.user_id)


@router.get("/meus-resgates")
def listar_meus_resgates(
    current_user: CurrentUser = Depends(require_roles([UserRole.PF])),
    service: VoucherService = Depends(get_voucher_service),
) -> List[dict]:
    return service.listar_meus_resgates(current_user.user_id)