import {A} from '../../assets'
import {Btn} from '../../components/ui'
import {Branch} from './Branch'
import {Link, useNavigate} from 'react-router-dom'
import {SvgIcon} from '../../components/SvgIcon'
import {cats} from '../../data'
import {ic, modIcons} from '../../utils/icons'
import {useState} from 'react'

export function Hero() {
  const go = useNavigate()
  const [sq, setSq] = useState('')
  const [sc, setSc] = useState('All')

  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-pink-100 via-pink-50 to-purple-50">
      <div className="animate-blob absolute -left-24 top-0 h-80 w-80 bg-pink-200/60 blur-3xl" />
      <div className="animate-blob absolute right-10 top-20 h-72 w-72 bg-fuchsia-200/50 blur-3xl" />
      <Branch className="pointer-events-none absolute -left-2 bottom-0 hidden h-72 md:block" />
      <Branch className="pointer-events-none absolute -right-2 bottom-4 hidden h-60 -scale-x-100 md:block" />
      {['left-[42%] top-14', 'left-[8%] top-1/2', 'right-[12%] top-24'].map((c, i) => (
        <span key={i} className={`animate-twinkle absolute text-pink-300 ${c}`} style={{animationDelay: `${i}s`}}>
          ✦
        </span>
      ))}
      <div className="font-script absolute right-6 top-8 hidden -rotate-[8deg] text-2xl leading-8 text-secondary xl:block">
        Real Beauty
        <br />
        Creates a<br />
        Brighter Future <span>♡</span>
      </div>
      <div className="relative mx-auto grid max-w-[1440px] items-center gap-10 px-4 py-14 md:grid-cols-[1.1fr_1fr] md:py-16">
        <div>
          <span className="fade-up inline-block rounded-full bg-white/80 px-3 py-1 text-xs font-medium text-primary shadow-sm">
            Beauty, Business and Social Impact
          </span>
          <h1
            className="fade-up mt-4 text-4xl font-bold leading-tight text-[#1b1440] md:text-5xl lg:text-6xl"
            style={{animationDelay: '.1s'}}
          >
            Empowering Beauty, Business <span className="text-secondary">&amp; Community</span>
          </h1>
          <p className="fade-up mt-5 max-w-lg text-gray-600" style={{animationDelay: '.2s'}}>
            Discover premium beauty products, professional services, exciting competitions and
            meaningful social initiatives, all in one place.
          </p>
          <form
            onSubmit={e => {
              e.preventDefault()
              const u = new URLSearchParams()
              if (sq.trim()) u.set('q', sq.trim())
              if (sc !== 'All') u.set('cat', sc)
              go('/products' + (u.toString() ? '?' + u.toString() : ''))
            }}
            className="fade-up mt-6 max-w-xl"
            style={{animationDelay: '.25s'}}
          >
            <div className="flex items-center overflow-hidden rounded-full border border-pink-200 bg-white shadow-lg shadow-pink-200/50 focus-within:ring-2 focus-within:ring-primary/40">
              <select
                value={sc}
                onChange={e => setSc(e.target.value)}
                aria-label="Category"
                className="hidden max-w-[140px] border-r bg-transparent py-3 pl-4 pr-2 text-sm text-gray-600 outline-none sm:block"
              >
                <option value="All">All</option>
                {cats.map(c => (
                  <option key={c}>{c}</option>
                ))}
              </select>
              <input
                value={sq}
                onChange={e => setSq(e.target.value)}
                placeholder="Search for products, e.g. lipstick"
                aria-label="Search products"
                className="min-w-0 flex-1 bg-transparent px-4 py-3 text-sm outline-none"
              />
              <button className="m-1 flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-secondary">
                <SvgIcon d="M11 4a7 7 0 100 14 7 7 0 000-14zM21 21l-4.3-4.3" className="h-4 w-4" />
                <span className="hidden sm:inline">Search</span>
              </button>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-gray-500">
              Popular:
              {['Lipstick', 'Serum', 'Perfume', 'Sunscreen'].map(t => (
                <Link
                  key={t}
                  to={`/products?q=${t.toLowerCase()}`}
                  className="rounded-full bg-white/80 px-3 py-1 text-primary transition hover:bg-primary hover:text-white"
                >
                  {t}
                </Link>
              ))}
            </div>
          </form>
          <div className="fade-up mt-7 flex flex-wrap gap-3" style={{animationDelay: '.3s'}}>
            <Btn to="/products" className="btn-sheen group gap-2 px-6 py-3 shadow-lg shadow-pink-300/50">
              Shop Now{' '}
              <span className="transition group-hover:translate-x-1">
                <SvgIcon d={ic.arr} />
              </span>
            </Btn>
            <Btn variant="s" to="/services" className="group gap-2 bg-white/70 px-6 py-3">
              Explore Services{' '}
              <span className="transition group-hover:translate-x-1">
                <SvgIcon d={ic.arr} />
              </span>
            </Btn>
          </div>
        </div>
        <div
          className="fade-up relative mx-auto w-full max-w-sm sm:max-w-md lg:max-w-lg"
          style={{animationDelay: '.25s'}}
        >
          <div className="overflow-hidden rounded-t-[220px] rounded-b-3xl shadow-2xl ring-8 ring-white/70">
            <img
              src={A.heroProduct}
              alt="Skincare products with flowers"
              className="aspect-[4/5] w-full object-cover"
            />
          </div>
          <Link
            to="/products"
            className="animate-float absolute -left-2 top-16 sm:-left-6 flex items-center gap-3 rounded-xl bg-white p-2.5 pr-4 shadow-xl"
          >
            <img src={A.makeup} alt="" className="h-11 w-11 rounded-full object-cover" />
            <div className="text-xs">
              <b className="text-sm">Makeup</b>
              <br />
              <span className="text-gray-500">New arrivals</span>
            </div>
            <span className="text-primary">
              <SvgIcon d={ic.arr} />
            </span>
          </Link>
          <Link
            to="/awareness"
            className="animate-float absolute -right-2 bottom-16 sm:-right-8 flex items-center gap-3 rounded-xl bg-white p-3 pr-4 shadow-xl [animation-delay:1.6s]"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-pink-100 text-primary">
              <SvgIcon d={modIcons.heart} className="h-6 w-6" />
            </span>
            <div className="text-xs">
              <b className="text-sm">Social Impact</b>
              <br />
              <span className="text-gray-500">
                Together for a<br />
                better tomorrow
              </span>
            </div>
            <span className="text-primary">
              <SvgIcon d={ic.arr} />
            </span>
          </Link>
        </div>
      </div>
    </section>
  )
}
