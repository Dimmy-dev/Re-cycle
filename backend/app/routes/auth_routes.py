from fastapi import APIRouter, Depends, status
from pymysql.connections import Connection
from app.auth.security import get_current_user, jwt_manager, password_hasher
from app.config.database import get_db
from app.models.auth_models import (
    CurrentUser,
    LoginRequest,
    RegisterRequest,
    TokenResponse,
)
from app.repositories.user_repository import UserRepository
from app.services.auth_service import AuthService

router = APIRouter(prefix="/auth", tags=["Autenticação & RBAC"])


def get_auth_service(db: Connection = Depends(get_db)) -> AuthService:
    repo = UserRepository(db)
    return AuthService(db, repo, password_hasher, jwt_manager)


@router.post("/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
def register(
    payload: RegisterRequest,
    service: AuthService = Depends(get_auth_service),
) -> TokenResponse:
    return service.register(payload)


@router.post("/login", response_model=TokenResponse)
def login(
    payload: LoginRequest,
    service: AuthService = Depends(get_auth_service),
) -> TokenResponse:
    return service.login(payload)


@router.get("/me")
def get_me(
    current_user: CurrentUser = Depends(get_current_user),
    db: Connection = Depends(get_db),
) -> dict:
    repo = UserRepository(db)
    return repo.find_by_id(current_user.user_id)