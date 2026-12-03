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

export function listarClientes(incluirInativos = false): Promise<ClienteResumo[]> {
  return requestJson<ClienteResumo[]>(`/clientes?incluir_inativos=${incluirInativos}`)
}
