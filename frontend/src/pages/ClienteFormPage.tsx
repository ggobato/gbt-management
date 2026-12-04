import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type InputHTMLAttributes,
  type ReactNode,
} from 'react'
import { Link, useBlocker, useNavigate, useParams } from 'react-router'
import {
  atualizarCliente,
  buscarCliente,
  CAMPOS_EDITAVEIS,
  criarCliente,
  desativarCliente,
  reativarCliente,
  type CampoEditavel,
  type Cliente,
  type ClienteDados,
} from '../api/clientes'
import { ApiError } from '../api/http'
import { buscarEnderecoPorCep } from '../api/viacep'
import {
  digitosCep,
  formatarCep,
  formatarCnpj,
  formatarTelefone,
  primeiraMaiuscula,
  UFS,
} from '../lib/formatos'

// Uma página só para os dois casos:
//   /clientes/novo  -> formulário vazio, salva com POST
//   /clientes/:id   -> carrega o cliente, salva com PATCH só o que mudou

type Valores = Record<CampoEditavel, string>

// Campos que são formatados enquanto o usuário digita.
// Ficam de fora: e-mail (é sempre minúsculo), número e UF.
const MASCARAS: Partial<Record<CampoEditavel, (valor: string) => string>> = {
  cnpj: formatarCnpj,
  cep: formatarCep,
  telefone: formatarTelefone,
  razao_social: primeiraMaiuscula,
  nome_fantasia: primeiraMaiuscula,
  nome_contato: primeiraMaiuscula,
  logradouro: primeiraMaiuscula,
  complemento: primeiraMaiuscula,
  bairro: primeiraMaiuscula,
  cidade: primeiraMaiuscula,
  observacoes: primeiraMaiuscula,
}

function valoresIniciais(cliente?: Cliente): Valores {
  const valores = {} as Valores
  for (const campo of CAMPOS_EDITAVEIS) {
    valores[campo] = cliente?.[campo] ?? ''
  }
  valores.cnpj = formatarCnpj(valores.cnpj)
  valores.cep = formatarCep(valores.cep)
  // Telefones antigos podem ter outro formato (ex.: com +55). Só formata se tiver 10 ou 11 dígitos,
  // para não cortar nada ao abrir o cliente.
  const digitosTelefone = valores.telefone.replace(/\D/g, '').length
  if (digitosTelefone === 10 || digitosTelefone === 11) valores.telefone = formatarTelefone(valores.telefone)
  return valores
}

function ClienteFormPage() {
  const { id } = useParams()

  if (id === undefined) {
    return <ClienteForm inicial={valoresIniciais()} />
  }
  // key={id}: se o id da URL mudar, o React recria a página do zero
  return <EditarCliente key={id} idTexto={id} />
}

type EstadoCarga =
  | { tipo: 'carregando' }
  | { tipo: 'erro'; mensagem: string }
  | { tipo: 'ok'; cliente: Cliente }

function EditarCliente({ idTexto }: { idTexto: string }) {
  const idValido = /^\d+$/.test(idTexto)
  const [estado, setEstado] = useState<EstadoCarga>(
    idValido ? { tipo: 'carregando' } : { tipo: 'erro', mensagem: 'Cliente não encontrado.' },
  )

  useEffect(() => {
    if (!idValido) return
    let cancelado = false

    buscarCliente(Number(idTexto))
      .then((cliente) => {
        if (!cancelado) setEstado({ tipo: 'ok', cliente })
      })
      .catch((erro: unknown) => {
        if (cancelado) return
        const mensagem = erro instanceof Error ? erro.message : String(erro)
        setEstado({ tipo: 'erro', mensagem })
      })

    return () => {
      cancelado = true
    }
  }, [idTexto, idValido])

  if (estado.tipo === 'carregando') {
    return <p className="text-suave">Carregando cliente...</p>
  }

  if (estado.tipo === 'erro') {
    return (
      <div className="mx-auto max-w-3xl">
        <LinkVoltar />
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-800">
          <p className="font-medium">Não foi possível abrir este cliente.</p>
          <p className="mt-1">{estado.mensagem}</p>
        </div>
      </div>
    )
  }

  return (
    <ClienteForm
      clienteId={estado.cliente.id}
      inativo={estado.cliente.ativo === 0}
      inicial={valoresIniciais(estado.cliente)}
    />
  )
}

