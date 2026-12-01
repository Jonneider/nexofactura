import { Suspense, useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  Boxes,
  ChevronRight,
  FilePlus2,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  ReceiptText,
  Users,
  X,
} from 'lucide-react'
import { api } from '@/lib/api'
import { cn } from '@/lib/cn'
import { Spinner } from '@/components/ui'
import { useAuth } from '@/store/auth'

const navigation = [
  { to: '/', label: 'Panel', icon: LayoutDashboard, end: true },
  { to: '/facturas', label: 'Facturas', icon: FileText },
  { to: '/clientes', label: 'Clientes', icon: Users },
  { to: '/productos', label: 'Productos', icon: Boxes },
]

function resolveTitle(pathname: string): string {
  if (pathname === '/') return 'Panel'
  if (pathname.startsWith('/facturas/nueva')) return 'Nueva factura'
  if (pathname.startsWith('/facturas/') && pathname.endsWith('/editar')) return 'Editar factura'
  if (pathname.startsWith('/facturas/')) return 'Detalle de factura'
  if (pathname.startsWith('/facturas')) return 'Facturas'
  if (pathname.startsWith('/clientes')) return 'Clientes'
  if (pathname.startsWith('/productos')) return 'Productos'
  return 'NexoFactura'
}

export default function Layout() {
  const { user, logout } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)

  useEffect(() => {
    setOpen(false)
  }, [location.pathname])

  return (
    <div className="flex min-h-screen bg-surface">
      {open ? (
        <button
          type="button"
          aria-label="Cerrar menú"
          className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden"
          onClick={() => setOpen(false)}
        />
      ) : null}

      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-navy text-white transition-transform lg:static lg:translate-x-0',
          open ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        <div className="flex h-16 items-center justify-between gap-2 border-b border-white/10 px-4">
          <div className="flex items-center gap-2.5">
            <div className="grid size-9 place-items-center rounded-xl bg-gradient-to-br from-teal-400 to-emerald-600 shadow-lg shadow-teal-900/40">
              <ReceiptText className="size-5 text-white" />
            </div>
            <div>
              <p className="text-sm font-bold tracking-tight">NexoFactura</p>
              <p className="text-[0.6rem] font-medium uppercase tracking-[0.14em] text-slate-400">
                Facturación
              </p>
            </div>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-icon text-slate-300 lg:hidden"
            onClick={() => setOpen(false)}
            aria-label="Cerrar menú"
          >
            <X className="size-4" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto p-3">
          <p className="px-2 pb-1 pt-2 text-[0.62rem] font-bold uppercase tracking-[0.16em] text-slate-500">
            Operación
          </p>
          {navigation.map((item) => {
            const Icon = item.icon
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) => cn('nav-link', isActive && 'active')}
              >
                <Icon className="size-4" />
                {item.label}
              </NavLink>
            )
          })}

          <div className="pt-4">
            <p className="px-2 pb-1 text-[0.62rem] font-bold uppercase tracking-[0.16em] text-slate-500">
              Acceso rápido
            </p>
            <NavLink to="/facturas/nueva" className="nav-link">
              <FilePlus2 className="size-4" />
              Nueva factura
            </NavLink>
          </div>
        </nav>

        <div className="border-t border-white/10 p-3">
          <div className="flex items-center gap-2.5 rounded-xl bg-white/5 px-3 py-2.5">
            <div className="grid size-8 shrink-0 place-items-center rounded-full bg-teal-500/20 text-xs font-bold text-teal-300">
              {(user?.name ?? 'U')
                .split(' ')
                .slice(0, 2)
                .map((part) => part[0])
                .join('')
                .toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-white">{user?.name}</p>
              <p className="truncate text-[0.65rem] text-slate-400">{user?.email}</p>
            </div>
            <button
              type="button"
              onClick={logout}
              className="text-slate-400 transition hover:text-white"
              aria-label="Cerrar sesión"
              title="Cerrar sesión"
            >
              <LogOut className="size-4" />
            </button>
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-line bg-white/85 px-4 backdrop-blur sm:px-6">
          <button
            type="button"
            className="btn btn-ghost btn-icon lg:hidden"
            onClick={() => setOpen(true)}
            aria-label="Abrir menú"
          >
            <Menu className="size-5" />
          </button>

          <div className="flex min-w-0 items-center gap-1.5 text-sm">
            <span className="hidden text-muted sm:inline">NexoFactura</span>
            <ChevronRight className="hidden size-3.5 text-slate-300 sm:inline" />
            <span className="truncate font-semibold text-ink">{resolveTitle(location.pathname)}</span>
          </div>

          <div className="ml-auto flex items-center gap-2">
            {api.isDemo ? (
              <span className="badge badge-warn" title="Datos de demostración en tu navegador">
                Modo demo
              </span>
            ) : (
              <span className="badge badge-ok">API conectada</span>
            )}
            <button
              type="button"
              className="btn btn-primary btn-sm sm:h-10 sm:px-4"
              onClick={() => navigate('/facturas/nueva')}
            >
              <FilePlus2 className="size-4" />
              <span className="hidden sm:inline">Nueva factura</span>
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
          <Suspense
            fallback={
              <div className="flex min-h-[40vh] items-center justify-center">
                <Spinner />
              </div>
            }
          >
            <Outlet />
          </Suspense>
        </main>

        <footer className="border-t border-line px-4 py-4 text-center text-xs text-muted sm:px-6">
          NexoFactura · Proyecto de portafolio de Jonneider Almeida ·{' '}
          {api.isDemo ? 'Demostración local' : 'API Fastify + SQLite'}
        </footer>
      </div>
    </div>
  )
}
