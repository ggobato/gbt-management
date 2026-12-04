import { NavLink, Outlet } from 'react-router'

// Moldura fixa de todas as telas: menu lateral à esquerda, conteúdo da página à direita.
// <Outlet /> é o "buraco" onde o React Router encaixa a página da rota atual.
// As cores (marinho, dourado...) vêm do @theme em index.css.

const MENU = [
  { rota: '/clientes', nome: 'Clientes', pronto: true },
  { rota: '/pedidos', nome: 'Pedidos', pronto: false },
  { rota: '/financeiro', nome: 'Financeiro', pronto: false },
]

function Layout() {
  return (
    <div className="flex min-h-screen">
      <aside className="flex w-58 shrink-0 flex-col bg-marinho text-marinho-texto">
        <div className="px-5 pt-6 pb-7">
          <img
            src="/logo-horizontal-claro.svg"
            alt="Gobato confecções e uniformes corporativos"
            className="w-43"
          />
        </div>

        <nav className="flex flex-col gap-0.5 pr-3">
          {MENU.map((item) =>
            item.pronto ? (
              <NavLink
                key={item.rota}
                to={item.rota}
                className={({ isActive }) =>
                  `ml-3 rounded-md px-3 py-2 font-medium outline-none focus-visible:ring-2 focus-visible:ring-dourado ${
                    isActive
                      ? 'rounded-l-none bg-marinho-claro text-white shadow-[inset_2px_0_0_var(--color-dourado)]'
                      : 'hover:bg-marinho-claro hover:text-white'
                  }`
                }
              >
                {item.nome}
              </NavLink>
            ) : (
              <span
                key={item.rota}
                className="ml-3 flex items-center justify-between px-3 py-2 text-marinho-apagado"
              >
                {item.nome}
                <span className="text-xs">em breve</span>
              </span>
            ),
          )}
        </nav>
      </aside>

      <main className="min-w-0 flex-1 px-11 py-9">
        <Outlet />
      </main>
    </div>
  )
}

export default Layout
