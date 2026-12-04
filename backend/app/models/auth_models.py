from enum import IntEnum
from typing import Optional
from pydantic import BaseModel, EmailStr, Field


class UserRole(IntEnum):
    ADMIN = 1
    CATADOR = 2
    PF = 3
    PJ = 4


class RegisterRequest(BaseModel):
    nome: str = Field(..., min_length=2, max_length=120)
    email: EmailStr
    senha: str = Field(..., min_length=4, max_length=72)
    role: UserRole = Field(..., description="1=ADMIN, 2=CATADOR, 3=PF, 4=PJ")
    cpf_cnpj: Optional[str] = Field(None, max_length=18)
    telefone: Optional[str] = Field(None, max_length=20)
    nome_fantasia: Optional[str] = Field(None, max_length=120, description="Opcional para PJ")


class LoginRequest(BaseModel):
    email: EmailStr
    senha: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user_id: int
    nome: str
    role: UserRole


class CurrentUser(BaseModel):
    user_id: int
    email: str
    role: UserRole