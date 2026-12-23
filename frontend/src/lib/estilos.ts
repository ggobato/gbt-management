// Aparência padrão de input, select e textarea. Com erro, a borda fica vermelha.
export function classeCampo(erro?: string): string {
  const base =
    'w-full rounded-md border bg-white px-3 py-2 outline-none placeholder:text-apagado focus:ring-3'
  return erro
    ? `${base} border-red-400 focus:ring-red-100`
    : `${base} border-linha focus:border-marinho/40 focus:ring-marinho/10`
}
