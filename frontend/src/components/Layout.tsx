import { NavLink, Outlet } from 'react-router'

// Moldura fixa de todas as telas: menu lateral à esquerda, conteúdo da página à direita.
// <Outlet /> é o "buraco" onde o React Router encaixa a página da rota atual.

const MENU = [
  { rota: '/clientes', nome: 'Clientes', pronto: true },
  { rota: '/pedidos', nome: 'Pedidos', pronto: false },
  { rota: '/financeiro', nome: 'Financeiro', pronto: false },
]

function Layout() {
  return (
    <div className="flex min-h-screen bg-slate-50">
      <aside className="flex w-56 shrink-0 flex-col bg-slate-900 text-slate-300">
        <div className="flex items-center gap-2 px-5 py-5">
          <img src="/favicon.svg" alt="" className="h-7 w-7" />
          <span className="font-semibold text-white">GBT Management</span>
        </div>

        <nav className="flex flex-col gap-1 px-3">
          {MENU.map((item) =>
            item.pronto ? (
              <NavLink
                key={item.rota}
                to={item.rota}
                className={({ isActive }) =>
                  `rounded-md px-3 py-2 text-sm font-medium ${
                    isActive ? 'bg-slate-700 text-white' : 'hover:bg-slate-800 hover:text-white'
                  }`
                }
              >
                {item.nome}
              </NavLink>
            ) : (
              <span
                key={item.rota}
                className="flex items-center justify-between rounded-md px-3 py-2 text-sm text-slate-500"
              >
                {item.nome}
                <span className="text-xs">em breve</span>
              </span>
            ),
          )}
        </nav>
      </aside>

      <main className="min-w-0 flex-1 px-8 py-8">
        <Outlet />
      </main>
    </div>
  )
}

export default Layout
