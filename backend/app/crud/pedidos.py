from sqlalchemy import text
from ..database import engine


# ---------- Consultas ----------

def listar(
    cliente_id: int | None = None,
    incluir_cancelados: bool = False
) -> list[dict]:
    query = text("""
        SELECT
            p.id,
            p.numero_op,
            p.data_pedido,
            p.entrega_prevista,
            p.cancelado_em,
            p.cliente_id,
            c.razao_social AS cliente_nome,
            (
                SELECT SUM(i.quantidade)
                FROM itens_pedido i
                WHERE i.pedido_id = p.id
            ) AS total_pecas,
            (
                SELECT SUM(i.quantidade * i.preco_unit_centavos)
                FROM itens_pedido i
                WHERE i.pedido_id = p.id
            ) AS total_centavos,
            (
                SELECT COALESCE(SUM(r.valor_centavos), 0)
                FROM recebimentos r
                JOIN parcelas_receber pr ON pr.id = r.parcela_id
                WHERE pr.pedido_id = p.id
                  AND r.estornado_em IS NULL
            ) AS recebido_centavos
        FROM pedidos p
        JOIN clientes c ON c.id = p.cliente_id
        WHERE (:cliente_id IS NULL OR p.cliente_id = :cliente_id)
          AND (p.cancelado_em IS NULL OR :incluir_cancelados = 1)
        ORDER BY p.data_pedido DESC, p.id DESC
    """)

    with engine.connect() as conn:
        return _linhas(conn, query, {
            "cliente_id": cliente_id,
            "incluir_cancelados": int(incluir_cancelados)
        })


def buscar(pedido_id: int) -> dict | None:
    parametros = {"pedido_id": pedido_id}

    with engine.connect() as conn:
        pedidos = _linhas(conn, text("""
            SELECT
                p.*,
                c.razao_social AS cliente_nome,
                c.cnpj AS cliente_cnpj,
                u.nome AS importado_por
            FROM pedidos p
            JOIN clientes c ON c.id = p.cliente_id
            JOIN usuarios u ON u.id = p.usuario_id
            WHERE p.id = :pedido_id
        """), parametros)

        if not pedidos:
            return None

        itens = _linhas(conn, text("""
            SELECT *
            FROM itens_pedido
            WHERE pedido_id = :pedido_id
            ORDER BY numero
        """), parametros)

        tamanhos = _linhas(conn, text("""
            SELECT t.*
            FROM tamanhos_item t
            JOIN itens_pedido i ON i.id = t.item_id
            WHERE i.pedido_id = :pedido_id
            ORDER BY t.ordem
        """), parametros)

        personalizacoes = _linhas(conn, text("""
            SELECT x.*
            FROM personalizacoes_item x
            JOIN itens_pedido i ON i.id = x.item_id
            WHERE i.pedido_id = :pedido_id
            ORDER BY x.id
        """), parametros)

        parcelas = _linhas(conn, text("""
            SELECT *
            FROM parcelas_receber
            WHERE pedido_id = :pedido_id
            ORDER BY numero
        """), parametros)

        recebimentos = _linhas(conn, text("""
            SELECT
                r.*,
                f.nome AS forma,
                u.nome AS lancado_por
            FROM recebimentos r
            JOIN parcelas_receber pr ON pr.id = r.parcela_id
            JOIN formas_pagamento f ON f.id = r.forma_id
            JOIN usuarios u ON u.id = r.usuario_id
            WHERE pr.pedido_id = :pedido_id
            ORDER BY r.data, r.id
        """), parametros)

    for item in itens:
        item["tamanhos"] = [t for t in tamanhos if t["item_id"] == item["id"]]
        item["personalizacoes"] = [
            x for x in personalizacoes if x["item_id"] == item["id"]
        ]

    for parcela in parcelas:
        parcela["recebimentos"] = [
            r for r in recebimentos if r["parcela_id"] == parcela["id"]
        ]

    return {
        **pedidos[0],
        "total_pecas": sum(i["quantidade"] for i in itens),
        "total_centavos": sum(
            i["quantidade"] * i["preco_unit_centavos"] for i in itens
        ),
        "recebido_centavos": sum(
            r["valor_centavos"] for r in recebimentos if r["estornado_em"] is None
        ),
        "tecido_previsto_milesimos": sum(
            i["quantidade"] * (i["tecido_por_peca_milesimos"] or 0) for i in itens
        ),
        "itens": itens,
        "parcelas": parcelas,
    }


