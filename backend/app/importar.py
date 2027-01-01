from .crud import clientes, pedidos
from .leitor_planilha import ler_planilha


def conferir(conteudo: bytes) -> dict:
    """Lê a planilha e confere também com o que já existe no banco."""
    dados = ler_planilha(conteudo)
    numero_op = dados["pedido"]["numero_op"]

    if numero_op and pedidos.existe_op(numero_op):
        dados["erros"].append(f"A O.P. {numero_op} já foi importada.")

    formas = pedidos.listar_formas_pagamento()

    for parcela in dados["parcelas"]:
        if parcela["forma"] and parcela["forma"] not in formas:
            dados["erros"].append(
                f"Parcela {parcela['numero']}: "
                f"a forma {parcela['forma']} não está cadastrada."
            )

    dados["cliente_sugerido"] = _sugerir_cliente(dados)

    return dados


def _sugerir_cliente(dados: dict) -> dict | None:
    codigo = dados["cliente"]["codigo"]
    cnpj = dados["cliente"]["cnpj"]
    avisos = dados["avisos"]

    por_codigo = clientes.buscar(codigo) if codigo else None
    por_cnpj = clientes.buscar_por_cnpj(cnpj) if cnpj else None

    if codigo and por_codigo is None:
        avisos.append(f"Não há cliente com o código {codigo}.")

    if cnpj and por_cnpj is None:
        avisos.append("Não há cliente cadastrado com o CNPJ da planilha.")

    if por_codigo and por_cnpj and por_codigo["id"] != por_cnpj["id"]:
        avisos.append(
            f"O código é de {por_codigo['razao_social']}, "
            f"mas o CNPJ é de {por_cnpj['razao_social']}. Escolha o cliente certo."
        )
        return None

    cliente = por_codigo or por_cnpj

    if cliente is None:
        return None

    if not cliente["ativo"]:
        avisos.append(
            f"{cliente['razao_social']} está inativo. Reative antes de importar."
        )
        return None

    return {
        "id": cliente["id"],
        "razao_social": cliente["razao_social"],
        "cnpj": cliente["cnpj"],
    }