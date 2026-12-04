// Consulta de endereço pelo CEP no ViaCEP (https://viacep.com.br), serviço público e gratuito.
// Diferente das outras chamadas, esta vai direto do navegador para o ViaCEP, sem passar pelo nosso backend.

export type EnderecoCep = {
  logradouro: string
  bairro: string
  cidade: string
  uf: string
}

// Recebe o CEP só com os 8 números. Devolve null quando o CEP não existe.
export async function buscarEnderecoPorCep(cep: string): Promise<EnderecoCep | null> {
  const resposta = await fetch(`https://viacep.com.br/ws/${cep}/json/`)
  if (!resposta.ok) throw new Error(`Erro ${resposta.status} ao consultar o CEP.`)

  const dados = await resposta.json()
  // CEP com formato certo mas inexistente: o ViaCEP responde 200 com {"erro": "true"}
  if (dados.erro) return null

  return {
    logradouro: dados.logradouro ?? '',
    bairro: dados.bairro ?? '',
    cidade: dados.localidade ?? '',
    uf: dados.uf ?? '',
  }
}
