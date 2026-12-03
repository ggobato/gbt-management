import { Link, Navigate, Route, Routes } from 'react-router'
import Layout from './components/Layout'
import ClienteFormPage from './pages/ClienteFormPage'
import ClientesPage from './pages/ClientesPage'

// Mapa de rotas: qual endereço mostra qual página.
// Parecido com os @router.get(...) do FastAPI, só que para telas.
function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Navigate to="/clientes" replace />} />
        <Route path="clientes" element={<ClientesPage />} />
        <Route path="clientes/novo" element={<ClienteFormPage />} />
        <Route path="clientes/:id" element={<ClienteFormPage />} />
        <Route path="*" element={<PaginaNaoEncontrada />} />
      </Route>
    </Routes>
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
