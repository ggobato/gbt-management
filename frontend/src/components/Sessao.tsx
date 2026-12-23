import { useEffect, useRef, useState, type ReactNode } from 'react'
import { buscarUsuarioLogado, type Usuario } from '../api/auth'
import { ApiError, definirAoExpirar } from '../api/http'
import { UsuarioContext } from '../lib/sessao'
import LoginPage from '../pages/LoginPage'

// Porteiro do frontend: decide se mostra o login ou o sistema.
// Isto é só para a tela. Quem protege os dados de verdade é o backend, que responde 401 sem sessão.

type Estado =
  | { tipo: 'verificando' }
  | { tipo: 'erro' }
  | { tipo: 'fora' }
  | { tipo: 'dentro'; usuario: Usuario }

// Chamadas à API que ficaram esperando a pessoa entrar de novo
type Espera = { promessa: Promise<void>; liberar: () => void }

function Sessao({ children }: { children: ReactNode }) {
  const [estado, setEstado] = useState<Estado>({ tipo: 'verificando' })
  const [expirada, setExpirada] = useState(false)
  const espera = useRef<Espera | null>(null)

  // Ao abrir o sistema: o cookie que o navegador tem ainda vale?
  useEffect(() => {
    let cancelado = false

    buscarUsuarioLogado()
      .then((usuario) => {
        if (!cancelado) setEstado({ tipo: 'dentro', usuario })
      })
      .catch((erro: unknown) => {
        if (cancelado) return
        const semLogin = erro instanceof ApiError && erro.status === 401
        setEstado({ tipo: semLogin ? 'fora' : 'erro' })
      })

    return () => {
      cancelado = true
    }
  }, [])

  // Sessão vencida no meio do uso: o http.ts chama esta função e espera a promessa.
  // Se várias chamadas falharem juntas, todas esperam a mesma.
  useEffect(() => {
    definirAoExpirar(() => {
      if (espera.current === null) {
        let liberar = () => {}
        const promessa = new Promise<void>((resolve) => {
          liberar = resolve
        })
        espera.current = { promessa, liberar }
        setExpirada(true)
      }
      return espera.current.promessa
    })
    return () => definirAoExpirar(null)
  }, [])

  function aoEntrar(usuario: Usuario) {
    setEstado({ tipo: 'dentro', usuario })
    setExpirada(false)
    espera.current?.liberar()
    espera.current = null
  }

  if (estado.tipo === 'verificando') return null

  if (estado.tipo === 'erro') {
    return (
      <div className="mx-auto max-w-md px-6 py-24">
        <h1 className="font-display text-[28px] font-medium text-marinho">Sistema fora do ar</h1>
        <p className="mt-1 text-suave">
          Não foi possível falar com a API. Confira se o backend (uvicorn) está rodando.
        </p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-5 rounded-md bg-marinho px-4 py-2 font-medium text-white hover:bg-marinho-claro"
        >
          Tentar de novo
        </button>
      </div>
    )
  }

  if (estado.tipo === 'fora') return <LoginPage aoEntrar={aoEntrar} />

  // Com a sessão vencida, a tela atual continua montada por baixo do login: nada do que foi digitado se perde.
  // inert = não recebe clique nem Tab enquanto o login está na frente.
  return (
    <UsuarioContext value={estado.usuario}>
      <div inert={expirada}>{children}</div>
      {expirada && (
        <div className="fixed inset-0 z-60 overflow-y-auto">
          <LoginPage aoEntrar={aoEntrar} aviso="Sua sessão terminou. Entre de novo para continuar de onde parou." />
        </div>
      )}
    </UsuarioContext>
  )
}

export default Sessao
