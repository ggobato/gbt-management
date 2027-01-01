from fastapi import Depends, FastAPI
from sqlalchemy import text

from .database import engine
from .dependencias import usuario_logado
from .routers import auth, clientes, pedidos

app = FastAPI(
    title="Gestão de Uniformes API",
    description="API interna de gestão empresarial",
    version="0.1.0"
)

app.include_router(auth.router)
app.include_router(clientes.router, dependencies=[Depends(usuario_logado)])
app.include_router(pedidos.router, dependencies=[Depends(usuario_logado)])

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

