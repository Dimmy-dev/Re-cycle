from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.routes import auth_routes, coleta_routes, health_routes, voucher_routes

app = FastAPI(
    title="Re-Cycle DF API",
    description="API Monolítica MVP — Conexão Catador & Comunidade (DF)",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health_routes.router)
app.include_router(auth_routes.router)
app.include_router(coleta_routes.router)
app.include_router(voucher_routes.router)