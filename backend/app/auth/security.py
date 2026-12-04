from datetime import datetime, timedelta, timezone
from typing import Callable, List
import bcrypt
import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from app.config.settings import Settings, settings
from app.models.auth_models import CurrentUser, UserRole

bearer_scheme = HTTPBearer(auto_error=False)


class PasswordHasher:
    """Responsável exclusivamente por gerar e verificar hashes bcrypt."""

    def hash(self, plain_password: str) -> str:
        salt = bcrypt.gensalt()
        return bcrypt.hashpw(plain_password.encode("utf-8"), salt).decode("utf-8")

    def verify(self, plain_password: str, hashed_password: str) -> bool:
        return bcrypt.checkpw(
            plain_password.encode("utf-8"),
            hashed_password.encode("utf-8"),
        )


class JWTManager:
    """Responsável exclusivamente por emitir e validar tokens JWT."""

    def __init__(self, config: Settings) -> None:
        self._secret = config.jwt_secret
        self._algorithm = config.jwt_algorithm
        self._expire_minutes = config.jwt_expire_minutes

    def create_token(self, user_id: int, email: str, role: int) -> str:
        expire = datetime.now(timezone.utc) + timedelta(minutes=self._expire_minutes)
        payload = {
            "sub": str(user_id),
            "email": email,
            "role": role,
            "exp": expire,
        }
        return jwt.encode(payload, self._secret, algorithm=self._algorithm)

    def decode_token(self, token: str) -> CurrentUser:
        try:
            payload = jwt.decode(token, self._secret, algorithms=[self._algorithm])
            return CurrentUser(
                user_id=int(payload["sub"]),
                email=payload["email"],
                role=UserRole(int(payload["role"])),
            )
        except jwt.ExpiredSignatureError:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Token expirado. Faça login novamente.",
            )
        except (jwt.InvalidTokenError, KeyError, ValueError):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Token inválido.",
            )


password_hasher = PasswordHasher()
jwt_manager = JWTManager(settings)


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme),
) -> CurrentUser:
    if credentials is None or not credentials.credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Autenticação necessária (Bearer Token ausente).",
        )
    return jwt_manager.decode_token(credentials.credentials)


def require_roles(allowed_roles: List[UserRole]) -> Callable:
    """Fábrica de dependência RBAC para proteger rotas por perfil."""

    def role_checker(current_user: CurrentUser = Depends(get_current_user)) -> CurrentUser:
        if current_user.role not in allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Acesso negado para o perfil {current_user.role.name}.",
            )
        return current_user

    return role_checker