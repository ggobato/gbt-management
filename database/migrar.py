import re
import sqlite3
from datetime import datetime
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
DB_PATH = BASE_DIR / "gestao_teste.db"
MIGRATIONS_DIR = BASE_DIR / "migrations"
BACKUPS_DIR = BASE_DIR / "backups"

def listar_migrations() -> list[tuple[int, Path]]:
    migrations = []

    for arquivo in MIGRATIONS_DIR.glob("*.sql"):
        numero = re.match(r"(\d+)_", arquivo.name)

        if numero is None:
            raise ValueError(f"Nome inválido: {arquivo.name}. Use 001_nome.sql")

        migrations.append((int(numero.group(1)), arquivo))

    return sorted(migrations)


def fazer_backup(conn: sqlite3.Connection, versao: int) -> None:
    BACKUPS_DIR.mkdir(exist_ok=True)

    momento = datetime.now().strftime("%Y%m%d_%H%M%S")
    destino = BACKUPS_DIR / f"{DB_PATH.stem}_v{versao}_{momento}.db"

    copia = sqlite3.connect(destino)
    conn.backup(copia)
    copia.close()

    print(f"Backup criado: {destino.name}")


def migrar() -> None:
    conn = sqlite3.connect(DB_PATH)

    try:
        conn.execute("PRAGMA journal_mode = WAL")
        conn.execute("PRAGMA foreign_keys = ON")

        versao = conn.execute("PRAGMA user_version").fetchone()[0]
        pendentes = [(n, arq) for n, arq in listar_migrations() if n > versao]

        print(f"Versão atual do banco: {versao}")

        if not pendentes:
            print("Nada para aplicar.")
            return

        if versao > 0:
            fazer_backup(conn, versao)

        for numero, arquivo in pendentes:
            sql = arquivo.read_text(encoding="utf-8")

            conn.executescript(
                f"BEGIN IMMEDIATE;\n{sql}\nPRAGMA user_version = {numero};\nCOMMIT;"
            )
            print(f"Aplicada: {arquivo.name}")

    except Exception:
        conn.rollback()
        print("Erro: a migração foi desfeita. O banco ficou como estava antes dela.")
        raise

    finally:
        conn.close()


if __name__ == "__main__":
    migrar()
