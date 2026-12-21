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


def listar() -> list[dict]:
    query = text("""
        SELECT id, nome, login, ativo
        FROM usuarios
        ORDER BY nome
    """)

    with engine.connect() as conn:
        result = conn.execute(query)
        return [dict(row) for row in result.mappings()]


def buscar_por_login(login: str) -> dict | None:
    query = text("""
        SELECT id, nome, login, senha_hash, ativo
        FROM usuarios
        WHERE login = :login
    """)

    with engine.connect() as conn:
        result = conn.execute(query, {"login": login})
        usuario = result.mappings().one_or_none()

    if usuario is None:
        return None

    return dict(usuario)


def trocar_senha(usuario_id: int, senha_hash: str) -> None:
    with engine.begin() as conn:
        conn.execute(
            text("UPDATE usuarios SET senha_hash = :senha_hash WHERE id = :id"),
            {"senha_hash": senha_hash, "id": usuario_id}
        )
        _encerrar_sessoes(conn, usuario_id)


def definir_ativo(usuario_id: int, ativo: bool) -> None:
    with engine.begin() as conn:
        conn.execute(
            text("UPDATE usuarios SET ativo = :ativo WHERE id = :id"),
            {"ativo": int(ativo), "id": usuario_id}
        )
        _encerrar_sessoes(conn, usuario_id)


def _encerrar_sessoes(conn, usuario_id: int) -> None:
    conn.execute(
        text("DELETE FROM sessoes WHERE usuario_id = :id"),
        {"id": usuario_id}
    )