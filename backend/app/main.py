from fastapi import FastAPI
from sqlalchemy import text

from .database import engine
from .routers import clientes

app = FastAPI(
    title="Gestão de Uniformes API",
    description="API interna de gestão empresarial",
    version="0.1.0"
)

app.include_router(clientes.router)

@app.get("/")
def root():
    return {
        "message": "API Gestão de Uniformes",
        "version": "0.1.0"
    }

@app.get("/health")
def health():
    with engine.connect() as conn:
        conn.execute(text("SELECT 1"))

    return {
        "status": "online",
        "database": "connected"
    }

