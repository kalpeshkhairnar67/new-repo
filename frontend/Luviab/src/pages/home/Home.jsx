import {A} from '../../assets'
import {Branch} from './Branch'
import {Btn, Card, Img} from '../../components/ui'
import {Count} from '../../components/Count'
import {Deals} from './Deals'
import {Festive} from './Festive'

import {Hero} from './Hero'
import {Link} from 'react-router-dom'
import {Mrp} from '../products/PriceTags'
import {NewArrivals} from './NewArrivals'
import {OfferStrip} from './OfferStrip'
import {PageWrap} from '../../components/PageWrap'
import {Reveal} from '../../components/Reveal'
import {Showcase} from './Showcase'
import {SvgIcon} from '../../components/SvgIcon'
import {useBackendProducts} from '../../hooks/useBackendProducts'
import {ic, modIcons} from '../../utils/icons'
import {isOut} from '../../utils/stock'
import {useAuth} from '../../auth'
export function Home() {
  const {addToCart} = useAuth()
  const {products} = useBackendProducts('FEATURED')
  const mods = [
    ['Beauty Products', 'Premium quality products', '/products', A.heroProduct, 'lotus'],
    ['Beauty Services', 'Salon, makeup and more', '/services', A.facial, 'user'],
    ['Competitions', 'Fashion and talent shows', '/competitions', A.c1, 'trophy'],
    ['Awareness & Social Work', 'Make a difference together', '/awareness', A.e1, 'heart'],
  ]
  const stats = [
    [500, '+', 'Beauty products', 'people'],
    [120, '+', 'Business partners', 'bag'],
    [15, '+', 'Competitions hosted', 'trophy'],
    [40, '+', 'Social campaigns', 'heart'],
  ]
  const rev = {1: 120, 2: 88, 3: 76, 4: 64}
  const words = [
    'B2B wholesale',
    'Skincare',
    'Makeup',
    'Hair care',
    'Fragrance',
    'Salon services',
    'Fashion shows',
    'Awareness drives',
  ]
  return (
    <div>
      <Hero />
      <Showcase />
      <div className="overflow-hidden bg-primary py-2.5 text-sm font-medium text-white">
        <div className="animate-marquee flex w-max hover:[animation-play-state:paused]">
          {[...words, ...words].map((w, i) => (
            <span key={i} className="px-5">
              {w}
              <span className="ml-10 text-pink-200">✦</span>
            </span>
          ))}
        </div>
      </div>
      <Festive />
      <OfferStrip />
      <Deals />
      <NewArrivals />
      <PageWrap>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {mods.map(([t, d, l, img, k], i) => (
            <Reveal key={t} delay={i * 100} className="h-full">
              <Link
                to={l}
                className="group flex h-full flex-col overflow-hidden rounded-xl border border-pink-100 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-xl hover:shadow-pink-200/60"
              >
                <Img src={img} alt={t} className="h-40 shrink-0 rounded-none" />
                <div className="flex flex-1 items-center gap-3 p-4">
                  <span className="shrink-0 text-primary">
                    <SvgIcon d={modIcons[k]} className="h-7 w-7" />
                  </span>
                  <div className="flex-1">
                    <div className="text-[15px] font-semibold leading-tight">{t}</div>
                    <div className="text-xs text-gray-500">{d}</div>
                  </div>
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-pink-100 text-primary transition group-hover:bg-primary group-hover:text-white">
                    <SvgIcon d={ic.arr} />
                  </span>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      </PageWrap>
      <section className="relative overflow-hidden bg-gradient-to-r from-primary via-[#c42b6e] to-primary text-white">
        <Branch className="absolute -left-2 bottom-0 h-full opacity-30" />
        <Branch className="absolute -right-2 bottom-0 h-full -scale-x-100 opacity-30" />
        <div className="relative mx-auto grid max-w-[1440px] grid-cols-2 gap-y-6 px-4 py-9 lg:grid-cols-4 lg:divide-x lg:divide-white/20">
          {stats.map(([n, s, l, k]) => (
            <div key={l} className="flex items-center justify-center gap-4">
              <SvgIcon d={modIcons[k]} className="h-10 w-10 text-pink-200" />
              <div>
                <div className="text-3xl font-bold">
                  <Count to={n} suffix={s} />
                </div>
                <div className="text-xs text-white/80">{l}</div>
              </div>
            </div>
          ))}
        </div>
        <p className="relative pb-4 text-center text-xs text-white/80">
          Stronger together for a brighter tomorrow.
        </p>
      </section>
      {products.length > 0 && (
        <PageWrap>
          <Reveal>
            <div className="mb-5 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <h2 className="text-2xl font-bold text-[#1b1440]">Featured Products</h2>
                <span className="h-px w-16 bg-secondary" />
                <span className="animate-twinkle text-secondary">✦</span>
              </div>
              <Link
                to="/products"
                className="flex items-center gap-1 text-sm font-semibold text-primary"
              >
                View all <SvgIcon d={ic.arr} />
              </Link>
            </div>
          </Reveal>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {products.slice(0, 4).map((p, i) => (
              <Reveal key={p.id} delay={i * 100}>
                <Card className="group flex items-center gap-3 border-pink-100 p-3 transition hover:-translate-y-1 hover:shadow-lg hover:shadow-pink-200/60">
                  <Link to={`/products/${p.id}`} className="shrink-0">
                    <Img src={p.img} alt={p.name} className="h-28 w-28" />
                  </Link>
                  <div className="min-w-0">
                    <Link
                      to={`/products/${p.id}`}
                      className="block text-sm font-semibold leading-tight"
                    >
                      {p.name}
                    </Link>
                    <div className="mt-1 flex items-center gap-1 text-xs">
                      <span className="text-amber-500">&#9733;</span>
                      {Number(p.rating || 0).toFixed(1)}
                      <span className="text-gray-400">({p.ratingCount || 0})</span>
                    </div>
                    <div className="mt-1 font-bold text-primary">
                      &#8377;{p.price.toLocaleString('en-IN')}
                      <Mrp p={p} />
                    </div>
                    <button
                      disabled={isOut(p)}
                      onClick={() => addToCart(p)}
                      className="mt-2 inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-white transition hover:bg-secondary disabled:cursor-not-allowed disabled:bg-gray-400"
                    >
                      {isOut(p) ? (
                        'Out of stock'
                      ) : (
                        <>
                          Add to Cart <SvgIcon d={modIcons.cart} className="h-3.5 w-3.5" />
                        </>
                      )}
                    </button>
                  </div>
                </Card>
              </Reveal>
            ))}
          </div>
        </PageWrap>
      )}
      <section className="relative">
        <img
          src={A.hero}
          alt="Pink beauty products display"
          className="h-72 w-full object-cover md:h-80"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#7d2548]/80 via-[#b5457a]/40 to-transparent" />
        <div className="absolute inset-0 mx-auto flex max-w-[1440px] items-center px-4">
          <Reveal>
            <div className="max-w-md text-white">
              <h2 className="font-serif text-3xl font-bold leading-tight">
                Stock your salon or store with LuviaB
              </h2>
              <p className="mt-2 text-sm text-white/90">
                Wholesale beauty products for your business buyers.
              </p>
              <Btn
                to="/business-registration"
                className="group mt-5 gap-2 bg-secondary px-5 py-2.5 hover:bg-secondary/90"
              >
                Register your business{' '}
                <span className="transition group-hover:translate-x-1">
                  <SvgIcon d={ic.arr} />
                </span>
              </Btn>
            </div>
          </Reveal>
        </div>
      </section>
      <PageWrap>
        <div className="grid items-center gap-10 md:grid-cols-2">
          <Reveal>
            <div className="relative">
              <div className="overflow-hidden rounded-3xl shadow-2xl ring-8 ring-pink-100">
                <img
                  src={A.salonroom}
                  alt="Pink beauty salon"
                  className="animate-kenburns aspect-[4/3] w-full object-cover"
                />
              </div>
              <div className="animate-float absolute -bottom-6 -right-4 h-32 w-32">
                <Img
                  src={A.mask}
                  alt="Facial treatment"
                  className="h-full w-full rounded-2xl border-4 border-white shadow-xl"
                />
              </div>
              <div className="animate-float absolute -left-3 top-6 rounded-xl bg-white px-4 py-3 text-sm shadow-lg [animation-delay:1.2s]">
                <b>Professional care</b>
                <br />
                <span className="text-gray-500">Trained beauty experts</span>
              </div>
            </div>
          </Reveal>
          <Reveal delay={150}>
            <h2 className="text-3xl font-bold text-[#1b1440]">
              Beauty services, booked in minutes
            </h2>
            <p className="mt-3 text-gray-600">
              From bridal makeup to skincare packages, choose a service, pick a slot and get ready
              to glow.
            </p>
            <ul className="mt-4 space-y-2 text-sm text-accent">
              <li>Makeup, facial, hair and nails</li>
              <li>Clear prices in rupees</li>
              <li>Trusted service providers</li>
            </ul>
            <Btn to="/services" className="mt-6">
              Explore Services
            </Btn>
          </Reveal>
        </div>
      </PageWrap>
      <section className="bg-gradient-to-r from-primary to-secondary py-12 text-center text-white">
        <Reveal>
          <h2 className="text-2xl font-bold">Join our next competition or social drive</h2>
          <p className="mx-auto mt-2 max-w-md text-white/80">
            Fashion shows, talent contests and awareness events open for registration.
          </p>
          <div className="mt-5 flex justify-center gap-3">
            <Btn to="/competitions" className="bg-white !text-primary hover:bg-white/90">
              View Competitions
            </Btn>
            <Btn to="/awareness" variant="s" className="!border-white !text-white">
              Social Work
            </Btn>
          </div>
        </Reveal>
      </section>
    </div>
  )
}
