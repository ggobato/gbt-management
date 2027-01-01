import type { ReactNode } from 'react'
import type { CabecalhoPedido, ItemPedido, Personalizacao } from '../api/pedidos'
import { formatarData, formatarMetros, formatarNumero, formatarReais } from '../lib/formatos'

// Blocos que mostram um pedido. São usados em duas telas: na conferência da planilha,
// antes de gravar, e na página do pedido já importado. Assim as duas ficam iguais.

const GENEROS: Record<string, string> = {
  masculino: 'Masculino',
  feminino: 'Feminino',
  unissex: 'Unissex',
}

const TIPOS: Record<Personalizacao['tipo'], string> = {
  bordado: 'Bordado',
  estampa: 'Estampa',
  sublimacao: 'Sublimação',
}

export function Cartao({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section className="mt-6 rounded-lg border border-linha bg-white">
      <h2 className="px-6 pt-5 font-display text-[17px] font-medium text-marinho">{titulo}</h2>
      {children}
    </section>
  )
}

// Rótulo pequeno em cima, valor embaixo
export function Dado({ rotulo, children }: { rotulo: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-[12.5px] text-suave">{rotulo}</dt>
      <dd className="mt-0.5 wrap-break-word">{children ?? '—'}</dd>
    </div>
  )
}

export function DadosPedido({ pedido }: { pedido: CabecalhoPedido }) {
  return (
    <Cartao titulo="Dados do pedido">
      <dl className="grid grid-cols-2 gap-x-6 gap-y-4 px-6 pt-4 pb-6 lg:grid-cols-4">
        <Dado rotulo="Número da O.P.">{pedido.numero_op}</Dado>
        <Dado rotulo="Orçamento">{pedido.numero_orcamento}</Dado>
        <Dado rotulo="Data do pedido">{formatarData(pedido.data_pedido)}</Dado>
        <Dado rotulo="Entrega prevista">{formatarData(pedido.entrega_prevista)}</Dado>
        <Dado rotulo="Contato">{pedido.contato}</Dado>
        <Dado rotulo="Telefone">{pedido.telefone}</Dado>
        <Dado rotulo="Vendedor">{pedido.vendedor}</Dado>
        {pedido.observacoes && (
          <div className="col-span-full whitespace-pre-line">
            <Dado rotulo="Observações">{pedido.observacoes}</Dado>
          </div>
        )}
      </dl>
    </Cartao>
  )
}

export function ItensPedido({ itens }: { itens: ItemPedido[] }) {
  return (
    <Cartao titulo="Itens">
      {itens.length === 0 ? (
        <p className="px-6 pt-3 pb-6 text-suave">Nenhum item encontrado na planilha.</p>
      ) : (
        <ul className="divide-y divide-linha-suave">
          {itens.map((item) => (
            <Item key={item.numero} item={item} />
          ))}
        </ul>
      )}
    </Cartao>
  )
}

