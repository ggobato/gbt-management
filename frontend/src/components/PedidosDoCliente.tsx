import { useEffect, useState } from 'react'
import { mensagemDeErro } from '../api/http'
import { listarPedidos, type PedidoResumo } from '../api/pedidos'
import TabelaPedidos from './TabelaPedidos'

// Bloco "Pedidos" da ficha do cliente
function PedidosDoCliente({ clienteId }: { clienteId: number }) {
  const [pedidos, setPedidos] = useState<PedidoResumo[] | null>(null)
  const [erro, setErro] = useState<string | null>(null)

  useEffect(() => {
    let cancelado = false

    listarPedidos({ clienteId })
      .then((lista) => {
        if (!cancelado) setPedidos(lista)
      })
      .catch((e: unknown) => {
        if (!cancelado) setErro(mensagemDeErro(e))
      })

    return () => {
      cancelado = true
    }
  }, [clienteId])

  return (
    <section className="mt-6 overflow-hidden rounded-lg border border-linha bg-white">
      <h2 className="px-6 pt-5 pb-3 font-display text-[17px] font-medium text-marinho">Pedidos</h2>
      {erro !== null && <p className="px-6 pb-5 text-red-700">{erro}</p>}
      {erro === null && pedidos === null && <p className="px-6 pb-5 text-suave">Carregando pedidos...</p>}
      {pedidos?.length === 0 && <p className="px-6 pb-5 text-suave">Este cliente ainda não tem pedidos.</p>}
      {pedidos !== null && pedidos.length > 0 && (
        <div className="overflow-x-auto border-t border-linha">
          <TabelaPedidos pedidos={pedidos} mostrarCliente={false} />
        </div>
      )}
    </section>
  )
}

export default PedidosDoCliente
