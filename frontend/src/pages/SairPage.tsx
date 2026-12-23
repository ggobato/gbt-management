import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { sair } from '../api/auth'

// "Sair" é uma rota, e não só um botão, para passar pelo mesmo aviso de "Sair sem salvar?" do formulário.
function SairPage() {
  const [erro, setErro] = useState(false)

  useEffect(() => {
    sair()
      // Recarrega o sistema do zero: nenhum dado de cliente fica na memória da página.
      .then(() => window.location.replace('/'))
      .catch(() => setErro(true))
  }, [])

  if (!erro) return <p className="text-suave">Saindo...</p>

  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="font-display text-[28px] font-medium text-marinho">Não foi possível sair</h1>
      <p className="mt-1 text-suave">Você continua conectado. Confira se o backend está rodando e tente de novo.</p>
      <Link to="/clientes" className="mt-4 inline-block font-medium text-marinho underline underline-offset-4">
        Voltar para Clientes
      </Link>
    </div>
  )
}

export default SairPage
