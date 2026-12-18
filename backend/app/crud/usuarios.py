from sqlalchemy import text
from ..database import engine

def criar(nome: str, login: str, senha_hash: str,) -> dict:
    query = text("""
        INSERT INTO usuarios (nome, login, senha_hash)
        VALUES (:nome, :login, :senha_hash)
        RETURNING id, nome, login
    """)

    with engine.begin() as conn:
        result = conn.execute(
            query,
            {"nome": nome, "login": login, "senha_hash": senha_hash}
        )
        return dict(result.mappings().one())