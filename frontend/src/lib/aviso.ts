import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'

// Aviso curto que some sozinho, ex.: "Cliente cadastrado."
// A tela anterior pode mandar o texto junto com a navegação: navigate('/clientes', { state: { aviso: '...' } })
// Para desenhar na tela, use o components/Aviso.tsx.
export function useAviso() {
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

  return [aviso, setAviso] as const
}
