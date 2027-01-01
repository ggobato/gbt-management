import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { mensagemDeErro } from '../api/http'
import { listarPedidos, type PedidoResumo } from '../api/pedidos'
import TabelaPedidos from '../components/TabelaPedidos'
import { normalizar } from '../lib/formatos'

type Estado =
  | { tipo: 'carregando' }
  | { tipo: 'erro'; mensagem: string }
  | { tipo: 'ok'; pedidos: PedidoResumo[] }

function PedidosPage() {
  const [estado, setEstado] = useState<Estado>({ tipo: 'carregando' })
  const [incluirCancelados, setIncluirCancelados] = useState(false)
  const [busca, setBusca] = useState('')

  useEffect(() => {
    let cancelado = false

    listarPedidos({ incluirCancelados })
      .then((pedidos) => {
        if (!cancelado) setEstado({ tipo: 'ok', pedidos })
      })
      .catch((erro: unknown) => {
        if (!cancelado) setEstado({ tipo: 'erro', mensagem: mensagemDeErro(erro) })
      })

    return () => {
      cancelado = true
    }
  }, [incluirCancelados])

  const todos = estado.tipo === 'ok' ? estado.pedidos : []
  const termo = normalizar(busca.trim())
  const filtrados = todos.filter(
    (pedido) => normalizar(pedido.numero_op).includes(termo) || normalizar(pedido.cliente_nome).includes(termo),
  )

  return (
    <div className="mx-auto max-w-6xl">
      <header className="mb-6 flex items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-[28px] font-medium text-marinho">Pedidos</h1>
          {estado.tipo === 'ok' && (
            <p className="mt-1 text-suave">
              {filtrados.length === todos.length
                ? `${todos.length} pedido(s)`
                : `Mostrando ${filtrados.length} de ${todos.length} pedido(s)`}
            </p>
          )}
        </div>
        <Link
          to="/pedidos/importar"
          className="rounded-md bg-marinho px-4 py-2 font-medium text-white hover:bg-marinho-claro"
        >
          Importar pedido
        </Link>
      </header>

      <div className="mb-4 flex flex-wrap items-center gap-5">
        <input
          type="search"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          aria-label="Buscar pedidos"
          placeholder="Buscar por O.P. ou cliente"
          className="w-full max-w-sm rounded-md border border-linha bg-white px-3 py-2 outline-none placeholder:text-apagado focus:border-marinho/40 focus:ring-3 focus:ring-marinho/10"
        />
        <label className="flex items-center gap-2 text-suave">
          <input
            type="checkbox"
            checked={incluirCancelados}
            onChange={(e) => setIncluirCancelados(e.target.checked)}
            className="h-4 w-4 accent-marinho"
          />
          Mostrar cancelados
        </label>
      </div>

      {estado.tipo === 'carregando' && <p className="text-suave">Carregando pedidos...</p>}

      {estado.tipo === 'erro' && (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-800">
          <p className="font-medium">Não foi possível carregar os pedidos.</p>
          <p className="mt-1">{estado.mensagem}</p>
        </div>
      )}

      {estado.tipo === 'ok' && todos.length === 0 && (
        <p className="text-suave">Nenhum pedido por aqui. Importe a planilha da ordem de pedido para começar.</p>
      )}

      {estado.tipo === 'ok' && todos.length > 0 && (
        <div className="overflow-x-auto rounded-lg border border-linha bg-white">
          <TabelaPedidos pedidos={filtrados} />
          {filtrados.length === 0 && (
            <p className="px-4 py-6 text-center text-suave">Nenhum pedido encontrado para "{busca}".</p>
          )}
        </div>
      )}
    </div>
  )
}

export default PedidosPage
