import { requestJson } from './http'

// Formato de cada item de GET /clientes (mesmas colunas do SELECT em crud.listar).
// "| null" = campo opcional no banco, pode vir vazio.
export type ClienteResumo = {
  id: number
  razao_social: string
  nome_fantasia: string | null
  nome_contato: string | null
  telefone: string | null
  email: string | null
  cidade: string | null
  uf: string | null
  ativo: number // SQLite guarda booleano como 0 ou 1
}

// Os campos que o usuário pode editar (mesma lista do CAMPOS_EDITAVEIS do backend).
export const CAMPOS_EDITAVEIS = [
  'razao_social',
  'nome_fantasia',
  'cnpj',
  'nome_contato',
  'telefone',
  'email',
  'cep',
  'logradouro',
  'numero',
  'complemento',
  'bairro',
  'cidade',
  'uf',
  'observacoes',
] as const

export type CampoEditavel = (typeof CAMPOS_EDITAVEIS)[number]

// Cliente completo, como GET /clientes/{id} devolve (SELECT *).
export type Cliente = { [campo in CampoEditavel]: string | null } & {
  id: number
  razao_social: string
  ativo: number
  criado_em: string
  atualizado_em: string
}

// O que o frontend envia no POST e no PATCH. Texto vazio "" o backend transforma em null.
export type ClienteDados = Partial<Record<CampoEditavel, string>>

export function listarClientes(incluirInativos = false): Promise<ClienteResumo[]> {
  return requestJson<ClienteResumo[]>(`/clientes?incluir_inativos=${incluirInativos}`)
}

export function buscarCliente(id: number): Promise<Cliente> {
  return requestJson<Cliente>(`/clientes/${id}`)
}

export function criarCliente(dados: ClienteDados): Promise<Cliente> {
  return requestJson<Cliente>('/clientes', {
    method: 'POST',
    body: JSON.stringify(dados),
  })
}

export function atualizarCliente(id: number, dados: ClienteDados): Promise<Cliente> {
  return requestJson<Cliente>(`/clientes/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(dados),
  })
}

// O DELETE do backend não apaga: só marca ativo = 0 (exclusão lógica).
export function desativarCliente(id: number): Promise<Cliente> {
  return requestJson<Cliente>(`/clientes/${id}`, { method: 'DELETE' })
}

export function reativarCliente(id: number): Promise<Cliente> {
  return requestJson<Cliente>(`/clientes/${id}/reativar`, { method: 'PATCH' })
}
