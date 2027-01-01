import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { mensagemDeErro } from '../api/http'
import { baixarPlanilha, buscarPedido, cancelarPedido, type Pedido } from '../api/pedidos'
import Aviso from '../components/Aviso'
import Confirmacao from '../components/Confirmacao'
import { Dado, DadosPedido, ItensPedido, ParcelasPedido } from '../components/DetalhesPedido'
import { useAviso } from '../lib/aviso'
import { formatarDataHora, formatarMetros, formatarNumero, formatarReais } from '../lib/formatos'

type Estado =
  | { tipo: 'carregando' }
  | { tipo: 'erro'; mensagem: string }
  | { tipo: 'ok'; pedido: Pedido }

function PedidoPage() {
  const { id = '' } = useParams()
  // key={id}: se o id da URL mudar, o React recria a página do zero
  return <AbrirPedido key={id} idTexto={id} />
}

function AbrirPedido({ idTexto }: { idTexto: string }) {
  const idValido = /^\d+$/.test(idTexto)
  const [estado, setEstado] = useState<Estado>(
    idValido ? { tipo: 'carregando' } : { tipo: 'erro', mensagem: 'Pedido não encontrado.' },
  )
  const [aviso, setAviso] = useAviso()

  useEffect(() => {
    if (!idValido) return
    let cancelado = false

    buscarPedido(Number(idTexto))
      .then((pedido) => {
        if (!cancelado) setEstado({ tipo: 'ok', pedido })
      })
      .catch((erro: unknown) => {
        if (!cancelado) setEstado({ tipo: 'erro', mensagem: mensagemDeErro(erro) })
      })

    return () => {
      cancelado = true
    }
  }, [idTexto, idValido])

  return (
    <div className="mx-auto max-w-5xl">
      <Link to="/pedidos" className="mb-3 inline-block text-[13px] text-suave hover:text-marinho">
        Voltar para pedidos
      </Link>

      {estado.tipo === 'carregando' && <p className="text-suave">Carregando pedido...</p>}

      {estado.tipo === 'erro' && (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-800">
          <p className="font-medium">Não foi possível abrir este pedido.</p>
          <p className="mt-1">{estado.mensagem}</p>
        </div>
      )}

      {estado.tipo === 'ok' && (
        <DetalhesDoPedido
          pedido={estado.pedido}
          aoCancelar={(pedido) => {
            setEstado({ tipo: 'ok', pedido })
            setAviso('Pedido cancelado.')
          }}
        />
      )}

      <Aviso texto={aviso} />
    </div>
  )
}

type DetalhesProps = { pedido: Pedido; aoCancelar: (pedido: Pedido) => void }

function DetalhesDoPedido({ pedido, aoCancelar }: DetalhesProps) {
  const cancelado = pedido.cancelado_em !== null

  const parcelas = pedido.parcelas.map((parcela) => ({
    ...parcela,
    cancelada: parcela.cancelado_em !== null,
    pagamentos: parcela.recebimentos.map((r) => ({
      data: r.data,
      forma: r.forma,
      valor_centavos: r.valor_centavos,
      estornado: r.estornado_em !== null,
    })),
  }))

  return (
    <>
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="font-display text-[28px] font-medium text-marinho">O.P. {pedido.numero_op}</h1>
            {cancelado && (
              <span className="rounded-full bg-linha-suave px-2 py-px text-[11.5px] font-medium text-suave">
                Cancelado
              </span>
            )}
          </div>
          <Link
            to={`/clientes/${pedido.cliente_id}`}
            className="mt-1 inline-block text-suave underline-offset-4 hover:text-marinho hover:underline"
          >
            {pedido.cliente_nome}
          </Link>
        </div>
        <BotaoPlanilha pedido={pedido} />
      </header>

      <dl className="mt-6 flex flex-wrap gap-x-12 gap-y-4 rounded-lg border border-linha bg-white px-6 py-5 text-[17px] tabular-nums">
        <Dado rotulo="Total">{formatarReais(pedido.total_centavos)}</Dado>
        {!cancelado && (
          <>
            <Dado rotulo="Recebido">{formatarReais(pedido.recebido_centavos)}</Dado>
            <Dado rotulo="A receber">{formatarReais(pedido.total_centavos - pedido.recebido_centavos)}</Dado>
          </>
        )}
        <Dado rotulo="Peças">{formatarNumero(pedido.total_pecas)}</Dado>
        {pedido.tecido_previsto_milesimos > 0 && (
          <Dado rotulo="Tecido previsto">{formatarMetros(pedido.tecido_previsto_milesimos)}</Dado>
        )}
      </dl>

      <DadosPedido pedido={pedido} />
      <ItensPedido itens={pedido.itens} />
      <ParcelasPedido parcelas={parcelas} />

      {!cancelado && <CancelarPedido pedido={pedido} aoCancelar={aoCancelar} />}

      <p className="mt-6 text-[12.5px] text-suave">
        Importado por {pedido.importado_por} em {formatarDataHora(pedido.criado_em)}.
        {pedido.cancelado_em !== null && ` Cancelado em ${formatarDataHora(pedido.cancelado_em)}.`}
      </p>
    </>
  )
}

