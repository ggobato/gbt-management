from sqlalchemy import text
from ..database import engine

def criar(usuario_id: int, token_hash: str, dias: int) -> None:
    with engine.begin() as conn:
        conn.execute(
            text("DELETE FROM sessoes WHERE expira_em <= CURRENT_TIMESTAMP")
        )
        conn.execute(
            text("""
                INSERT INTO sessoes (usuario_id, token_hash, expira_em)
                VALUES (:usuario_id, :token_hash, datetime('now', :prazo))
            """),
            {
                "usuario_id": usuario_id,
                "token_hash": token_hash,
                "prazo": f"+{dias} days"
            }
        )


def buscar_usuarios(token_hash: str) -> dict | None:
    query = text("""
        SELECT u.id, u.nome, u.login
        FROM sessoes s
        JOIN usuarios u ON u.id = s.usuario_id
        WHERE s.token_hash = :token_hash
          AND s.expira_em > CURRENT_TIMESTAMP
          AND u.ativo = 1
    """)

    with engine.connect() as conn:
        result = conn.execute(query, {"token_hash": token_hash})
        usuario = result.mappings().one_or_none()

    if usuario is None:
        return None

    return dict(usuario)


def encerrar(token_hash: str) -> None:
    with engine.begin() as conn:
        conn.execute(
            text("DELETE FROM sessoes WHERE token_hash = :token_hash"),
            {"token_hash": token_hash}
        )