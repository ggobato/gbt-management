from getpass import getpass

from sqlalchemy.exc import IntegrityError

from app.crud import usuarios
from app.seguranca import gerar_hash_senha

TAMANHO_MINIMO = 8

def pedir_senha() -> str | None:
    senha = getpass("Senha (não aparece enquanto digita): ")

    if len(senha) < TAMANHO_MINIMO:
        print(f"Erro: A senha precisa ter pelo menos {TAMANHO_MINIMO} caracteres.")
        return

    if getpass("Repita a senha: ") != senha:
        print("Erro: As senhas não são iguais.")
        return

    return senha


def pedir_usuario() -> dict | None:
    login = input("Login: ").strip().lower()
    usuario = usuarios.buscar_por_login(login)

    if usuario is None:
        print(f"Erro: o login '{login}' não existe.")

    return usuario


def criar() -> None:
    nome = input("Nome: ").strip()
    login = input("Login: ").strip().lower()

    if not nome or not login:
        print("Erro: nome e login são obrigatórios.")
        return

    senha = pedir_senha()

    if senha is None:
        return

    try:
        usuario = usuarios.criar(nome, login, gerar_hash_senha(senha))

    except IntegrityError:
        print(f"Erro: O login '{login}' já existe.")
        return

    print(f"Usuário criado: {usuario['nome']} (login: {usuario['login']})")


def trocar_senha() -> None:
    usuario = pedir_usuario()

    if usuario is None:
        return

    senha = pedir_senha()

    if senha is None:
        return

    usuarios.trocar_senha(usuario["id"], gerar_hash_senha(senha))
    print(f"Senha trocada: {usuario['nome']}. As sessões abertas foram encerradas.")


def ativar_ou_desativar() -> None:
    usuario = pedir_usuario()

    if usuario is None:
        return

    ativo = not usuario["ativo"]
    usuarios.definir_ativo(usuario["id"], ativo)
    print(f"{usuario['nome']} agora está {'ativo' if ativo else 'inativo'}")

def listar() -> None:
    for usuario in usuarios.listar():
        situacao = "ativo" if usuario["ativo"] else "inativo"
        print(f"{usuario['login']} | {usuario['nome']} | {situacao}")

OPCOES = {
    "1": ("Listar usuários", listar),
    "2": ("Criar usuário", criar),
    "3": ("Trocar senha", trocar_senha),
    "4": ("Ativar ou desativar", ativar_ou_desativar),
}


def main() -> None:
    for numero, (titulo, _) in OPCOES.items():
        print(f"{numero}. {titulo}")

    opcao = OPCOES.get(input("Opção: ").strip())

    if opcao is None:
        print("Erro: opção inválida.")
        return

    _, executar = opcao
    executar()

if __name__ == "__main__":
    main()