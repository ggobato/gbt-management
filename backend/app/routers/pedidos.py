from pathlib import PurePath
from typing import Annotated
from uuid import uuid4

from fastapi import APIRouter, Depends, Form, HTTPException, UploadFile, status
from fastapi.responses import FileResponse
from sqlalchemy.exc import IntegrityError

from ..crud import clientes, pedidos as crud
from ..database import BASE_DIR
from ..dependencias import usuario_logado
from ..importar import conferir
from ..leitor_planilha import PlanilhaInvalida

PASTA_ANEXOS = BASE_DIR / "anexos"
TAMANHO_MAXIMO = 5 * 1024 * 1024
TIPO_XLSX = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"

router = APIRouter(
    prefix="/pedidos",
    tags=["Pedidos"]
)


@router.get("")
def listar_pedidos(
    cliente_id: int | None = None,
    incluir_cancelados: bool = False
):

    return crud.listar(cliente_id, incluir_cancelados)


@router.post("/conferir")
def conferir_planilha(planilha: UploadFile):

    return _conferir(_ler_arquivo(planilha))


@router.post("", status_code=status.HTTP_201_CREATED)
def importar_pedido(
    planilha: UploadFile,
    cliente_id: Annotated[int, Form()],
    usuario: Annotated[dict, Depends(usuario_logado)]
):

    conteudo = _ler_arquivo(planilha)
    dados = _conferir(conteudo)

    if dados["erros"]:
        raise HTTPException(
            status_code=400,
            detail="A planilha tem erros. " + " ".join(dados["erros"])
        )

    cliente = clientes.buscar(cliente_id)

    if cliente is None or not cliente["ativo"]:
        raise HTTPException(
            status_code=400,
            detail="Escolha um cliente ativo."
        )

    # Nome novo no disco: dois arquivos com o mesmo nome não se sobrescrevem
    caminho = f"pedidos/{uuid4().hex}.xlsx"
    arquivo = PASTA_ANEXOS / caminho
    arquivo.parent.mkdir(parents=True, exist_ok=True)
    arquivo.write_bytes(conteudo)

    try:
        pedido_id = crud.criar(cliente_id, usuario["id"], dados, {
            "nome_original": PurePath(planilha.filename or "planilha.xlsx").name,
            "caminho": caminho,
            "mime_type": TIPO_XLSX,
            "tamanho_bytes": len(conteudo),
            "descricao": "Planilha importada",
        })

    except Exception as e:
        # O banco desfaz sozinho, o arquivo não
        arquivo.unlink(missing_ok=True)

        if isinstance(e, IntegrityError) and "pedidos.numero_op" in str(e.orig):
            raise HTTPException(
                status_code=409,
                detail="Esta O.P. já foi importada."
            ) from e

        raise

    return crud.buscar(pedido_id)


@router.get("/{pedido_id}")
def buscar_pedido(pedido_id: int):

    pedido = crud.buscar(pedido_id)

    if pedido is None:
        raise HTTPException(
            status_code=404,
            detail="Pedido não encontrado."
        )

    return pedido


@router.get("/{pedido_id}/planilha")
def baixar_planilha(pedido_id: int):

    anexo = crud.buscar_planilha(pedido_id)

    if anexo is None or not (PASTA_ANEXOS / anexo["caminho"]).is_file():
        raise HTTPException(
            status_code=404,
            detail="Planilha não encontrada."
        )

    return FileResponse(
        PASTA_ANEXOS / anexo["caminho"],
        filename=anexo["nome_original"],
        media_type=TIPO_XLSX
    )


@router.post("/{pedido_id}/cancelar")
def cancelar_pedido(pedido_id: int):

    cancelado = crud.cancelar(pedido_id)
    pedido = crud.buscar(pedido_id)

    if pedido is None:
        raise HTTPException(
            status_code=404,
            detail="Pedido não encontrado."
        )

    if not cancelado:
        raise HTTPException(
            status_code=409,
            detail="Este pedido já estava cancelado."
        )

    return pedido


def _ler_arquivo(planilha: UploadFile) -> bytes:
    # Lê no máximo 1 byte além do limite, para não carregar um arquivo enorme
    conteudo = planilha.file.read(TAMANHO_MAXIMO + 1)

    if len(conteudo) > TAMANHO_MAXIMO:
        raise HTTPException(
            status_code=413,
            detail="O arquivo passa de 5 MB."
        )

    return conteudo


def _conferir(conteudo: bytes) -> dict:
    try:
        return conferir(conteudo)
    except PlanilhaInvalida as e:
        raise HTTPException(status_code=400, detail=str(e)) from e