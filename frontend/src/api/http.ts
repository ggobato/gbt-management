// Função base para conversar com a API.
// Todas as chamadas passam por aqui, então o tratamento de erro fica num lugar só.

export class ApiError extends Error {
  status: number
  // Erros ligados a um campo específico do formulário, ex.: { cnpj: "Formato de CNPJ inválido." }
  campos: Record<string, string>

  constructor(status: number, message: string, campos: Record<string, string> = {}) {
    super(message)
    this.status = status
    this.campos = campos
  }
}

export async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  // O "/api" na frente é o que faz o proxy do Vite repassar para o FastAPI.
  const response = await fetch(`/api${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...init?.headers },
  })

  if (!response.ok) {
    throw await criarErro(response)
  }

  return response.json() as Promise<T>
}

// Formato de cada erro de validação que o Pydantic devolve no 422.
// loc = onde está o erro, ex.: ["body", "cnpj"]
type ErroValidacao = { loc: (string | number)[]; msg: string }

// O FastAPI devolve erros de dois jeitos:
//   HTTPException       -> {"detail": "CNPJ já cadastrado."}
//   validação (422)     -> {"detail": [{"loc": ["body", "cnpj"], "msg": "Value error, ..."}]}
async function criarErro(response: Response): Promise<ApiError> {
  let body: { detail?: unknown }
  try {
    body = await response.json()
  } catch {
    // Resposta sem JSON (ex.: API desligada e o proxy devolveu 502/504).
    return new ApiError(response.status, `Erro ${response.status} ao chamar a API.`)
  }

  if (typeof body.detail === 'string') {
    return new ApiError(response.status, body.detail)
  }

  if (Array.isArray(body.detail)) {
    const campos: Record<string, string> = {}
    const gerais: string[] = []

    for (const erro of body.detail as ErroValidacao[]) {
      const campo = erro.loc.length > 1 ? String(erro.loc[erro.loc.length - 1]) : null
      const mensagem = traduzirMensagem(campo, erro.msg)
      if (campo) campos[campo] = mensagem
      else gerais.push(mensagem)
    }

    const resumo = gerais.length > 0 ? gerais.join(' ') : 'Corrija os campos destacados.'
    return new ApiError(response.status, resumo, campos)
  }

  return new ApiError(response.status, `Erro ${response.status} ao chamar a API.`)
}

// Os ValueError que você escreveu nos validators chegam como "Value error, <sua mensagem>".
// As mensagens automáticas do Pydantic vêm em inglês; traduzimos as que aparecem no sistema.
function traduzirMensagem(campo: string | null, msg: string): string {
  if (msg.startsWith('Value error, ')) return msg.slice('Value error, '.length)
  if (campo === 'email') return 'E-mail inválido.'
  if (campo === 'razao_social') return 'Informe a razão social.'
  return msg
}
