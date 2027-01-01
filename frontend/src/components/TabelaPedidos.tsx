import { Link } from 'react-router'
import type { PedidoResumo } from '../api/pedidos'
import { formatarData, formatarNumero, formatarReais } from '../lib/formatos'

type TabelaPedidosProps = {
  pedidos: PedidoResumo[]
  mostrarCliente?: boolean // na ficha do cliente, a coluna seria sempre igual
}

// Usada na lista de pedidos e na ficha do cliente
function TabelaPedidos({ pedidos, mostrarCliente = true }: TabelaPedidosProps) {
  // Em tela menor, a data do pedido dá lugar ao nome do cliente. A de entrega continua.
  const classeData = mostrarCliente ? 'px-4 py-3 max-xl:hidden' : 'px-4 py-3'

  return (
    <table className="w-full text-left">
      <thead className="border-b border-linha bg-fundo/50 text-[12.5px] text-suave">
        <tr>
          <th className="px-4 py-3 font-medium">O.P.</th>
          {mostrarCliente && <th className="px-4 py-3 font-medium">Cliente</th>}
          <th className={`font-medium ${classeData}`}>Pedido</th>
          <th className="px-4 py-3 font-medium">Entrega</th>
          <th className="px-4 py-3 text-right font-medium">Peças</th>
          <th className="px-4 py-3 text-right font-medium">Total</th>
          <th className="px-4 py-3 text-right font-medium">Recebido</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-linha-suave">
        {pedidos.map((pedido) => {
          const cancelado = pedido.cancelado_em !== null
          return (
            <tr key={pedido.id} className={`align-top tabular-nums ${cancelado ? 'text-apagado' : ''}`}>
              <td className="px-4 py-3 whitespace-nowrap">
                <Link
                  to={`/pedidos/${pedido.id}`}
                  className={`font-medium underline-offset-4 hover:text-marinho hover:underline ${cancelado ? '' : 'text-tinta'}`}
                >
                  {pedido.numero_op}
                </Link>
                {cancelado && (
                  <span className="ml-2 rounded-full bg-linha-suave px-2 py-px text-[11.5px] font-medium text-suave">
                    Cancelado
                  </span>
                )}
              </td>
              {mostrarCliente && <td className="px-4 py-3">{pedido.cliente_nome}</td>}
              <td className={classeData}>{formatarData(pedido.data_pedido)}</td>
              <td className="px-4 py-3">{formatarData(pedido.entrega_prevista)}</td>
              <td className="px-4 py-3 text-right">{formatarNumero(pedido.total_pecas)}</td>
              <td className="px-4 py-3 text-right whitespace-nowrap">{formatarReais(pedido.total_centavos)}</td>
              <td className="px-4 py-3 text-right whitespace-nowrap">{formatarReais(pedido.recebido_centavos)}</td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}

export default TabelaPedidos