type ClienteFormProps = {
  clienteId?: number // sem id = cadastro novo
  inativo?: boolean
  inicial: Valores
}

function ClienteForm({ clienteId, inativo = false, inicial }: ClienteFormProps) {
  const navigate = useNavigate()
  const novo = clienteId === undefined

  const [valores, setValores] = useState<Valores>(inicial)
  const [erros, setErros] = useState<Partial<Record<CampoEditavel, string>>>({})
  const [mensagem, setMensagem] = useState<{ tipo: 'erro' | 'info'; texto: string } | null>(null)
  const [salvando, setSalvando] = useState(false)
  const [buscandoCep, setBuscandoCep] = useState(false)
  // Último CEP enviado ao ViaCEP. Serve para ignorar respostas atrasadas de um CEP que já foi trocado.
  const ultimoCepConsultado = useRef('')

  // Tem alguma diferença entre o que está na tela e o que veio do banco (ou do formulário vazio)?
  const alterado = CAMPOS_EDITAVEIS.some((campo) => valores[campo] !== inicial[campo])

  // Segura a navegação dentro do sistema (links, menu, voltar do navegador) se houver alterações.
  // Durante o salvamento não bloqueia, senão o próprio redirecionamento para a lista seria barrado.
  const bloqueio = useBlocker(
    ({ currentLocation, nextLocation }) =>
      alterado && !salvando && currentLocation.pathname !== nextLocation.pathname,
  )

  // Fechar a aba ou recarregar a página: aí quem pergunta é o próprio navegador, com a mensagem dele.
  useEffect(() => {
    if (!alterado) return
    function avisar(evento: BeforeUnloadEvent) {
      evento.preventDefault()
    }
    window.addEventListener('beforeunload', avisar)
    return () => window.removeEventListener('beforeunload', avisar)
  }, [alterado])

  function alterar(campo: CampoEditavel, valor: string) {
    const mascara = MASCARAS[campo]
    const novoValor = mascara ? mascara(valor) : valor

    setValores((atual) => ({ ...atual, [campo]: novoValor }))
    setErros((atual) => (atual[campo] ? { ...atual, [campo]: undefined } : atual))

    // CEP completo e diferente do anterior: busca o endereço
    if (campo === 'cep') {
      const cep = digitosCep(novoValor)
      if (cep.length === 8 && cep !== digitosCep(valores.cep)) preencherPeloCep(cep)
    }
  }

  async function preencherPeloCep(cep: string) {
    ultimoCepConsultado.current = cep
    setBuscandoCep(true)
    try {
      const endereco = await buscarEnderecoPorCep(cep)
      if (ultimoCepConsultado.current !== cep) return // o CEP mudou enquanto esperava

      if (endereco === null) {
        setErros((atual) => ({ ...atual, cep: 'CEP não encontrado. Preencha o endereço à mão.' }))
        return
      }

      // Sobrescreve com o que o ViaCEP trouxe. Campo que veio vazio (comum em cidade pequena) fica como está.
      setValores((atual) => ({
        ...atual,
        logradouro: endereco.logradouro || atual.logradouro,
        bairro: endereco.bairro || atual.bairro,
        cidade: endereco.cidade || atual.cidade,
        uf: endereco.uf || atual.uf,
      }))
      setErros((atual) => ({ ...atual, logradouro: undefined, bairro: undefined, cidade: undefined, uf: undefined }))

      // Se a pessoa ainda está no campo CEP, pula para o número, que é o próximo a preencher
      if (document.activeElement?.id === 'cep') document.getElementById('numero')?.focus()
    } catch {
      // Sem internet ou ViaCEP fora do ar: não atrapalha, o endereço é preenchido à mão
    } finally {
      if (ultimoCepConsultado.current === cep) setBuscandoCep(false)
    }
  }

  async function salvar(evento: FormEvent) {
    evento.preventDefault() // impede o navegador de recarregar a página
    setMensagem(null)

    if (valores.razao_social.trim() === '') {
      setErros({ razao_social: 'Informe a razão social.' })
      return
    }

    // Novo: envia tudo. Edição: envia só os campos que mudaram (o PATCH aceita parcial).
    const dados: ClienteDados = {}
    for (const campo of CAMPOS_EDITAVEIS) {
      if (novo || valores[campo] !== inicial[campo]) dados[campo] = valores[campo]
    }

    if (!novo && !alterado) {
      setMensagem({ tipo: 'info', texto: 'Nada foi alterado.' })
      return
    }

    setSalvando(true)
    try {
      if (clienteId === undefined) await criarCliente(dados)
      else await atualizarCliente(clienteId, dados)

      navigate('/clientes', { state: { aviso: novo ? 'Cliente cadastrado.' : 'Alterações salvas.' } })
    } catch (erro) {
      setSalvando(false)

      if (erro instanceof ApiError) {
        const errosCampos = { ...erro.campos }
        if (erro.status === 409 && erro.message.includes('CNPJ')) errosCampos.cnpj = erro.message
        setErros(errosCampos)
        const temErroDeCampo = Object.keys(errosCampos).length > 0
        setMensagem({ tipo: 'erro', texto: temErroDeCampo ? 'Corrija os campos destacados.' : erro.message })
      } else {
        setMensagem({ tipo: 'erro', texto: 'Não foi possível falar com a API. Confira se o backend está rodando.' })
      }
    }
  }

  // Atalho para não repetir as mesmas props em todo campo de texto
  function texto(campo: CampoEditavel, extras: InputHTMLAttributes<HTMLInputElement> = {}) {
    return (
      <input
        id={campo}
        value={valores[campo]}
        onChange={(e) => alterar(campo, e.target.value)}
        aria-invalid={erros[campo] ? true : undefined}
        className={classeCampo(erros[campo])}
        {...extras}
      />
    )
  }

  return (
    <div className="mx-auto max-w-3xl">
      <LinkVoltar />

      <header className="mb-6">
        <div className="flex items-center gap-3">
          <h1 className="font-display text-[28px] font-medium text-marinho">
            {novo ? 'Novo cliente' : inicial.razao_social}
          </h1>
          {inativo && (
            <span className="rounded-full bg-linha-suave px-2 py-px text-[11.5px] font-medium text-suave">
              Inativo
            </span>
          )}
        </div>
        <p className="mt-1 text-suave">
          {novo ? 'Só a razão social é obrigatória. O resto pode ser completado depois.' : 'Editar dados do cliente'}
        </p>
      </header>

      {mensagem && (
        <div
          role={mensagem.tipo === 'erro' ? 'alert' : 'status'}
          className={`mb-4 rounded-lg border p-3 ${
            mensagem.tipo === 'erro'
              ? 'border-red-200 bg-red-50 text-red-800'
              : 'border-linha bg-white text-suave'
          }`}
        >
          {mensagem.texto}
        </div>
      )}

      <form onSubmit={salvar} noValidate className="rounded-lg border border-linha bg-white">
        <Secao titulo="Empresa">
          <Campo id="razao_social" rotulo="Razão social" obrigatorio erro={erros.razao_social} className="col-span-6">
            {texto('razao_social', { autoFocus: novo })}
          </Campo>
          <Campo id="nome_fantasia" rotulo="Nome fantasia" erro={erros.nome_fantasia} className="col-span-4">
            {texto('nome_fantasia')}
          </Campo>
          <Campo id="cnpj" rotulo="CNPJ" erro={erros.cnpj} className="col-span-2">
            {texto('cnpj', { placeholder: '00.000.000/0000-00' })}
          </Campo>
        </Secao>

        <Secao titulo="Contato">
          <Campo id="nome_contato" rotulo="Nome do contato" erro={erros.nome_contato} className="col-span-2">
            {texto('nome_contato')}
          </Campo>
          <Campo id="telefone" rotulo="Telefone" erro={erros.telefone} className="col-span-2">
            {texto('telefone', { type: 'tel', placeholder: '(00) 00000-0000' })}
          </Campo>
          <Campo id="email" rotulo="E-mail" erro={erros.email} className="col-span-2">
            {texto('email', { type: 'email', placeholder: 'compras@empresa.com.br' })}
          </Campo>
        </Secao>

        <Secao titulo="Endereço">
          <Campo
            id="cep"
            rotulo="CEP"
            erro={erros.cep}
            dica={buscandoCep ? 'Buscando endereço...' : undefined}
            className="col-span-2"
          >
            {texto('cep', { inputMode: 'numeric', placeholder: '00000-000' })}
          </Campo>
          <Campo id="logradouro" rotulo="Logradouro" erro={erros.logradouro} className="col-span-4">
            {texto('logradouro', { placeholder: 'Rua, avenida...' })}
          </Campo>
          <Campo id="numero" rotulo="Número" erro={erros.numero} className="col-span-1">
            {texto('numero')}
          </Campo>
          <Campo id="complemento" rotulo="Complemento" erro={erros.complemento} className="col-span-2">
            {texto('complemento')}
          </Campo>
          <Campo id="bairro" rotulo="Bairro" erro={erros.bairro} className="col-span-3">
            {texto('bairro')}
          </Campo>
          <Campo id="cidade" rotulo="Cidade" erro={erros.cidade} className="col-span-4">
            {texto('cidade')}
          </Campo>
          <Campo id="uf" rotulo="UF" erro={erros.uf} className="col-span-2">
            <select
              id="uf"
              value={valores.uf}
              onChange={(e) => alterar('uf', e.target.value)}
              className={classeCampo(erros.uf)}
            >
              <option value="">—</option>
              {UFS.map((uf) => (
                <option key={uf} value={uf}>
                  {uf}
                </option>
              ))}
            </select>
          </Campo>
        </Secao>

        <Secao titulo="Observações">
          <Campo id="observacoes" rotulo="Anotações internas" erro={erros.observacoes} className="col-span-6">
            <textarea
              id="observacoes"
              rows={3}
              value={valores.observacoes}
              onChange={(e) => alterar('observacoes', e.target.value)}
              className={classeCampo(erros.observacoes)}
            />
          </Campo>
        </Secao>

        <div className="flex justify-end gap-3 rounded-b-lg border-t border-linha bg-fundo/50 px-6 py-4">
          <Link
            to="/clientes"
            className="rounded-md border border-linha bg-white px-4 py-2 font-medium text-tinta hover:bg-fundo"
          >
            Cancelar
          </Link>
          <button
            type="submit"
            disabled={salvando}
            className="rounded-md bg-marinho px-4 py-2 font-medium text-white hover:bg-marinho-claro disabled:opacity-60"
          >
            {salvando ? 'Salvando...' : novo ? 'Cadastrar cliente' : 'Salvar alterações'}
          </button>
        </div>
      </form>

      {clienteId !== undefined && (
        <StatusCliente
          clienteId={clienteId}
          inativo={inativo}
          razaoSocial={inicial.razao_social}
          temAlteracoes={alterado}
        />
      )}

      {bloqueio.state === 'blocked' && (
        <Confirmacao
          titulo="Sair sem salvar?"
          texto="As alterações feitas neste cliente serão perdidas."
          textoCancelar="Continuar editando"
          textoConfirmar="Sair sem salvar"
          onCancelar={() => bloqueio.reset()}
          onConfirmar={() => bloqueio.proceed()}
        />
      )}
    </div>
  )
}

