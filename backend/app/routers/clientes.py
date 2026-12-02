from fastapi import APIRouter, HTTPException, status
from sqlalchemy.exc import IntegrityError
from ..crud import clientes as crud
from ..schemas.clientes import ClienteCreate, ClienteUpdate

router = APIRouter(
    prefix="/clientes",
    tags=["Clientes"]
)

@router.get("")
def listar_clientes(incluir_inativos: bool = False):

    return crud.listar(incluir_inativos)

@router.get("/{cliente_id}")
def buscar_cliente(cliente_id: int):

    cliente = crud.buscar(cliente_id)

    if cliente is None:
        raise HTTPException(
            status_code=404,
            detail="Cliente não encontrado."
        )

    return cliente

@router.post("", status_code=status.HTTP_201_CREATED)
def criar_cliente(cliente: ClienteCreate):

    try:
        novo_cliente = crud.criar(cliente.model_dump())

    except IntegrityError as e:
        if "UNIQUE constraint failed: clientes.cnpj" in str(e.orig):
            raise HTTPException(
                status_code=409,
                detail="CNPJ já cadastrado."
            ) from e

        raise HTTPException(
            status_code=400,
            detail="Dados incompatíveis com as restrições do banco."
        ) from e

    return novo_cliente

@router.patch("/{cliente_id}")
def atualizar_cliente(cliente_id: int, cliente: ClienteUpdate):

    dados = cliente.model_dump(exclude_unset=True)

    if not dados:
        raise HTTPException(
            status_code=400,
            detail="Nenhum campo informado para atualização."
        )

    try:
        cliente_atualizado = crud.atualizar(cliente_id, dados)

    except IntegrityError as e:
        if "UNIQUE constraint failed: clientes.cnpj" in str(e.orig):
            raise HTTPException(
                status_code=409,
                detail="CNPJ já cadastrado."
            ) from e

        raise HTTPException(
            status_code=400,
            detail="Dados incompatíveis com as restrições do banco."
        ) from e

    if cliente_atualizado is None:
            raise HTTPException(
                status_code=404,
                detail="Cliente não encontrado."
            )

    return cliente_atualizado

@router.delete("/{cliente_id}")
def desativar_cliente(cliente_id: int):

    cliente_desativado = crud.definir_ativo(cliente_id, False)

    if cliente_desativado is None:
        raise HTTPException(
            status_code=404,
            detail="Cliente não encontrado."
        )

    return cliente_desativado

@router.patch("/{cliente_id}/reativar")
def reativar_cliente(cliente_id: int):

    cliente_reativado = crud.definir_ativo(cliente_id, True)

    if cliente_reativado is None:
        raise HTTPException(
            status_code=404,
            detail="Cliente não encontrado."
        )

    return cliente_reativado