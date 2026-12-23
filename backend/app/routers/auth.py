from typing import Annotated

from fastapi import APIRouter, Cookie, Depends, HTTPException, Response

from ..crud import sessoes, usuarios
from ..dependencias import usuario_logado
from ..schemas.auth import LoginEntrada
from ..seguranca import gerar_hash_token, gerar_token, verificar_senha

DIAS_SESSAO = 7

router = APIRouter(
    prefix="/auth",
    tags=["Login"]
)

@router.post("/login")
def entrar(dados: LoginEntrada, response: Response):

    usuario = usuarios.buscar_por_login(dados.login.strip().lower())

    if (
        usuario is None
        or not usuario["ativo"]
        or not verificar_senha(dados.senha, usuario["senha_hash"])
    ):
        raise HTTPException(
            status_code=401,
            detail="Login ou senha incorretos."
        )

    token = gerar_token()
    sessoes.criar(usuario["id"], gerar_hash_token(token), DIAS_SESSAO)

    response.set_cookie(
        key="sessao",
        value=token,
        max_age=DIAS_SESSAO * 24 * 60 * 60,
        httponly=True,
        samesite="lax"
    )

    return {
        "id": usuario["id"],
        "nome": usuario["nome"],
        "login": usuario["login"]
    }

@router.post("/logout")
def sair(response: Response, sessao: Annotated[str | None, Cookie()] = None):

    if sessao:
        sessoes.encerrar(gerar_hash_token(sessao))

    response.delete_cookie("sessao", httponly=True, samesite="lax")

    return {"message": "Sessão encerrada."}


@router.get("/eu")
def quem_sou_eu(usuario: Annotated[dict, Depends(usuario_logado)]):

    return usuario