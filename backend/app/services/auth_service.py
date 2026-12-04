from fastapi import HTTPException, status
from pymysql.connections import Connection
from app.auth.security import JWTManager, PasswordHasher
from app.models.auth_models import LoginRequest, RegisterRequest, TokenResponse, UserRole
from app.repositories.user_repository import UserRepository


class AuthService:
    """Orquestra regras de cadastro e autenticação."""

    def __init__(
        self,
        db: Connection,
        user_repo: UserRepository,
        hasher: PasswordHasher,
        jwt_mgr: JWTManager,
    ) -> None:
        self._db = db
        self._user_repo = user_repo
        self._hasher = hasher
        self._jwt_mgr = jwt_mgr

    def register(self, data: RegisterRequest) -> TokenResponse:
        if self._user_repo.find_by_email(data.email):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="E-mail já cadastrado.",
            )

        try:
            senha_hash = self._hasher.hash(data.senha)
            user_id = self._user_repo.create_perfil(
                nome=data.nome,
                email=data.email,
                senha_hash=senha_hash,
                role=int(data.role),
                cpf_cnpj=data.cpf_cnpj,
                telefone=data.telefone,
            )

            if data.role == UserRole.PJ:
                cnpj_seguro = data.cpf_cnpj or f"00.000.000/{user_id:04d}-00"
                fantasia = data.nome_fantasia or data.nome
                self._user_repo.create_empresa(
                    perfil_id=user_id,
                    razao_social=data.nome,
                    nome_fantasia=fantasia,
                    cnpj=cnpj_seguro,
                )

            self._db.commit()
        except Exception as exc:
            self._db.rollback()
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Erro ao cadastrar usuário: {str(exc)}",
            )

        token = self._jwt_mgr.create_token(user_id, data.email, int(data.role))
        return TokenResponse(
            access_token=token,
            user_id=user_id,
            nome=data.nome,
            role=data.role,
        )

    def login(self, data: LoginRequest) -> TokenResponse:
        user = self._user_repo.find_by_email(data.email)
        if not user or not self._hasher.verify(data.senha, user["senha_hash"]):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="E-mail ou senha inválidos.",
            )

        if not user["ativo"]:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Usuário inativo.",
            )

        role = UserRole(int(user["role"]))
        token = self._jwt_mgr.create_token(user["id"], user["email"], int(role))
        return TokenResponse(
            access_token=token,
            user_id=user["id"],
            nome=user["nome"],
            role=role,
        )