// ---------- Peças pequenas reaproveitadas no formulário ----------

function LinkVoltar() {
  return (
    <Link to="/clientes" className="mb-3 inline-block text-[13px] text-suave hover:text-marinho">
      Voltar para clientes
    </Link>
  )
}

function Secao({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section className="grid grid-cols-6 gap-x-4 gap-y-5 border-b border-linha-suave px-6 py-6 last-of-type:border-b-0">
      <h2 className="col-span-6 -mb-1 font-display text-[17px] font-medium text-marinho">{titulo}</h2>
      {children}
    </section>
  )
}

type CampoProps = {
  id: string
  rotulo: string
  erro?: string
  dica?: string // texto cinza embaixo do campo; some quando há erro
  obrigatorio?: boolean
  className?: string
  children: ReactNode
}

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

// ---------- Desativar / reativar ----------
// Fica fora do <form>: não depende do botão "Salvar" e chama outra rota da API.

type StatusClienteProps = {
  clienteId: number
  inativo: boolean
  razaoSocial: string
  temAlteracoes: boolean
}

function StatusCliente({ clienteId, inativo, razaoSocial, temAlteracoes }: StatusClienteProps) {
  const navigate = useNavigate()
  const [confirmando, setConfirmando] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  async function executar() {
    setEnviando(true)
    setErro(null)
    try {
      if (inativo) await reativarCliente(clienteId)
      else await desativarCliente(clienteId)

      navigate('/clientes', { state: { aviso: inativo ? 'Cliente reativado.' : 'Cliente desativado.' } })
    } catch (e) {
      setEnviando(false)
      setConfirmando(false)
      setErro(
        e instanceof ApiError ? e.message : 'Não foi possível falar com a API. Confira se o backend está rodando.',
      )
    }
  }

  // Reativar não tem risco: executa direto. Desativar pede confirmação antes.
  function aoClicar() {
    if (inativo) executar()
    else setConfirmando(true)
  }

  return (
    <section className="mt-6 flex items-center justify-between gap-6 rounded-lg border border-linha bg-white px-6 py-5">
      <div>
        <h2 className="font-display text-[17px] font-medium text-marinho">
          {inativo ? 'Reativar cliente' : 'Desativar cliente'}
        </h2>
        <p className="mt-1 text-suave">
          {inativo
            ? 'Este cliente está inativo. Ao reativar, ele volta a aparecer na lista.'
            : 'O cliente deixa de aparecer na lista. Nenhum dado é apagado e dá para reativar quando quiser.'}
        </p>
        {temAlteracoes && (
          <p className="mt-1 text-[12.5px] text-apagado">
            Salve ou descarte as alterações antes de {inativo ? 'reativar' : 'desativar'}.
          </p>
        )}
        {erro && <p className="mt-1 text-[12.5px] text-red-700">{erro}</p>}
      </div>

      <button
        type="button"
        onClick={aoClicar}
        disabled={temAlteracoes || enviando}
        className={`shrink-0 rounded-md border bg-white px-4 py-2 font-medium disabled:cursor-not-allowed disabled:opacity-50 ${
          inativo
            ? 'border-linha text-marinho hover:bg-fundo'
            : 'border-red-200 text-red-700 hover:bg-red-50'
        }`}
      >
        {inativo ? (enviando ? 'Reativando...' : 'Reativar cliente') : 'Desativar cliente'}
      </button>

      {confirmando && (
        <Confirmacao
          titulo="Desativar este cliente?"
          texto={`${razaoSocial} deixa de aparecer na lista. Nenhum dado é apagado.`}
          textoCancelar="Cancelar"
          textoConfirmar={enviando ? 'Desativando...' : 'Desativar cliente'}
          ocupado={enviando}
          onCancelar={() => setConfirmando(false)}
          onConfirmar={executar}
        />
      )}
    </section>
  )
}

// ---------- Janela de confirmação ----------
// Usada no "Sair sem salvar?" e no "Desativar este cliente?". O botão da direita é a ação perigosa.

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

function classeCampo(erro?: string): string {
  const base =
    'w-full rounded-md border bg-white px-3 py-2 outline-none placeholder:text-apagado focus:ring-3'
  return erro
    ? `${base} border-red-400 focus:ring-red-100`
    : `${base} border-linha focus:border-marinho/40 focus:ring-marinho/10`
}

export default ClienteFormPage
