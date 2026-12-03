import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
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

  // Aviso enviado pelo formulário ao salvar, ex.: "Cliente cadastrado."
  const location = useLocation()
  const navigate = useNavigate()
  const [aviso, setAviso] = useState<string | null>(
    () => (location.state as { aviso?: string } | null)?.aviso ?? null,
  )

  // Apaga o aviso do histórico, para ele não voltar se a página for recarregada.
  useEffect(() => {
    if (location.state) navigate(location.pathname, { replace: true, state: null })
  }, [location.state, location.pathname, navigate])

  // O aviso some sozinho depois de 3 segundos (3000 ms).
  useEffect(() => {
    if (!aviso) return
    const timer = setTimeout(() => setAviso(null), 3000)
    return () => clearTimeout(timer)
  }, [aviso])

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

  const todos = estado.tipo === 'ok' ? estado.clientes : []
  const filtrados = todos.filter((cliente) => combinaComBusca(cliente, busca))

  return (
    <div className="mx-auto max-w-6xl">
      <header className="mb-6 flex items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-[28px] font-medium text-marinho">Clientes</h1>
          {estado.tipo === 'ok' && (
            <p className="mt-1 text-suave">
              {filtrados.length === todos.length
                ? `${todos.length} cliente(s)`
                : `Mostrando ${filtrados.length} de ${todos.length} cliente(s)`}
            </p>
          )}
        </div>
        <Link
          to="/clientes/novo"
          className="rounded-md bg-marinho px-4 py-2 font-medium text-white hover:bg-marinho-claro"
        >
          Novo cliente
        </Link>
      </header>

      {/* Aviso flutuante no canto da tela: como não ocupa espaço na página,
          a tabela não "pula" quando ele aparece ou some. */}
      {aviso && (
        <div
          role="status"
          className="fixed right-6 bottom-6 z-40 flex items-center gap-2.5 rounded-lg bg-marinho px-4 py-3 text-white shadow-lg"
        >
          <svg
            viewBox="0 0 16 16"
            aria-hidden="true"
            className="h-4 w-4 text-dourado"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M3 8.5l3.2 3L13 5" />
          </svg>
          {aviso}
        </div>
      )}

      {/* Barra de ferramentas: busca + filtro de inativos */}
      <div className="mb-4 flex flex-wrap items-center gap-5">
        <input
          type="search"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          placeholder="Buscar por nome, contato, e-mail ou cidade"
          className="w-full max-w-sm rounded-md border border-linha bg-white px-3 py-2 outline-none placeholder:text-apagado focus:border-marinho/40 focus:ring-3 focus:ring-marinho/10"
        />
        <label className="flex items-center gap-2 text-suave">
          <input
            type="checkbox"
            checked={incluirInativos}
            onChange={(e) => setIncluirInativos(e.target.checked)}
            className="h-4 w-4 accent-marinho"
          />
          Mostrar inativos
        </label>
      </div>

      {estado.tipo === 'carregando' && <p className="text-suave">Carregando clientes...</p>}

      {estado.tipo === 'erro' && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-800">
          <p className="font-medium">Não foi possível carregar os clientes.</p>
          <p className="mt-1">{estado.mensagem}</p>
          <p className="mt-2 text-red-700">Confira se o backend (uvicorn) está rodando e recarregue a página.</p>
        </div>
      )}

      {estado.tipo === 'ok' && todos.length === 0 && (
        <p className="text-suave">Nenhum cliente cadastrado ainda.</p>
      )}

      {estado.tipo === 'ok' && todos.length > 0 && <TabelaClientes clientes={filtrados} busca={busca} />}
    </div>
  )
}

function TabelaClientes({ clientes, busca }: { clientes: ClienteResumo[]; busca: string }) {
  return (
    <div className="overflow-x-auto rounded-lg border border-linha bg-white">
      <table className="w-full text-left">
        <thead className="border-b border-linha bg-fundo/50 text-[12.5px] text-suave">
          <tr>
            <th className="px-4 py-3 font-medium">Cliente</th>
            <th className="px-4 py-3 font-medium">Contato</th>
            <th className="px-4 py-3 font-medium">E-mail</th>
            <th className="px-4 py-3 font-medium">Cidade / UF</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-linha-suave">
          {clientes.map((cliente) => (
            <LinhaCliente key={cliente.id} cliente={cliente} />
          ))}
        </tbody>
      </table>

      {clientes.length === 0 && (
        <p className="px-4 py-6 text-center text-suave">Nenhum cliente encontrado para "{busca}".</p>
      )}
    </div>
  )
}

function LinhaCliente({ cliente }: { cliente: ClienteResumo }) {
  const inativo = cliente.ativo === 0
  const local = [cliente.cidade, cliente.uf].filter(Boolean).join(' / ')

  return (
    <tr className={`align-top ${inativo ? 'text-apagado' : ''}`}>
      <td className="px-4 py-3">
        <div className="flex items-center gap-2">
          <Link
            to={`/clientes/${cliente.id}`}
            className={`font-medium hover:text-marinho hover:underline underline-offset-4 ${inativo ? '' : 'text-tinta'}`}
          >
            {cliente.razao_social}
          </Link>
          {inativo && (
            <span className="rounded-full bg-linha-suave px-2 py-px text-[11.5px] font-medium text-suave">
              Inativo
            </span>
          )}
        </div>
        {cliente.nome_fantasia && <div className="mt-0.5 text-[12.5px] text-suave">{cliente.nome_fantasia}</div>}
      </td>
      <td className="px-4 py-3">
        <div>{cliente.nome_contato ?? '—'}</div>
        {cliente.telefone && <div className="mt-0.5 text-[12.5px] text-suave">{cliente.telefone}</div>}
      </td>
      <td className="px-4 py-3">{cliente.email ?? '—'}</td>
      <td className="px-4 py-3">{local || '—'}</td>
    </tr>
  )
}

export default ClientesPage
