import sys
from pathlib import Path

from app.leitor_planilha import PlanilhaInvalida, em_reais, ler_planilha


def main() -> None:
    if len(sys.argv) != 2:
        print("Uso: python backend/ler_planilha.py caminho/da/planilha.xlsx")
        return

    arquivo = Path(sys.argv[1])

    if not arquivo.is_file():
        print(f"Erro: arquivo não encontrado: {arquivo}")
        return

    try:
        dados = ler_planilha(arquivo.read_bytes())
    except PlanilhaInvalida as e:
        print(f"Erro: {e}")
        return

    pedido = dados["pedido"]
    print(f"O.P. {pedido['numero_op']} | {dados['cliente']['nome']}")
    print(f"Data: {pedido['data_pedido']} | Entrega: {pedido['entrega_prevista']}")

    for item in dados["itens"]:
        preco = item["preco_unit_centavos"]
        tamanhos = ", ".join(
            f"{t['tamanho']}: {t['quantidade']}" for t in item["tamanhos"]
        )
        print(f"\nItem {item['numero']}: {item['modelo']} ({item['genero']})")
        print(f"  {item['quantidade']} peças a {'?' if preco is None else em_reais(preco)}")
        print(f"  Tamanhos: {tamanhos or 'nenhum'}")

        for p in item["personalizacoes"]:
            print(f"  {p['tipo'].capitalize()}: {p['arte']} ({p['local']})")

    print()

    for parcela in dados["parcelas"]:
        situacao = f"paga em {parcela['pago_em']}" if parcela["pago_em"] else "em aberto"
        print(f"{parcela['referencia']}: {em_reais(parcela['valor_centavos'])}, {situacao}")

    for titulo, mensagens in (("ERROS", dados["erros"]), ("AVISOS", dados["avisos"])):
        print(f"\n{titulo}: {len(mensagens)}")

        for mensagem in mensagens:
            print(f"  - {mensagem}")


if __name__ == "__main__":
    main()