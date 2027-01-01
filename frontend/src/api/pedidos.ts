import { requestBlob, requestJson } from './http'

// Dinheiro vem sempre em centavos e tecido em milésimos de metro, como no banco.
// Datas vêm como "2026-12-04". Quem deixa bonito para a tela é o lib/formatos.ts.

export type Tamanho = { tamanho: string; ordem: number; quantidade: number }

export type Personalizacao = {
  tipo: 'bordado' | 'estampa' | 'sublimacao'
  arte: string
  local: string
  detalhes: string | null
}

// Serve para o item já gravado e para o item lido da planilha.
// Na planilha pode faltar qualquer coisa, por isso quase tudo aceita null.
export type ItemPedido = {
  numero: number
  modelo: string | null
  genero: string | null
  tecido: string | null
  cor_principal: string | null
  cores_secundarias: string | null
  gola: string | null
  manga: string | null
  aviamentos: string | null
  detalhes: string | null
  tecido_por_peca_milesimos: number | null
  quantidade: number | null
  preco_unit_centavos: number | null
  tamanhos: Tamanho[]
  personalizacoes: Personalizacao[]
}

export type CabecalhoPedido = {
  numero_op: string | null
  numero_orcamento: string | null
  data_pedido: string | null
  entrega_prevista: string | null
  contato: string | null
  telefone: string | null
  vendedor: string | null
  observacoes: string | null
}

// Resposta de POST /pedidos/conferir: o que foi lido da planilha. Nada disso está gravado ainda.
export type Conferencia = {
  cliente: { codigo: number | null; nome: string | null; cnpj: string | null }
  cliente_sugerido: { id: number; razao_social: string; cnpj: string | null } | null
  pedido: CabecalhoPedido
  itens: ItemPedido[]
  parcelas: {
    numero: number
    referencia: string
    valor_centavos: number
    vencimento: string | null
    pago_em: string | null
    forma: string | null
  }[]
  erros: string[]
  avisos: string[]
}

// Cada linha de GET /pedidos
export type PedidoResumo = {
  id: number
  numero_op: string
  data_pedido: string
  entrega_prevista: string | null
  cancelado_em: string | null
  cliente_id: number
  cliente_nome: string
  total_pecas: number
  total_centavos: number
  recebido_centavos: number
}

export type Recebimento = {
  id: number
  valor_centavos: number
  data: string
  forma: string
  estornado_em: string | null
}

export type Parcela = {
  numero: number
  referencia: string
  valor_centavos: number
  vencimento: string | null
  cancelado_em: string | null
  recebimentos: Recebimento[]
}

// GET /pedidos/{id}
export type Pedido = CabecalhoPedido & {
  id: number
  numero_op: string
  cliente_id: number
  cliente_nome: string
  importado_por: string
  criado_em: string
  cancelado_em: string | null
  total_pecas: number
  total_centavos: number
  recebido_centavos: number
  tecido_previsto_milesimos: number
  itens: ItemPedido[]
  parcelas: Parcela[]
}

type Filtros = { clienteId?: number; incluirCancelados?: boolean }

export function listarPedidos({ clienteId, incluirCancelados = false }: Filtros = {}): Promise<PedidoResumo[]> {
  const parametros = new URLSearchParams({ incluir_cancelados: String(incluirCancelados) })
  if (clienteId !== undefined) parametros.set('cliente_id', String(clienteId))
  return requestJson<PedidoResumo[]>(`/pedidos?${parametros}`)
}

export function buscarPedido(id: number): Promise<Pedido> {
  return requestJson<Pedido>(`/pedidos/${id}`)
}

// FormData é o formato de envio de arquivos. Os nomes são os mesmos dos parâmetros do router.
export function conferirPlanilha(planilha: File): Promise<Conferencia> {
  const corpo = new FormData()
  corpo.append('planilha', planilha)
  return requestJson<Conferencia>('/pedidos/conferir', { method: 'POST', body: corpo })
}

export function importarPedido(planilha: File, clienteId: number): Promise<Pedido> {
  const corpo = new FormData()
  corpo.append('planilha', planilha)
  corpo.append('cliente_id', String(clienteId))
  return requestJson<Pedido>('/pedidos', { method: 'POST', body: corpo })
}

export function baixarPlanilha(id: number): Promise<Blob> {
  return requestBlob(`/pedidos/${id}/planilha`)
}

export function cancelarPedido(id: number): Promise<Pedido> {
  return requestJson<Pedido>(`/pedidos/${id}/cancelar`, { method: 'POST' })
}
