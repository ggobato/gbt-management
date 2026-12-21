from typing import Annotated

from fastapi import Cookie, HTTPException

from .crud import sessoes
from .seguranca import gerar_hash_token

def usuario_logado(sessao: Annotated[str | None, Cookie()] = None) -> dict:
    usuario = None

    if sessao:
        usuario = sessoes.buscar_usuarios(gerar_hash_token(sessao))

    if usuario is None:
        raise HTTPException(
            status_code=401,
            detail="Faça login para continuar."
        )

    return usuario