// Formatação só para exibir. O banco guarda sem pontuação (o backend limpa ao salvar).

export const UFS = [
  'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG', 'PA',
  'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO',
]

// "12345678000190" -> "12.345.678/0001-90"
export function formatarCnpj(cnpj: string): string {
  if (cnpj.length !== 14) return cnpj
  return `${cnpj.slice(0, 2)}.${cnpj.slice(2, 5)}.${cnpj.slice(5, 8)}/${cnpj.slice(8, 12)}-${cnpj.slice(12)}`
}

// "13010000" -> "13010-000"
export function formatarCep(cep: string): string {
  if (cep.length !== 8) return cep
  return `${cep.slice(0, 5)}-${cep.slice(5)}`
}
