import { requestJson } from './http'

// O que POST /auth/login e GET /auth/eu devolvem.
// O código da sessão não aparece aqui: ele fica num cookie que o JavaScript não consegue ler.
// O navegador guarda e envia esse cookie sozinho em toda chamada.
export type Usuario = {
  id: number
  nome: string
  login: string
}

export function entrar(login: string, senha: string): Promise<Usuario> {
  return requestJson<Usuario>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ login, senha }),
  })
}

export function sair(): Promise<{ message: string }> {
  return requestJson('/auth/logout', { method: 'POST' })
}

export function buscarUsuarioLogado(): Promise<Usuario> {
  return requestJson<Usuario>('/auth/eu')
}
