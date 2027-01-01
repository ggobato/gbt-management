from sqlalchemy import text
from ..database import engine

CAMPOS_EDITAVEIS = (
    "razao_social",
    "nome_fantasia",
    "cnpj",
    "nome_contato",
    "telefone",
    "email",
    "cep",
    "logradouro",
    "numero",
    "complemento",
    "bairro",
    "cidade",
    "uf",
    "observacoes",
)


def listar(incluir_inativos: bool = False) -> list[dict]:
    query = text("""
        SELECT
            id,
            razao_social,
            nome_fantasia,
            nome_contato,
            telefone,
            email,
            cidade,
            uf,
            ativo
        FROM clientes
        WHERE ativo = 1 OR :incluir_inativos = 1
        ORDER BY razao_social
    """)

    with engine.connect() as conn:
        result = conn.execute(
            query,
            {"incluir_inativos": int(incluir_inativos)}
        )
        return [dict(row) for row in result.mappings()]


def buscar(cliente_id: int) -> dict | None:
    query = text("""
        SELECT *
        FROM clientes
        WHERE id = :cliente_id
    """)

    with engine.connect() as conn:
        result = conn.execute(query, {"cliente_id": cliente_id})
        cliente = result.mappings().one_or_none()

    if cliente is None:
        return None

    return dict(cliente)


def criar(dados: dict) -> dict:
    query = text("""
        INSERT INTO clientes (
            razao_social,
            nome_fantasia,
            cnpj,
            nome_contato,
            telefone,
            email,
            cep,
            logradouro,
            numero,
            complemento,
            bairro,
            cidade,
            uf,
            observacoes
        )
        VALUES (
            :razao_social,
            :nome_fantasia,
            :cnpj,
            :nome_contato,
            :telefone,
            :email,
            :cep,
            :logradouro,
            :numero,
            :complemento,
            :bairro,
            :cidade,
            :uf,
            :observacoes
        )
        RETURNING *
    """)

    with engine.begin() as conn:
        result = conn.execute(query, dados)
        return dict(result.mappings().one())


def atualizar(cliente_id: int, dados: dict) -> dict | None:
    campos = [campo for campo in dados if campo in CAMPOS_EDITAVEIS]

    campos_sql = ", ".join(f"{campo} = :{campo}" for campo in campos)

    query = text(f"""
        UPDATE clientes
        SET
            {campos_sql},
            atualizado_em = CURRENT_TIMESTAMP
        WHERE id = :cliente_id
        RETURNING *
    """)

    parametros = {campo: dados[campo] for campo in campos}
    parametros["cliente_id"] = cliente_id

    with engine.begin() as conn:
        result = conn.execute(query, parametros)
        cliente = result.mappings().one_or_none()

    if cliente is None:
        return None

    return dict(cliente)


def definir_ativo(cliente_id: int, ativo: bool) -> dict | None:
    query = text("""
        UPDATE clientes
        SET
            ativo = :ativo,
            atualizado_em = CURRENT_TIMESTAMP
        WHERE id = :cliente_id
        RETURNING *
    """)

    with engine.begin() as conn:
        result = conn.execute(
            query,
            {"cliente_id": cliente_id, "ativo": int(ativo)}
        )
        cliente = result.mappings().one_or_none()

    if cliente is None:
        return None

    return dict(cliente)


def buscar_por_cnpj(cnpj: str) -> dict | None:
    query = text("""
        SELECT *
        FROM clientes
        WHERE cnpj = :cnpj
    """)

    with engine.connect() as conn:
        result = conn.execute(query, {"cnpj": cnpj})
        cliente = result.mappings().one_or_none()

    if cliente is None:
        return None

    return dict(cliente)