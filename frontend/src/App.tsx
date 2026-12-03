import { Link, Navigate, Route, Routes } from 'react-router'
import Layout from './components/Layout'
import ClientesPage from './pages/ClientesPage'

// Mapa de rotas: qual endereço mostra qual página.
// Parecido com os @router.get(...) do FastAPI, só que para telas.
function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Navigate to="/clientes" replace />} />
        <Route path="clientes" element={<ClientesPage />} />
        <Route path="*" element={<PaginaNaoEncontrada />} />
      </Route>
    </Routes>
  )
}

function PaginaNaoEncontrada() {
  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="text-2xl font-semibold text-slate-900">Página não encontrada</h1>
      <Link to="/clientes" className="mt-4 inline-block text-sm text-slate-600 underline">
        Voltar para Clientes
      </Link>
    </div>
  )
}

export default App