function BotaoPlanilha({ pedido }: { pedido: Pedido }) {
  const [baixando, setBaixando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  // Baixa pela API (e não por um link direto) para o login reaparecer se a sessão tiver vencido.
  async function baixar() {
    setBaixando(true)
    setErro(null)
    try {
      const endereco = URL.createObjectURL(await baixarPlanilha(pedido.id))
      const link = document.createElement('a')
      link.href = endereco
      link.download = `OP ${pedido.numero_op}.xlsx`
      link.click()
      // Espera um pouco antes de liberar a memória, para o navegador ter tempo de salvar.
      setTimeout(() => URL.revokeObjectURL(endereco), 10_000)
    } catch (e) {
      setErro(mensagemDeErro(e))
    } finally {
      setBaixando(false)
    }
  }

  return (
    <div className="text-right">
      <button
        type="button"
        onClick={baixar}
        disabled={baixando}
        className="rounded-md border border-linha bg-white px-4 py-2 font-medium text-marinho hover:bg-fundo disabled:opacity-60"
      >
        {baixando ? 'Baixando...' : 'Baixar planilha'}
      </button>
      {erro && <p className="mt-1 text-[12.5px] text-red-700">{erro}</p>}
    </div>
  )
}

function CancelarPedido({ pedido, aoCancelar }: DetalhesProps) {
  const [confirmando, setConfirmando] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  async function executar() {
    setEnviando(true)
    setErro(null)
    try {
      aoCancelar(await cancelarPedido(pedido.id))
    } catch (e) {
      setErro(mensagemDeErro(e))
      setEnviando(false)
      setConfirmando(false)
    }
  }

  return (
    <section className="mt-6 flex items-center justify-between gap-6 rounded-lg border border-linha bg-white px-6 py-5">
      <div>
        <h2 className="font-display text-[17px] font-medium text-marinho">Cancelar pedido</h2>
        <p className="mt-1 text-suave">
          Use quando o cliente desistir ou a planilha tiver sido importada errada. Depois, a mesma O.P. pode ser
          importada de novo.
        </p>
        {erro && <p className="mt-1 text-[12.5px] text-red-700">{erro}</p>}
      </div>
      <button
        type="button"
        onClick={() => setConfirmando(true)}
        className="shrink-0 rounded-md border border-red-200 bg-white px-4 py-2 font-medium text-red-700 hover:bg-red-50"
      >
        Cancelar pedido
      </button>

      {confirmando && (
        <Confirmacao
          titulo={`Cancelar a O.P. ${pedido.numero_op}?`}
          texto="As parcelas são canceladas e os pagamentos ficam marcados como estornados. Não dá para desfazer, mas dá para importar a planilha de novo."
          textoCancelar="Voltar"
          textoConfirmar={enviando ? 'Cancelando...' : 'Cancelar pedido'}
          ocupado={enviando}
          onCancelar={() => setConfirmando(false)}
          onConfirmar={executar}
        />
      )}
    </section>
  )
}

export default PedidoPage
