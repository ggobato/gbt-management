from getpass import getpass

from sqlalchemy.exc import IntegrityError

from app.crud import usuarios
from app.seguranca import gerar_hash_senha

TAMANHO_MINIMO = 8

def main() -> None:
    nome = input("Nome: ").strip()
    login = input("Login: ").strip().lower()

    if not nome or not login:
        print("Erro: nome e login são obrigatórios.")
        return

    senha = getpass("Senha (não aparece enquanto digita): ")

    if len(senha) < TAMANHO_MINIMO:
        print(f"Erro: A senha precisa ter pelo menos {TAMANHO_MINIMO} caracteres.")
        return

    if getpass("Repita a senha: ") != senha:
        print("Erro: As senhas não são iguais.")
        return

    try:
        usuario = usuarios.criar(nome, login, gerar_hash_senha(senha))

    except IntegrityError:
        print(f"Erro: O login '{login}' já existe.")
        return

    print(f"Usuário criado: {usuario['nome']} (login: {usuario['login']})")

if __name__ == "__main__":
    main()