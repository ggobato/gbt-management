// Janela de confirmação, ex.: "Sair sem salvar?". O botão da direita é a ação perigosa.

type ConfirmacaoProps = {
  titulo: string
  texto: string
  textoCancelar: string
  textoConfirmar: string
  ocupado?: boolean // true enquanto a ação está em andamento: trava os botões
  onCancelar: () => void
  onConfirmar: () => void
}

function Confirmacao({
  titulo,
  texto,
  textoCancelar,
  textoConfirmar,
  ocupado = false,
  onCancelar,
  onConfirmar,
}: ConfirmacaoProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-tinta/30 p-4"
      onKeyDown={(e) => {
        if (e.key === 'Escape' && !ocupado) onCancelar()
      }}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirmacao-titulo"
        aria-describedby="confirmacao-texto"
        className="w-full max-w-sm rounded-lg border border-linha bg-white p-6 shadow-xl"
      >
        <h2 id="confirmacao-titulo" className="font-display text-[19px] font-medium text-marinho">
          {titulo}
        </h2>
        <p id="confirmacao-texto" className="mt-2 text-suave">
          {texto}
        </p>
        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            autoFocus
            onClick={onCancelar}
            disabled={ocupado}
            className="rounded-md border border-linha bg-white px-4 py-2 font-medium text-tinta hover:bg-fundo disabled:opacity-50"
          >
            {textoCancelar}
          </button>
          <button
            type="button"
            onClick={onConfirmar}
            disabled={ocupado}
            className="rounded-md bg-red-700 px-4 py-2 font-medium text-white hover:bg-red-800 disabled:opacity-60"
          >
            {textoConfirmar}
          </button>
        </div>
      </div>
    </div>
  )
}

export default Confirmacao
