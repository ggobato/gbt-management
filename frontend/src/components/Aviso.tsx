// Aviso flutuante no canto da tela: como não ocupa espaço na página, nada "pula" quando ele aparece ou some.
function Aviso({ texto }: { texto: string | null }) {
  if (texto === null) return null

  return (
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
      {texto}
    </div>
  )
}

export default Aviso
