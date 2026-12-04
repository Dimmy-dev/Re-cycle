from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.routes import health_routes

app = FastAPI(
    title="Re-Cycle DF API",
    description="API Monolítica MVP — Conexão Catador & Comunidade (DF)",
    version="1.0.0",
)

# Libera requisições do Front-End rodando localmente (HTML/JS puros)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Registro das rotas
app.include_router(health_routes.router)