import {Link, NavLink, useLocation} from 'react-router-dom'
import {AwarenessPanel, CompetitionsPanel} from './InfoPanels'
import {Logo} from './Logo'
import {catImg, MegaPanel, ProductsPanel} from './MegaPanel'
import {ProfileMenu} from './ProfileMenu'
import {ServicesPanel} from './ServicesPanel'
import {useAuth} from '../../auth'
import {useState} from 'react'

const nav = [
  ['/', 'Home'],
  ['/products', 'Products'],
  ['/services', 'Services'],
  ['/competitions', 'Competitions'],
  ['/awareness', 'Awareness & Social Work'],
]

const panelOf = {
  '/products': 'products',
  '/services': 'services',
  '/competitions': 'competitions',
  '/awareness': 'awareness',
}

const subnav = [
  ['Makeup', '/products?cat=Makeup'],
  ['Skincare', '/products?cat=Skincare'],
  ['Hair Care', '/products?cat=Hair Care'],
  ['Fragrance', '/products?cat=Fragrance'],
  ['Beauty Tools', '/products?cat=Beauty Tools'],
  ['Beauty Kits', '/products?cat=Beauty Kits'],
  ['Salon Services', '/services'],
]

export function Navbar() {
  const {cart, wishlist} = useAuth()
  const count = cart.reduce((a, c) => a + c.q, 0)
  const [open, setOpen] = useState(false)
  const [mega, setMega] = useState('')
  const [panel, setPanel] = useState('') // products | services | competitions | awareness
  const {pathname} = useLocation()
  const promo = pathname === '/' || pathname.startsWith('/products')

  return (
    <header className="sticky top-0 z-30 border-b bg-white" onMouseLeave={() => setPanel('')}>
      <div className="mx-auto flex max-w-[1440px] items-center gap-3 px-4 py-2 sm:px-6 lg:px-10">
        <Logo />
        <nav className="ml-8 hidden flex-1 items-center gap-6 text-sm lg:flex">
          {nav.map(([t, l]) => (
            <NavLink
              key={t}
              to={t}
              end={t === '/'}
              onMouseEnter={() => {
                setPanel(panelOf[t] || '')
                setMega('')
              }}
              onClick={() => setPanel('')}
              className={({isActive}) =>
                `py-1 ${isActive ? 'border-b-2 border-primary font-semibold text-primary' : 'text-gray-600 hover:text-primary'}`
              }
            >
              {l}
            </NavLink>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-3 sm:gap-5">
          <Link
            to="/wishlist"
            aria-label="Wishlist"
            className="hidden items-center gap-1.5 text-sm text-gray-600 hover:text-primary sm:flex"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M12 21C5 15 3 11 3 8a4.5 4.5 0 019-1 4.5 4.5 0 019 1c0 3-2 7-9 13z" />
            </svg>
            <span className="hidden lg:inline">Wishlist</span>
            <span>({wishlist.length})</span>
          </Link>
          <Link to="/cart" className="flex items-center gap-1.5 text-sm text-gray-600 hover:text-primary">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M3 4h2l2 11h11l2-8H6" />
              <circle cx="9" cy="19" r="1.2" />
              <circle cx="17" cy="19" r="1.2" />
            </svg>
            <span className="hidden sm:inline">Cart</span>
            <span>({count})</span>
          </Link>
          <ProfileMenu />
          <button
            aria-label="Menu"
            onClick={() => setOpen(!open)}
            className="rounded-lg border p-2 text-primary lg:hidden"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d={open ? 'M6 6l12 12M18 6L6 18' : 'M4 7h16M4 12h16M4 17h16'} />
            </svg>
          </button>
        </div>
      </div>
      {panel === 'products' && <ProductsPanel onClose={() => setPanel('')} />}
      {panel === 'services' && <ServicesPanel onClose={() => setPanel('')} />}
      {panel === 'competitions' && <CompetitionsPanel onClose={() => setPanel('')} />}
      {panel === 'awareness' && <AwarenessPanel onClose={() => setPanel('')} />}
      {promo && (
        <div
          className="relative hidden border-t md:block"
          onMouseLeave={() => setMega('')}
          onKeyDown={e => e.key === 'Escape' && setMega('')}
        >
          <div className="mx-auto flex max-w-[1440px] items-center gap-6 overflow-x-auto px-4 py-2 text-[13px] text-gray-600 sm:px-6 lg:px-10 no-scrollbar">
            {subnav.map(([t, to]) => (
              <Link
                key={t}
                to={to}
                onMouseEnter={() => {
                  setPanel('')
                  setMega(t)
                }}
                onFocus={() => setMega(t)}
                onClick={() => setMega('')}
                aria-haspopup="true"
                aria-expanded={mega === t}
                className={`flex shrink-0 items-center gap-1.5 border-b-2 py-0.5 transition ${mega === t ? 'border-primary text-primary' : 'border-transparent hover:text-primary'}`}
              >
                {catImg[t] && (
                  <img src={catImg[t]} alt="" className="h-5 w-5 rounded-full object-cover" />
                )}
                {t}
              </Link>
            ))}
            <Link
              to="/products?offers=1"
              onMouseEnter={() => setMega('')}
              className="ml-auto shrink-0 rounded bg-gradient-to-r from-primary to-secondary px-3 py-0.5 text-[11px] font-bold tracking-wider text-white"
            >
              OFFERS
            </Link>
          </div>
          {mega && <MegaPanel cat={mega} onClose={() => setMega('')} />}
        </div>
      )}
      {open && (
        <nav className="border-t bg-white px-4 pb-4 pt-2 lg:hidden">
          {nav.map(([t, l]) => (
            <NavLink
              key={t}
              to={t}
              end={t === '/'}
              className={({isActive}) =>
                `block rounded-lg px-3 py-3 text-sm ${isActive ? 'bg-pink-50 font-semibold text-primary' : 'text-gray-700'}`
              }
            >
              {l}
            </NavLink>
          ))}
          <NavLink to="/wishlist" className="block rounded-lg px-3 py-3 text-sm text-gray-700 sm:hidden">
            Wishlist ({wishlist.length})
          </NavLink>
        </nav>
      )}
    </header>
  )
}