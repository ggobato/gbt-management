import { useEffect, useState } from 'react'
import { listarClientes, type ClienteResumo } from '../api/clientes'

type Estado =
  | { tipo: 'carregando' }
  | { tipo: 'erro'; mensagem: string }
  | { tipo: 'ok'; clientes: ClienteResumo[] }

// "São José" -> "sao jose": busca sem diferenciar maiúsculas nem acentos.
function normalizar(texto: string): string {
  return texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
}

function combinaComBusca(cliente: ClienteResumo, busca: string): boolean {
  const campos = [
    cliente.razao_social,
    cliente.nome_fantasia,
    cliente.nome_contato,
    cliente.email,
    cliente.cidade,
  ]
  const termo = normalizar(busca.trim())
  return campos.some((campo) => campo !== null && normalizar(campo).includes(termo))
}

function ClientesPage() {
  const [estado, setEstado] = useState<Estado>({ tipo: 'carregando' })
  const [incluirInativos, setIncluirInativos] = useState(false)
  const [busca, setBusca] = useState('')

  // Busca na API ao abrir a página e de novo sempre que "mostrar inativos" mudar.
  useEffect(() => {
    let cancelado = false

    listarClientes(incluirInativos)
      .then((clientes) => {
        if (!cancelado) setEstado({ tipo: 'ok', clientes })
      })
      .catch((erro: unknown) => {
        if (cancelado) return
        const mensagem = erro instanceof Error ? erro.message : String(erro)
        setEstado({ tipo: 'erro', mensagem })
      })

    return () => {
      cancelado = true
    }
  }, [incluirInativos])

  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="text-2xl font-semibold text-slate-900">Clientes</h1>

      {/* Barra de ferramentas: busca + filtro de inativos */}
      <div className="mt-6 flex flex-wrap items-center gap-4">
        <input
          type="search"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          placeholder="Buscar por nome, contato, e-mail ou cidade..."
          className="w-full max-w-md rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-slate-500 focus:ring-2 focus:ring-slate-200"
        />
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={incluirInativos}
            onChange={(e) => setIncluirInativos(e.target.checked)}
            className="h-4 w-4 accent-slate-700"
          />
          Mostrar inativos
        </label>
      </div>

      <div className="mt-6">
        {estado.tipo === 'carregando' && <p className="text-slate-500">Carregando clientes...</p>}

        {estado.tipo === 'erro' && (
          <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-800">
            <p className="font-medium">Não foi possível carregar os clientes.</p>
            <p className="mt-1 text-sm">{estado.mensagem}</p>
            <p className="mt-2 text-sm text-red-700">O backend (uvicorn) está rodando?</p>
          </div>
        )}

        {estado.tipo === 'ok' && <TabelaClientes clientes={estado.clientes} busca={busca} />}
      </div>
    </div>
  )
}

function TabelaClientes({ clientes, busca }: { clientes: ClienteResumo[]; busca: string }) {
  const filtrados = clientes.filter((cliente) => combinaComBusca(cliente, busca))

  if (clientes.length === 0) {
    return <p className="text-slate-500">Nenhum cliente cadastrado.</p>
  }

  return (
    <>
      <p className="mb-3 text-sm text-slate-500">
        {filtrados.length === clientes.length
          ? `${clientes.length} cliente(s)`
          : `Mostrando ${filtrados.length} de ${clientes.length} cliente(s)`}
      </p>

      <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-3 font-medium">Cliente</th>
              <th className="px-4 py-3 font-medium">Contato</th>
              <th className="px-4 py-3 font-medium">E-mail</th>
              <th className="px-4 py-3 font-medium">Cidade / UF</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtrados.map((cliente) => (
              <LinhaCliente key={cliente.id} cliente={cliente} />
            ))}
          </tbody>
        </table>

        {filtrados.length === 0 && (
          <p className="px-4 py-6 text-center text-slate-500">Nenhum cliente encontrado para "{busca}".</p>
        )}
      </div>
    </>
  )
}

function LinhaCliente({ cliente }: { cliente: ClienteResumo }) {
  const inativo = cliente.ativo === 0
  const local = [cliente.cidade, cliente.uf].filter(Boolean).join(' / ')

  return (
    <tr className={inativo ? 'text-slate-400' : 'text-slate-700'}>
      <td className="px-4 py-3">
        <div className="flex items-center gap-2">
          <span className={`font-medium ${inativo ? '' : 'text-slate-900'}`}>{cliente.razao_social}</span>
          {inativo && (
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-500">
              Inativo
            </span>
          )}
        </div>
        {cliente.nome_fantasia && <div className="text-xs text-slate-500">{cliente.nome_fantasia}</div>}
      </td>
      <td className="px-4 py-3">
        <div>{cliente.nome_contato ?? '—'}</div>
        {cliente.telefone && <div className="text-xs text-slate-500">{cliente.telefone}</div>}
      </td>
      <td className="px-4 py-3">{cliente.email ?? '—'}</td>
      <td className="px-4 py-3">{local || '—'}</td>
    </tr>
  )
}

export default ClientesPage
