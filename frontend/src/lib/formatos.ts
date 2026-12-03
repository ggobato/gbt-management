// Máscaras usadas no formulário. Cada uma recebe o que foi digitado (com ou sem pontuação)
// e devolve o texto formatado. Funcionam tanto no meio da digitação quanto com o valor completo.
// CNPJ e CEP: o backend tira a pontuação antes de salvar. Telefone é guardado como aparece.

export const UFS = [
  'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG', 'PA',
  'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO',
]

// Junta os pedaços com os separadores, só até onde já foi digitado.
// Ex.: encaixar("1234567", [2, 3, 3], [".", "."]) -> "12.345.67"
function encaixar(limpo: string, tamanhos: number[], separadores: string[]): string {
  let resultado = ''
  let inicio = 0
  tamanhos.forEach((tamanho, i) => {
    const pedaco = limpo.slice(inicio, inicio + tamanho)
    if (pedaco === '') return
    resultado += (i > 0 ? separadores[i - 1] : '') + pedaco
    inicio += tamanho
  })
  return resultado
}

// "12345678000190" -> "12.345.678/0001-90"
// Aceita letras porque o CNPJ alfanumérico (novo formato da Receita) também é válido no backend.
export function formatarCnpj(valor: string): string {
  const limpo = valor.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 14)
  return encaixar(limpo, [2, 3, 3, 4, 2], ['.', '.', '/', '-'])
}

// "13010000" -> "13010-000"
export function formatarCep(valor: string): string {
  const limpo = valor.replace(/\D/g, '').slice(0, 8)
  return encaixar(limpo, [5, 3], ['-'])
}

// Só os números do CEP, para consultar o ViaCEP.
export function digitosCep(valor: string): string {
  return valor.replace(/\D/g, '')
}

// "rua das flores" -> "Rua das flores". Só a primeira letra do campo; o resto fica como foi digitado.
// \p{L} = qualquer letra, inclusive acentuada ("ágape" -> "Ágape"). Espaços no começo são ignorados.
export function primeiraMaiuscula(valor: string): string {
  return valor.replace(/^(\s*)(\p{L})/u, (_, espacos: string, letra: string) => espacos + letra.toUpperCase())
}

// "11987654321" -> "(11) 98765-4321"   |   "1132345678" -> "(11) 3234-5678"
export function formatarTelefone(valor: string): string {
  const digitos = valor.replace(/\D/g, '').slice(0, 11)
  if (digitos === '') return ''
  if (digitos.length <= 2) return `(${digitos}`

  const ddd = digitos.slice(0, 2)
  const numero = digitos.slice(2)
  if (numero.length <= 4) return `(${ddd}) ${numero}`

  // Celular tem 9 dígitos depois do DDD (5 + 4); fixo tem 8 (4 + 4)
  const corte = numero.length === 9 ? 5 : 4
  return `(${ddd}) ${numero.slice(0, corte)}-${numero.slice(corte)}`
}
