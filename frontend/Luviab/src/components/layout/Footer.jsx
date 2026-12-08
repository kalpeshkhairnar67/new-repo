import { Link } from 'react-router-dom'
import { Logo } from './Logo'
import { SvgIcon } from '../SvgIcon'
import { useAuth } from '../../auth'
import { useState } from 'react'
const feats = [
  [
    'Secure payments',
    'Wallet, card, UPI and bank transfer',
    'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z',
  ],
  [
    'Easy returns',
    'Simple cancellation and return policy',
    'M4 4v6h6M20 20v-6h-6M5 14a8 8 0 0014 2M19 10A8 8 0 005 8',
  ],
  [
    'Quality products',
    'Sourced from trusted sellers',
    'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z',
  ],
  [
    'Business support',
    'Help for registered B2B buyers',
    'M4 13v-1a8 8 0 0116 0v1M4 13h3v5H4zM17 13h3v5h-3zM20 18c0 2-3 3-6 3',
  ],
]

// footer columns whose links open in a new tab
const newTab = ['About LuviaB', 'Help']

const fcols = [
  [
    'About LuviaB',
    [
      ['Who are we?', '/page/about'],
      ['Our mission', '/page/mission'],
      ['Careers', '/page/careers'],
      ['Contact us', '/page/contact'],

    ],
  ],
  [
    'Help',
    [
      ['Support', '/support'],
      ['FAQs', '/page/faq'],
      ['Shipping & Delivery', '/page/shipping'],
      ['Cancellation & Return', '/page/cancellation'],
      ['Payments & Wallet', '/page/payments'],
      ['Track order', '/account/orders'],
    ],
  ],
  [
    'Quick Links',
    [
      ['Products', '/products'],
      ['Beauty Services', '/services'],
      ['Competitions', '/competitions'],
      ['Awareness & Social Work', '/awareness'],
      ['Register your business', '/register'],
    ],
  ],
  [
    'Top Categories',
    [
      ['Skincare', '/products?cat=Skincare'],
      ['Makeup', '/products?cat=Makeup'],
      ['Hair Care', '/products?cat=Hair Care'],
      ['Fragrance', '/products?cat=Fragrance'],
      ['Beauty Tools', '/products?cat=Beauty Tools'],
      ['Beauty Kits', '/products?cat=Beauty Kits'],
    ],
  ],
]

const popular = [
  ['Lipstick', '/products?q=lipstick'],
  ['Face Cream', '/products?q=cream'],
  ['Serum', '/products?q=serum'],
  ['Sunscreen', '/products?q=sunscreen'],
  ['Face Wash', '/products?q=face wash'],
  ['Hair Oil', '/products?q=oil'],
  ['Perfume', '/products?q=perfume'],
  ['Makeup Brush Set', '/products?q=brush'],
  ['Skincare Kit', '/products?q=kit'],
  ['Bridal Makeup', '/services'],
  ['Facial Treatment', '/services'],
  ['Fashion Show', '/competitions'],
  ['Women Empowerment', '/awareness'],
]

export function Footer() {
  const { notify } = useAuth()
  const [em, setEm] = useState('')
  const sub = e => {
    e.preventDefault()
    if (!/\S+@\S+\.\S+/.test(em)) return notify('Enter a valid email')
    notify('Thanks for subscribing')
    setEm('')
  }
  return (
    <footer>
      <div className="bg-pink-50">
        <div className="mx-auto grid max-w-[1440px] gap-5 px-4 py-8 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-10">
          {feats.map(([t, d, p]) => (
            <div key={t} className="flex items-center gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary text-white">
                <SvgIcon d={p} className="h-5 w-5" />
              </span>
              <div>
                <div className="text-sm font-semibold">{t}</div>
                <div className="text-xs text-gray-500">{d}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="bg-[#241037] text-white">
        <div className="mx-auto grid max-w-[1440px] gap-6 px-4 py-8 sm:px-6 md:grid-cols-3 lg:px-10">
          <form onSubmit={sub}>
            <div className="mb-2 text-sm font-semibold">Get special offers in your inbox</div>
            <div className="flex">
              <input
                value={em}
                onChange={e => setEm(e.target.value)}
                placeholder="Your email"
                className="min-w-0 flex-1 border-b border-white/40 bg-transparent px-1 py-2 text-sm outline-none placeholder:text-white/60"
              />
              <button className="ml-2 border border-white/60 px-4 text-sm font-semibold hover:bg-white hover:text-[#241037]">
                SEND
              </button>
            </div>
          </form>
          <div>
            <div className="mb-2 text-sm font-semibold">FOLLOW US</div>
            <div className="flex gap-3">
              {['Instagram', 'Facebook', 'YouTube'].map(s => (
                <a
                  key={s}
                  href="#"
                  aria-label={s}
                  onClick={e => e.preventDefault()}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-white/40 text-xs hover:bg-white hover:text-[#241037]"
                >
                  {s.slice(0, 2)}
                </a>
              ))}
            </div>
          </div>
          <div className="text-sm">
            <div className="mb-1 font-semibold">FOR ANY HELP, WRITE OR CALL US</div>
            <div className="text-white/80">
              info@laviab.ae
              <br />
              +91 00000 00000
            </div>
          </div>
        </div>
      </div>
      <div className="bg-[#33204f] text-white/80">
        <div className="mx-auto grid max-w-[1440px] grid-cols-2 gap-8 px-4 py-10 sm:px-6 md:grid-cols-5 lg:px-10">
          <div className="col-span-2 md:col-span-1">
            <Logo dark />
            <p className="mt-3 text-sm text-white/70">Beauty, Business and Social Impact.</p>
          </div>
          {fcols.map(([t, items]) => (
            <div key={t}>
              <div className="mb-3 font-semibold text-white">{t}</div>
              {items.map(([l, to]) => (
                <Link
                  key={l}
                  to={to}
                  className="block py-1 text-sm hover:text-white"
                >
                  {l}
                </Link>
              ))}
            </div>
          ))}
        </div>
      </div>
      <div className="bg-primary px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-4 text-center text-xs text-white">
        <div className="flex flex-wrap justify-center gap-x-4 gap-y-1 font-semibold">
          <Link to="/page/terms" target="_blank" rel="noopener">Terms &amp; Conditions</Link>
          <Link to="/page/shipping" target="_blank" rel="noopener">Shipping Policy</Link>
          <Link to="/page/cancellation" target="_blank" rel="noopener">Cancellation Policy</Link>
          <Link to="/page/privacy" target="_blank" rel="noopener">Privacy Policy</Link>
        </div>
        <div className="mt-2 text-white/80">
          &copy; {new Date().getFullYear()} LuviaB.ae. All rights reserved.
        </div>
      </div>
      {/* <div className="bg-white">
        <div className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-10">
          <h3 className="text-sm font-semibold">LuviaB.ae - Beauty, Business &amp; Community</h3>
          <p className="mt-2 text-xs leading-6 text-gray-500">
            LuviaB.ae brings beauty products, professional beauty services, fashion and talent
            competitions and social awareness campaigns together in one place. Businesses can
            register, get verified and buy wholesale, while everyone can discover services and join
            events. Full company details will be added here soon.
          </p>
          <h4 className="mt-5 text-sm font-semibold">Popular Links</h4>
          <p className="mt-1 text-xs leading-6 text-gray-500">
            {popular.map(([x, to], i) => (
              <span key={x}>
                <Link to={to} className="hover:text-primary">
                  {x}
                </Link>
                {i < popular.length - 1 && ', '}
              </span>
            ))}
          </p>
        </div>
      </div> */}
    </footer>
  )
}