def buscar_planilha(pedido_id: int) -> dict | None:
    query = text("""
        SELECT nome_original, caminho
        FROM pedidos_anexos
        WHERE pedido_id = :pedido_id
        ORDER BY id
        LIMIT 1
    """)

    with engine.connect() as conn:
        anexos = _linhas(conn, query, {"pedido_id": pedido_id})

    return anexos[0] if anexos else None


def existe_op(numero_op: str) -> bool:
    query = text("""
        SELECT id
        FROM pedidos
        WHERE numero_op = :numero_op
          AND cancelado_em IS NULL
    """)

    with engine.connect() as conn:
        return bool(_linhas(conn, query, {"numero_op": numero_op}))


def listar_formas_pagamento() -> dict[str, int]:
    query = text("""
        SELECT id, nome
        FROM formas_pagamento
        WHERE ativo = 1
          AND permite_receber = 1
    """)

    with engine.connect() as conn:
        return {f["nome"]: f["id"] for f in _linhas(conn, query, {})}


# ---------- Gravação ----------

def criar(cliente_id: int, usuario_id: int, dados: dict, anexo: dict) -> int:
    formas = listar_formas_pagamento()

    # Uma transação só: se qualquer parte falhar, nada fica gravado
    with engine.begin() as conn:
        pedido_id = _inserir(conn, "pedidos", {
            **dados["pedido"],
            "cliente_id": cliente_id,
            "usuario_id": usuario_id,
        })

        for item in dados["itens"]:
            campos = {
                campo: valor for campo, valor in item.items()
                if campo not in ("tamanhos", "personalizacoes")
            }
            item_id = _inserir(
                conn, "itens_pedido", {**campos, "pedido_id": pedido_id}
            )

            for tamanho in item["tamanhos"]:
                _inserir(conn, "tamanhos_item", {**tamanho, "item_id": item_id})

            for personalizacao in item["personalizacoes"]:
                _inserir(
                    conn,
                    "personalizacoes_item",
                    {**personalizacao, "item_id": item_id}
                )

        for parcela in dados["parcelas"]:
            parcela_id = _inserir(conn, "parcelas_receber", {
                "pedido_id": pedido_id,
                "numero": parcela["numero"],
                "referencia": parcela["referencia"],
                "valor_centavos": parcela["valor_centavos"],
                "vencimento": parcela["vencimento"],
            })

            if parcela["pago_em"]:
                _inserir(conn, "recebimentos", {
                    "parcela_id": parcela_id,
                    "forma_id": formas[parcela["forma"]],
                    "usuario_id": usuario_id,
                    "valor_centavos": parcela["valor_centavos"],
                    "data": parcela["pago_em"],
                })

        _inserir(conn, "pedidos_anexos", {**anexo, "pedido_id": pedido_id})

    return pedido_id


def cancelar(pedido_id: int) -> bool:
    parametros = {"pedido_id": pedido_id}

    with engine.begin() as conn:
        result = conn.execute(text("""
            UPDATE pedidos
            SET
                cancelado_em = CURRENT_TIMESTAMP,
                atualizado_em = CURRENT_TIMESTAMP
            WHERE id = :pedido_id
              AND cancelado_em IS NULL
        """), parametros)

        if result.rowcount == 0:
            return False

        conn.execute(text("""
            UPDATE recebimentos
            SET
                estornado_em = CURRENT_TIMESTAMP,
                motivo_estorno = 'Pedido cancelado'
            WHERE estornado_em IS NULL
              AND parcela_id IN (
                  SELECT id
                  FROM parcelas_receber
                  WHERE pedido_id = :pedido_id
              )
        """), parametros)

        conn.execute(text("""
            UPDATE parcelas_receber
            SET cancelado_em = CURRENT_TIMESTAMP
            WHERE pedido_id = :pedido_id
              AND cancelado_em IS NULL
        """), parametros)

    return True


# ---------- Ajudantes ----------

def _linhas(conn, query, parametros: dict) -> list[dict]:
    return [dict(row) for row in conn.execute(query, parametros).mappings()]


def _inserir(conn, tabela: str, dados: dict) -> int:
    # Tabela e colunas vêm do nosso código. Os valores vão sempre como parâmetro.
    colunas = ", ".join(dados)
    valores = ", ".join(f":{coluna}" for coluna in dados)

    result = conn.execute(
        text(f"INSERT INTO {tabela} ({colunas}) VALUES ({valores}) RETURNING id"),
        dados
    )

    return result.scalar_one()