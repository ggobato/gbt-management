import { useEffect, useState, type DragEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { listarClientes, type ClienteResumo } from '../api/clientes'
import { mensagemDeErro } from '../api/http'
import { conferirPlanilha, importarPedido, type Conferencia } from '../api/pedidos'
import Campo from '../components/Campo'
import { Cartao, DadosPedido, ItensPedido, ParcelasPedido } from '../components/DetalhesPedido'
import { classeCampo } from '../lib/estilos'
import { formatarCnpj, formatarNumero, formatarReais } from '../lib/formatos'

// Importar um pedido tem dois passos:
//   1. escolher a planilha -> POST /pedidos/conferir, que só lê e devolve o que encontrou
//   2. conferir na tela e confirmar -> POST /pedidos, que grava

type Estado =
  | { tipo: 'escolher'; erro?: string }
  | { tipo: 'lendo'; nome: string }
  | { tipo: 'conferir'; planilha: File; dados: Conferencia }

function ImportarPedidoPage() {
  const [estado, setEstado] = useState<Estado>({ tipo: 'escolher' })

  async function ler(arquivo: File) {
    setEstado({ tipo: 'lendo', nome: arquivo.name })
    try {
      // Guarda uma cópia na memória. Assim, o que é importado é exatamente o que foi conferido,
      // mesmo que alguém salve a planilha no Excel enquanto esta tela está aberta.
      const planilha = new File([await arquivo.arrayBuffer()], arquivo.name, { type: arquivo.type })
      setEstado({ tipo: 'conferir', planilha, dados: await conferirPlanilha(planilha) })
    } catch (erro) {
      // DOMException: o navegador não conseguiu abrir o arquivo no computador
      const mensagem =
        erro instanceof DOMException
          ? 'Não foi possível abrir o arquivo. Feche a planilha no Excel e tente de novo.'
          : mensagemDeErro(erro)
      setEstado({ tipo: 'escolher', erro: mensagem })
    }
  }

  return (
    <div className="mx-auto max-w-5xl">
      <Link to="/pedidos" className="mb-3 inline-block text-[13px] text-suave hover:text-marinho">
        Voltar para pedidos
      </Link>
      <header className="mb-6">
        <h1 className="font-display text-[28px] font-medium text-marinho">Importar pedido</h1>
        <p className="mt-1 text-suave">
          {estado.tipo === 'conferir'
            ? 'Confira o que foi lido da planilha. Nada foi gravado ainda.'
            : 'Envie a planilha da ordem de pedido. Você confere tudo antes de gravar.'}
        </p>
      </header>

      {estado.tipo === 'escolher' && (
        <>
          {estado.erro && (
            <div role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-red-800">
              {estado.erro}
            </div>
          )}
          <EscolherArquivo aoEscolher={ler} />
        </>
      )}

      {estado.tipo === 'lendo' && (
        <p role="status" className="text-suave">
          Lendo {estado.nome}...
        </p>
      )}

      {estado.tipo === 'conferir' && (
        <Conferir
          planilha={estado.planilha}
          dados={estado.dados}
          aoTrocar={() => setEstado({ tipo: 'escolher' })}
        />
      )}
    </div>
  )
}

function EscolherArquivo({ aoEscolher }: { aoEscolher: (arquivo: File) => void }) {
  const [arrastando, setArrastando] = useState(false)

  function soltar(evento: DragEvent) {
    evento.preventDefault() // sem isso, o navegador abriria o arquivo no lugar do sistema
    setArrastando(false)
    const arquivo = evento.dataTransfer.files[0]
    if (arquivo) aoEscolher(arquivo)
  }

  return (
    <label
      onDragOver={(e) => {
        e.preventDefault()
        setArrastando(true)
      }}
      onDragLeave={() => setArrastando(false)}
      onDrop={soltar}
      className={`flex cursor-pointer flex-col items-center rounded-lg border border-dashed px-6 py-16 text-center focus-within:ring-3 focus-within:ring-marinho/20 ${
        arrastando ? 'border-marinho bg-creme/40' : 'border-apagado bg-white hover:border-marinho'
      }`}
    >
      <span className="rounded-md bg-marinho px-4 py-2 font-medium text-white">Escolher planilha</span>
      <span className="mt-3 text-suave">ou arraste o arquivo .xlsx para cá</span>
      <input
        type="file"
        accept=".xlsx"
        className="sr-only"
        onChange={(e) => {
          const arquivo = e.target.files?.[0]
          if (arquivo) aoEscolher(arquivo)
        }}
      />
    </label>
  )
}

type ConferirProps = { planilha: File; dados: Conferencia; aoTrocar: () => void }

function Conferir({ planilha, dados, aoTrocar }: ConferirProps) {
  const navigate = useNavigate()
  const [clienteId, setClienteId] = useState(dados.cliente_sugerido ? String(dados.cliente_sugerido.id) : '')
  const [importando, setImportando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  const temErros = dados.erros.length > 0
  const pecas = dados.itens.reduce((soma, i) => soma + (i.quantidade ?? 0), 0)
  const total = dados.itens.reduce((soma, i) => soma + (i.quantidade ?? 0) * (i.preco_unit_centavos ?? 0), 0)

  const parcelas = dados.parcelas.map((p) => ({
    ...p,
    cancelada: false,
    pagamentos:
      p.pago_em !== null && p.forma !== null
        ? [{ data: p.pago_em, forma: p.forma, valor_centavos: p.valor_centavos, estornado: false }]
        : [],
  }))

  async function importar() {
    setImportando(true)
    setErro(null)
    try {
      const pedido = await importarPedido(planilha, Number(clienteId))
      navigate(`/pedidos/${pedido.id}`, { state: { aviso: 'Pedido importado.' } })
    } catch (e) {
      setErro(mensagemDeErro(e))
      setImportando(false)
    }
  }

  return (
    <>
      <div className="flex items-center justify-between gap-4 rounded-lg border border-linha bg-white px-6 py-4">
        <span className="min-w-0 truncate font-medium">{planilha.name}</span>
        <button
          type="button"
          onClick={aoTrocar}
          disabled={importando}
          className="shrink-0 rounded-md border border-linha bg-white px-4 py-2 font-medium text-tinta hover:bg-fundo disabled:opacity-50"
        >
          Trocar planilha
        </button>
      </div>

      {temErros && (
        <div role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 px-6 py-4 text-red-800">
          <p className="font-medium">Estes erros impedem a importação:</p>
          <ListaMensagens mensagens={dados.erros} />
        </div>
      )}

      {dados.avisos.length > 0 && (
        <div className="mt-4 rounded-lg border border-dourado bg-creme/40 px-6 py-4">
          <p className="font-medium">Confira antes de importar:</p>
          <ListaMensagens mensagens={dados.avisos} />
        </div>
      )}

      <EscolherCliente dados={dados} valor={clienteId} aoMudar={setClienteId} />
      <DadosPedido pedido={dados.pedido} />
      <ItensPedido itens={dados.itens} />
      <ParcelasPedido parcelas={parcelas} />

      {/* sticky: a barra acompanha a tela, para não precisar rolar até o fim para importar */}
      <div className="sticky bottom-0 mt-6 rounded-t-lg border border-linha bg-white px-6 py-4 shadow-lg">
        {erro && (
          <p role="alert" className="mb-3 text-red-700">
            {erro}
          </p>
        )}
        <div className="flex items-center justify-between gap-6">
          <p className="tabular-nums">
            <span className="font-medium">{formatarReais(total)}</span>
            <span className="ml-4 text-suave">{formatarNumero(pecas)} peças</span>
          </p>
          <div className="flex items-center gap-4">
            {temErros ? (
              <span className="text-suave">Corrija os erros e envie a planilha de novo.</span>
            ) : (
              clienteId === '' && <span className="text-suave">Escolha o cliente para continuar.</span>
            )}
            <button
              type="button"
              onClick={importar}
              disabled={temErros || clienteId === '' || importando}
              className="shrink-0 rounded-md bg-marinho px-4 py-2 font-medium text-white hover:bg-marinho-claro disabled:cursor-not-allowed disabled:opacity-50"
            >
              {importando ? 'Importando...' : 'Importar pedido'}
            </button>
          </div>
        </div>
      </div>
    </>
  )
}

function ListaMensagens({ mensagens }: { mensagens: string[] }) {
  return (
    <ul className="mt-2 list-disc space-y-1 pl-5">
      {mensagens.map((mensagem) => (
        <li key={mensagem}>{mensagem}</li>
      ))}
    </ul>
  )
}

type EscolherClienteProps = { dados: Conferencia; valor: string; aoMudar: (id: string) => void }

function EscolherCliente({ dados, valor, aoMudar }: EscolherClienteProps) {
  const [clientes, setClientes] = useState<ClienteResumo[]>([])
  const [erro, setErro] = useState<string | undefined>()

  // Busca ao abrir e de novo quando a pessoa volta para esta aba: se ela cadastrou
  // o cliente em outra aba, ele já aparece na lista.
  useEffect(() => {
    let cancelado = false

    function buscar() {
      listarClientes()
        .then((lista) => {
          if (cancelado) return
          setClientes(lista)
          setErro(undefined)
        })
        .catch((e: unknown) => {
          if (!cancelado) setErro(mensagemDeErro(e))
        })
    }

    buscar()
    window.addEventListener('focus', buscar)
    return () => {
      cancelado = true
      window.removeEventListener('focus', buscar)
    }
  }, [])

  const { nome, cnpj, codigo } = dados.cliente
  const naPlanilha = [nome, cnpj && `CNPJ ${formatarCnpj(cnpj)}`, codigo && `código ${codigo}`].filter(Boolean)

  return (
    <Cartao titulo="Cliente">
      <div className="px-6 pt-4 pb-6">
        <Campo
          id="cliente"
          rotulo="Cliente no sistema"
          erro={erro}
          dica={naPlanilha.length > 0 ? `Na planilha: ${naPlanilha.join(', ')}` : 'A planilha não diz quem é o cliente.'}
          className="max-w-xl"
        >
          <select
            id="cliente"
            value={valor}
            onChange={(e) => aoMudar(e.target.value)}
            className={classeCampo(erro)}
          >
            <option value="">Escolha o cliente</option>
            {clientes.map((cliente) => (
              <option key={cliente.id} value={cliente.id}>
                {descreverCliente(cliente)}
              </option>
            ))}
          </select>
        </Campo>
        <p className="mt-3 text-suave">
          Não está na lista?{' '}
          <Link
            to="/clientes/novo"
            target="_blank"
            className="font-medium text-marinho underline underline-offset-4"
          >
            Cadastre em outra aba
          </Link>{' '}
          e volte para cá.
        </p>
      </div>
    </Cartao>
  )
}

// Código e cidade ajudam a diferenciar filiais com o mesmo nome
function descreverCliente(cliente: ClienteResumo): string {
  const local = [cliente.cidade, cliente.uf].filter(Boolean).join('/')
  return `${cliente.razao_social} (código ${cliente.id}${local ? `, ${local}` : ''})`
}

export default ImportarPedidoPage
