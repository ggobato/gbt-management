import { useEffect, useState } from 'react'
import { listarClientes, type ClienteResumo } from './api/clientes'

// Página temporária do passo 2b: só testa se o frontend consegue falar com a API.
// No 2c ela vira o layout de verdade com a lista de clientes.

type Estado =
  | { tipo: 'carregando' }
  | { tipo: 'erro'; mensagem: string }
  | { tipo: 'ok'; clientes: ClienteResumo[] }

function App() {
  const [estado, setEstado] = useState<Estado>({ tipo: 'carregando' })

  useEffect(() => {
    let cancelado = false

    listarClientes()
      .then((clientes) => {
        if (!cancelado) setEstado({ tipo: 'ok', clientes })
      })
      .catch((erro: unknown) => {
        if (cancelado) return
        const mensagem = erro instanceof Error ? erro.message : String(erro)
        setEstado({ tipo: 'erro', mensagem })
      })

    // Se o componente sair da tela antes da resposta chegar, ignoramos a resposta.
    return () => {
      cancelado = true
    }
  }, [])

  return (
    <main className="min-h-screen bg-slate-50 px-6 py-12">
      <div className="mx-auto max-w-2xl">
        <h1 className="text-3xl font-semibold text-slate-900">GBT Management</h1>
        <p className="mt-1 text-slate-600">Teste de conexão com a API</p>

        <div className="mt-8">
          {estado.tipo === 'carregando' && <p className="text-slate-500">Carregando clientes...</p>}

          {estado.tipo === 'erro' && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-800">
              <p className="font-medium">Não foi possível falar com a API.</p>
              <p className="mt-1 text-sm">{estado.mensagem}</p>
              <p className="mt-2 text-sm text-red-700">O backend (uvicorn) está rodando?</p>
            </div>
          )}

          {estado.tipo === 'ok' && (
            <>
              <span className="inline-block rounded-full bg-emerald-100 px-3 py-1 text-sm font-medium text-emerald-700">
                API conectada — {estado.clientes.length} cliente(s) ativo(s)
              </span>

              <ul className="mt-6 divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
                {estado.clientes.map((cliente) => (
                  <li key={cliente.id} className="flex justify-between px-4 py-3">
                    <span className="font-medium text-slate-900">{cliente.razao_social}</span>
                    <span className="text-sm text-slate-500">
                      {[cliente.cidade, cliente.uf].filter(Boolean).join(' / ') || '—'}
                    </span>
                  </li>
                ))}
                {estado.clientes.length === 0 && (
                  <li className="px-4 py-3 text-slate-500">Nenhum cliente cadastrado.</li>
                )}
              </ul>
            </>
          )}
        </div>
      </div>
    </main>
  )
}

export default App
