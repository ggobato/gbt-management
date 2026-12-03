// Função base para conversar com a API.
// Todas as chamadas passam por aqui, então o tratamento de erro fica num lugar só.

export class ApiError extends Error {
  status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

export async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  // O "/api" na frente é o que faz o proxy do Vite repassar para o FastAPI.
  const response = await fetch(`/api${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...init?.headers },
  })

  if (!response.ok) {
    throw new ApiError(response.status, await extrairMensagem(response))
  }

  return response.json() as Promise<T>
}

// O FastAPI devolve erros como {"detail": "..."} (HTTPException)
// ou {"detail": [{ "msg": "..." }, ...]} (erro de validação do Pydantic, 422).
async function extrairMensagem(response: Response): Promise<string> {
  try {
    const body = await response.json()
    if (typeof body.detail === 'string') return body.detail
    if (Array.isArray(body.detail)) {
      return body.detail.map((erro: { msg: string }) => erro.msg).join('; ')
    }
  } catch {
    // Resposta sem JSON (ex.: API desligada e o proxy devolveu 502/504).
  }
  return `Erro ${response.status} ao chamar a API.`
}
