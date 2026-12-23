import type { ReactNode } from 'react'

type CampoProps = {
  id: string
  rotulo: string
  erro?: string
  dica?: string // texto cinza embaixo do campo; some quando há erro
  obrigatorio?: boolean
  className?: string
  children: ReactNode
}

// Rótulo + campo + mensagem de erro. Usado em todos os formulários do sistema.
function Campo({ id, rotulo, erro, dica, obrigatorio = false, className = '', children }: CampoProps) {
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-[13px] font-medium text-tinta">
        {rotulo}
        {obrigatorio && <span className="ml-1.5 font-normal text-suave">obrigatório</span>}
      </label>
      {children}
      {erro ? (
        <p className="mt-1 text-[12.5px] text-red-700">{erro}</p>
      ) : (
        dica && <p className="mt-1 text-[12.5px] text-apagado">{dica}</p>
      )}
    </div>
  )
}

export default Campo
