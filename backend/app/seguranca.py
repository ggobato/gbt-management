import hashlib
import hmac
import secrets

N = 2**17
R = 8
P = 1
MEMORIA_MAXIMA = 256 * 1024 * 1024

def _calcular(senha: str, sal: bytes) -> bytes:
    return hashlib.scrypt(
        senha.encode("utf-8"),
        salt=sal,
        n=N,
        r=R,
        p=P,
        maxmem=MEMORIA_MAXIMA,
        dklen=32
    )


def gerar_hash_senha(senha:str) -> str:
    sal = secrets.token_bytes(16)

    return f"{sal.hex()}${_calcular(senha, sal).hex()}"


def verificar_senha(senha: str, senha_hash: str) -> bool:
    sal, esperado = senha_hash.split("$")
    calculado = _calcular(senha, bytes.fromhex(sal))

    return hmac.compare_digest(calculado, bytes.fromhex(esperado))

def gerar_token() -> str:
    return secrets.token_urlsafe(32)

def gerar_hash_token(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()