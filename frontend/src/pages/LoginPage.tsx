import { useRef, useState, type FormEvent } from 'react'
import { entrar, type Usuario } from '../api/auth'
import { ApiError } from '../api/http'
import Campo from '../components/Campo'
import { classeCampo } from '../lib/estilos'

type LoginPageProps = {
  aoEntrar: (usuario: Usuario) => void
  aviso?: string // usado quando a sessão vence
}

function LoginPage({ aoEntrar, aviso }: LoginPageProps) {
  const [login, setLogin] = useState('')
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  const [entrando, setEntrando] = useState(false)
  const campoSenha = useRef<HTMLInputElement>(null)

  async function enviar(evento: FormEvent) {
    evento.preventDefault()
    setErro(null)

    if (login.trim() === '' || senha === '') {
      setErro('Informe o login e a senha.')
      return
    }

    setEntrando(true)
    try {
      aoEntrar(await entrar(login, senha))
    } catch (e) {
      setEntrando(false)
      if (e instanceof ApiError && e.status < 500) {
        setErro(e.message)
        setSenha('')
        campoSenha.current?.focus()
      } else {
        setErro('Não foi possível falar com a API. Confira se o backend está rodando.')
      }
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-fundo md:flex-row">
      <div className="flex items-center justify-center bg-marinho px-8 py-10 md:w-2/5">
        <img
          src="/logo-horizontal-claro.svg"
          alt="Gobato confecções e uniformes corporativos"
          className="w-52 md:w-64"
        />
      </div>

      <main className="flex flex-1 justify-center px-6 py-12 md:items-center">
        <form onSubmit={enviar} noValidate className="w-full max-w-xs">
          <h1 className="font-display text-[28px] font-medium text-marinho">Entrar</h1>
          {aviso && <p className="mt-1 text-suave">{aviso}</p>}

          {erro && (
            <div role="alert" className="mt-5 rounded-lg border border-red-200 bg-red-50 p-3 text-red-800">
              {erro}
            </div>
          )}

          <Campo id="login" rotulo="Login" className="mt-6">
            <input
              id="login"
              value={login}
              onChange={(e) => setLogin(e.target.value)}
              autoFocus
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              className={classeCampo()}
            />
          </Campo>

          <Campo id="senha" rotulo="Senha" className="mt-4">
            <input
              id="senha"
              ref={campoSenha}
              type="password"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              autoComplete="current-password"
              className={classeCampo()}
            />
          </Campo>

          <button
            type="submit"
            disabled={entrando}
            className="mt-6 w-full rounded-md bg-marinho px-4 py-2.5 font-medium text-white hover:bg-marinho-claro disabled:opacity-60"
          >
            {entrando ? 'Entrando...' : 'Entrar'}
          </button>
        </form>
      </main>
    </div>
  )
}

export default LoginPage
