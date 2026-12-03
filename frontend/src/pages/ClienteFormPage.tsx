import { useEffect, useState, type FormEvent, type InputHTMLAttributes, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import {
  atualizarCliente,
  buscarCliente,
  CAMPOS_EDITAVEIS,
  criarCliente,
  type CampoEditavel,
  type Cliente,
  type ClienteDados,
} from '../api/clientes'
import { ApiError } from '../api/http'
import { formatarCep, formatarCnpj, UFS } from '../lib/formatos'

// Uma página só para os dois casos:
//   /clientes/novo  -> formulário vazio, salva com POST
//   /clientes/:id   -> carrega o cliente, salva com PATCH só o que mudou

type Valores = Record<CampoEditavel, string>

function valoresIniciais(cliente?: Cliente): Valores {
  const valores = {} as Valores
  for (const campo of CAMPOS_EDITAVEIS) {
    valores[campo] = cliente?.[campo] ?? ''
  }
  valores.cnpj = formatarCnpj(valores.cnpj)
  valores.cep = formatarCep(valores.cep)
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

  function alterar(campo: CampoEditavel, valor: string) {
    setValores({ ...valores, [campo]: valor })
    if (erros[campo]) setErros({ ...erros, [campo]: undefined })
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

    if (!novo && Object.keys(dados).length === 0) {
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
            {texto('cnpj', { placeholder: '00.000.000/0000-00', maxLength: 18 })}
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
          <Campo id="cep" rotulo="CEP" erro={erros.cep} className="col-span-2">
            {texto('cep', { inputMode: 'numeric', placeholder: '00000-000', maxLength: 9 })}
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
  obrigatorio?: boolean
  className?: string
  children: ReactNode
}

function Campo({ id, rotulo, erro, obrigatorio = false, className = '', children }: CampoProps) {
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-[13px] font-medium text-tinta">
        {rotulo}
        {obrigatorio && <span className="ml-1.5 font-normal text-suave">obrigatório</span>}
      </label>
      {children}
      {erro && <p className="mt-1 text-[12.5px] text-red-700">{erro}</p>}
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