function Item({ item }: { item: ItemPedido }) {
  const { quantidade, preco_unit_centavos: preco, tecido_por_peca_milesimos: tecidoPorPeca } = item

  // Tecido e cor aparecem sempre, mesmo vazios, porque a produção precisa deles.
  // O resto só aparece quando foi preenchido.
  const detalhes: [string, string | null][] = [
    ['Cores secundárias', item.cores_secundarias],
    ['Gola', item.gola],
    ['Manga', item.manga],
    ['Aviamentos', item.aviamentos],
    ['Tecido por peça', tecidoPorPeca === null ? null : formatarMetros(tecidoPorPeca)],
    ['Detalhes', item.detalhes],
  ]

  return (
    <li className="px-6 py-5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h3 className="font-medium">
          {item.numero}. {item.modelo ?? 'Sem modelo'}
          {item.genero && (
            <span className="ml-2 font-normal text-suave">{GENEROS[item.genero] ?? item.genero}</span>
          )}
        </h3>
        <p className="tabular-nums text-suave">
          {quantidade === null ? '?' : formatarNumero(quantidade)} peças a{' '}
          {preco === null ? '?' : formatarReais(preco)}
          {quantidade !== null && preco !== null && (
            <span className="ml-4 font-medium text-tinta">{formatarReais(quantidade * preco)}</span>
          )}
        </p>
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3 lg:grid-cols-4">
        <Dado rotulo="Tecido">{item.tecido}</Dado>
        <Dado rotulo="Cor principal">{item.cor_principal}</Dado>
        {detalhes.map(
          ([rotulo, valor]) =>
            valor && (
              <Dado key={rotulo} rotulo={rotulo}>
                {valor}
              </Dado>
            ),
        )}
      </dl>

      {item.tamanhos.length > 0 && (
        <ul aria-label="Tamanhos" className="mt-4 flex flex-wrap gap-2">
          {item.tamanhos.map((t) => (
            <li
              key={t.tamanho}
              className="min-w-14 overflow-hidden rounded-md border border-linha text-center tabular-nums"
            >
              <div className="bg-fundo px-2 py-1 text-[12.5px] text-suave">{t.tamanho}</div>
              <div className="px-2 py-1 font-medium">{formatarNumero(t.quantidade)}</div>
            </li>
          ))}
        </ul>
      )}

      {item.personalizacoes.length > 0 && (
        <ul aria-label="Bordados e estampas" className="mt-4 space-y-1">
          {item.personalizacoes.map((p, i) => (
            <li key={i}>
              <span className="font-medium">{TIPOS[p.tipo]}:</span> {p.arte}, {p.local}
              {p.detalhes && <span className="text-suave"> ({p.detalhes})</span>}
            </li>
          ))}
        </ul>
      )}
    </li>
  )
}

// Formato único das parcelas para a tela. Cada página monta o seu a partir do que a API devolve.
export type ParcelaTela = {
  numero: number
  referencia: string
  valor_centavos: number
  vencimento: string | null
  cancelada: boolean
  pagamentos: { data: string; forma: string; valor_centavos: number; estornado: boolean }[]
}

export function ParcelasPedido({ parcelas }: { parcelas: ParcelaTela[] }) {
  return (
    <Cartao titulo="Parcelas">
      {parcelas.length === 0 ? (
        <p className="px-6 pt-3 pb-6 text-suave">Nenhuma parcela preenchida.</p>
      ) : (
        <div className="overflow-x-auto pt-2 pb-2">
          <table className="w-full text-left">
            <thead className="border-b border-linha text-[12.5px] text-suave">
              <tr>
                <th className="py-2 pr-4 pl-6 font-medium">Parcela</th>
                <th className="px-4 py-2 font-medium">Vencimento</th>
                <th className="px-4 py-2 font-medium">Pagamento</th>
                <th className="py-2 pr-6 pl-4 text-right font-medium">Valor</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-linha-suave">
              {parcelas.map((parcela) => (
                <tr key={parcela.numero} className="align-top">
                  <td className="py-3 pr-4 pl-6">
                    {parcela.numero}. {parcela.referencia}
                  </td>
                  <td className="px-4 py-3 tabular-nums">{formatarData(parcela.vencimento)}</td>
                  <td className="px-4 py-3">
                    {parcela.pagamentos.length === 0 && (
                      <span className="text-suave">{parcela.cancelada ? 'Cancelada' : 'Em aberto'}</span>
                    )}
                    {parcela.pagamentos.map((p, i) => (
                      <div key={i} className={p.estornado ? 'text-apagado' : ''}>
                        {/* Pagamento em partes: mostra quanto entrou em cada uma */}
                        {p.valor_centavos !== parcela.valor_centavos && `${formatarReais(p.valor_centavos)} `}
                        {p.forma} em {formatarData(p.data)}
                        {p.estornado && ' (estornado)'}
                      </div>
                    ))}
                  </td>
                  <td className="py-3 pr-6 pl-4 text-right tabular-nums">{formatarReais(parcela.valor_centavos)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Cartao>
  )
}
