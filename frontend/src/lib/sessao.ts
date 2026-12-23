import { createContext, useContext } from 'react'
import type { Usuario } from '../api/auth'

// Contexto = um valor que qualquer tela consegue ler sem receber por props.
// Quem preenche é o components/Sessao.tsx, depois que a pessoa entra.
export const UsuarioContext = createContext<Usuario | null>(null)

export function useUsuario(): Usuario {
  const usuario = useContext(UsuarioContext)
  if (usuario === null) throw new Error('useUsuario só pode ser usado depois do login.')
  return usuario
}
