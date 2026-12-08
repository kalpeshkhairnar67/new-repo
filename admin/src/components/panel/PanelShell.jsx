import { Avatar } from './Avatar'
import { EditProfile } from './EditProfile'
import { Icon } from '../admin'
import { Logo } from '../layout/Logo'
import { MenuItems } from './MenuItems'
import { NotificationBell } from './NotificationBell'
import { NavLink, Outlet, useLocation, useNavigate, useNavigationType } from 'react-router-dom'
import { useAuth } from '../../auth'
import { useEffect, useRef, useState } from 'react'
import { useOutside } from './useOutside'
export const roleName = u => (u.role === 'super' ? 'Super Admin' : 'Admin')

export function PanelShell({ title, links }) {
  const { user, logout, toast, orders } = useAuth()
  const pendingOrders = (orders || []).filter(o => o.status === 'Pending').length
  const go = useNavigate()
  const loc = useLocation()
  const nt = useNavigationType()
  const [drawer, setDrawer] = useState(false)
  const [edit, setEdit] = useState(false)
  const [pop, setPop] = useState('')
  const sideRef = useRef(),
    topRef = useRef()
  const max = useRef(0)
  useOutside(sideRef, () => setPop(''), pop === 'side')
  useOutside(topRef, () => setPop(''), pop === 'top')
  // back / forward availability (react-router stores the history position in history.state.idx)
  const idx =
    window.history.state && typeof window.history.state.idx === 'number'
      ? window.history.state.idx
      : 0
  if (nt !== 'POP') max.current = idx
  else max.current = Math.max(max.current, idx)
  const canBack = idx > 0,
    canFwd = idx < max.current
  useEffect(() => {
    setDrawer(false)
    setPop('')
    window.scrollTo(0, 0)
  }, [loc.pathname])
  const out = () => {
    logout()
    go('/login')
  }
  const cur = [...links]
    .filter(l => l[0] !== '-' && (loc.pathname === l[0] || loc.pathname.startsWith(l[0] + '/')))
    .sort((a, b) => b[0].length - a[0].length)[0]
  const arrow =
    'flex h-10 w-10 items-center justify-center rounded-xl border border-gray-200 bg-white text-gray-600 shadow-sm transition hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:border-gray-200 disabled:hover:text-gray-600'
  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-50 via-purple-50/40 to-white lg:flex">
      {drawer && (
        <div
          className="fixed inset-0 z-30 bg-black/50 lg:hidden"
          onClick={() => setDrawer(false)}
        />
      )}
      <aside
        ref={sideRef}
        className={`fixed inset-y-0 left-0 z-40 flex w-72 flex-col bg-gradient-to-b from-[#3b0a45] via-[#5b1259] to-[#8a1c6b] text-white shadow-2xl transition-transform duration-300 lg:fixed lg:top-0 lg:h-screen lg:w-64 lg:translate-x-0 lg:shadow-none ${drawer ? 'translate-x-0' : '-translate-x-full'}`}
      >
        <div className="border-b border-white/10 px-5 py-4">
          <div className="[&_span.hidden]:whitespace-nowrap [&_span.hidden]:text-[8px] [&_span.hidden]:tracking-[0.1em]">
            <Logo dark />
          </div>
        </div>
<nav
  className="flex-1 space-y-1 overflow-y-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden px-3 py-4"
  aria-label="Admin navigation"
>          {links.map(([to, label, ic]) =>
            to === '-' ? (
              <div
                key={label}
                className="px-3 pb-1 pt-4 text-[11px] font-semibold uppercase tracking-widest text-white/40"
              >
                {label}
              </div>
            ) : (
              <NavLink
                key={to}
                to={to}
                end={to === '/admin' || to === '/super-admin'}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${isActive ? 'bg-gradient-to-r from-primary to-secondary text-white shadow-lg shadow-primary/30' : 'text-white/70 hover:bg-white/10 hover:text-white'}`
                }
              >
                {typeof ic === 'string' ? <Icon n={ic} /> : ic}
                {label}
                {to === '/admin/orders' && pendingOrders > 0 && (
                  <span className="ml-auto rounded-full bg-amber-400 px-2 py-0.5 text-[11px] font-bold text-[#2a1245]">
                    {pendingOrders}
                  </span>
                )}
              </NavLink>
            ),
          )}
        </nav>
        <div className="relative border-t border-white/10 p-3">
          {pop === 'side' && (
            <div className="absolute inset-x-3 bottom-full mb-2">
              <MenuItems onEdit={() => setEdit(true)} onLogout={out} close={() => setPop('')} />
            </div>
          )}
          <button
            type="button"
            aria-haspopup="menu"
            aria-expanded={pop === 'side'}
            onClick={() => setPop(pop === 'side' ? '' : 'side')}
            className="flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left transition hover:bg-white/10"
          >
            <Avatar user={user} />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold">{user.name}</span>
              <span className="block truncate text-xs text-white/60">{user.email}</span>
            </span>
            <Icon n="dots" sw={3} className="h-5 w-5 text-white/60" />
          </button>
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col lg:pl-64">
        <header className="sticky top-0 z-20 flex items-center gap-2 border-b border-pink-100 bg-white/80 px-4 py-3 backdrop-blur sm:px-6 lg:px-8">
          <button
            type="button"
            aria-label="Open menu"
            onClick={() => setDrawer(true)}
            className={`${arrow} lg:hidden`}
          >
            <Icon n="menu" />
          </button>
          <button
            type="button"
            aria-label="Go back"
            title="Back"
            disabled={!canBack}
            onClick={() => go(-1)}
            className={arrow}
          >
            <Icon n="back" />
          </button>
          <button
            type="button"
            aria-label="Go forward"
            title="Forward"
            disabled={!canFwd}
            onClick={() => go(1)}
            className={arrow}
          >
            <Icon n="fwd" />
          </button>
          <div className="ml-2 min-w-0 flex-1 truncate text-sm text-gray-500">
            <span className="font-semibold text-[#2a1245]">{cur ? cur[1] : ''}</span>
          </div>
          <div className="hidden xl:block">
            <div className="flex items-center gap-2 rounded-xl border bg-white px-3 py-2 text-xs font-medium text-gray-600">
              <Icon n="calendar" className="h-4 w-4 text-primary" />
              {new Date().toLocaleDateString('en-GB', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
              })}
            </div>
          </div>
          <NotificationBell />
          <div ref={topRef} className="relative">
            <button
              type="button"
              aria-haspopup="menu"
              aria-expanded={pop === 'top'}
              onClick={() => setPop(pop === 'top' ? '' : 'top')}
              className="flex items-center gap-2.5 rounded-xl border border-gray-200 bg-white py-1.5 pl-1.5 pr-3 shadow-sm transition hover:border-primary"
            >
              <Avatar user={user} className="h-8 w-8 text-xs" />
              <span className="hidden text-left leading-tight sm:block">
                <span className="block max-w-[140px] truncate text-sm font-semibold">
                  {user.name}
                </span>
                <span className="block text-[11px] text-gray-500">{roleName(user)}</span>
              </span>
            </button>
            {pop === 'top' && (
              <div className="absolute right-0 top-full mt-2 w-52">
                <MenuItems onEdit={() => setEdit(true)} onLogout={out} close={() => setPop('')} />
              </div>
            )}
          </div>
        </header>
        <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <Outlet />
        </main>
      </div>
      {edit && <EditProfile onClose={() => setEdit(false)} />}
      <div
        role="status"
        className={`fixed bottom-6 left-1/2 z-[70] -translate-x-1/2 whitespace-nowrap rounded-full bg-ink px-5 py-3 text-sm text-white shadow-lg transition ${toast ? 'opacity-100' : 'pointer-events-none translate-y-4 opacity-0'}`}
      >
        {toast}
      </div>
    </div>
  )
}