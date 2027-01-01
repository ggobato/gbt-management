import {
  createBrowserRouter,
  createRoutesFromElements,
  Link,
  Navigate,
  Route,
  RouterProvider,
} from 'react-router'
import Layout from './components/Layout'
import Sessao from './components/Sessao'
import ClienteFormPage from './pages/ClienteFormPage'
import ClientesPage from './pages/ClientesPage'
import ImportarPedidoPage from './pages/ImportarPedidoPage'
import PedidoPage from './pages/PedidoPage'
import PedidosPage from './pages/PedidosPage'
import SairPage from './pages/SairPage'

// Mapa de rotas: qual endereço mostra qual página.
// Parecido com os @router.get(...) do FastAPI, só que para telas.
//
// createBrowserRouter cria um "data router": o mesmo roteador de antes, com recursos a mais.
// O que usamos dele: o useBlocker, que segura a navegação quando o formulário tem alterações não salvas.
const router = createBrowserRouter(
  createRoutesFromElements(
    <Route element={<Layout />}>
      <Route index element={<Navigate to="/clientes" replace />} />
      <Route path="clientes" element={<ClientesPage />} />
      <Route path="clientes/novo" element={<ClienteFormPage />} />
      <Route path="clientes/:id" element={<ClienteFormPage />} />
      <Route path="pedidos" element={<PedidosPage />} />
      <Route path="pedidos/importar" element={<ImportarPedidoPage />} />
      <Route path="pedidos/:id" element={<PedidoPage />} />
      <Route path="sair" element={<SairPage />} />
      <Route path="*" element={<PaginaNaoEncontrada />} />
    </Route>,
  ),
)

// Sessao fica por fora de tudo: sem login, nenhuma tela do sistema chega a ser montada.
function App() {
  return (
    <Sessao>
      <RouterProvider router={router} />
    </Sessao>
  )
}

function PaginaNaoEncontrada() {
  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="font-display text-[28px] font-medium text-marinho">Página não encontrada</h1>
      <p className="mt-1 text-suave">Esse endereço não existe no sistema.</p>
      <Link to="/clientes" className="mt-4 inline-block font-medium text-marinho underline underline-offset-4">
        Voltar para Clientes
      </Link>
    </div>
  )
}

export default App
