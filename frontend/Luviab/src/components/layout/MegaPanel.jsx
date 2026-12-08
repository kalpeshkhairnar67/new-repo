import {A} from '../../assets'
import {Img} from '../ui'
import {Link} from 'react-router-dom'
import {mega, megaSalon} from '../../data'
import {rs} from '../../utils/format'
import {useEffect, useState} from 'react'
import {useBackendProducts} from '../../hooks/useBackendProducts'
import {getServicesApi} from '../../services/serviceRegistrationService'
import {resolveUploadUrl} from '../../api'

export const catImg = {
  Makeup: A.makeup,
  Skincare: A.heroProduct,
  'Hair Care': A.hairCare,
  Fragrance: A.fragrance,
  'Beauty Tools': A.beautyTools,
  'Beauty Kits': A.beautyKits,
  'Salon Services': A.facial,
}

/* small product / service card shown on the right side of the panel */
function MiniCard({to, img, name, price, old, onClose}) {
  return (
    <Link to={to} onClick={onClose} className="group block w-36">
      <Img src={img} alt={name} className="h-36 w-36" />
      <div className="mt-2 line-clamp-2 text-xs font-medium text-ink group-hover:text-primary">{name}</div>
      <div className="mt-0.5 text-xs">
        <span className="font-semibold">{rs(price)}</span>
        {Number.isFinite(Number(old)) && Number(old) > 0 && (
          <div className="mt-1 text-gray-400">
            <span className={Number.isFinite(Number(price)) && Number(old) > Number(price) ? 'line-through' : ''}>
              MRP {rs(old)} (Inclusive of all taxes)
            </span>
          </div>
        )}
      </div>
    </Link>
  )
}

/* inner content: sub-categories on the left, product preview on the right */
export function MegaBody({cat, onClose}) {
  const [hov, setHov] = useState('')
  const [salonServices, setSalonServices] = useState([])
  const {products: allProducts} = useBackendProducts()
  const {products: trendingProducts} = useBackendProducts('TRENDING')

  useEffect(() => {
    let active = true
    getServicesApi()
      .then(data => {
        if (!active) return
        setSalonServices(Array.isArray(data) ? data.filter(s => s.status === 'ACTIVE') : [])
      })
      .catch(() => {
        if (active) setSalonServices([])
      })
    return () => {
      active = false
    }
  }, [])

  const salon = cat === 'Salon Services'
  const groups = salon ? megaSalon : mega[cat].map(([t, i]) => [t, null, i])
  const inCat = allProducts.filter(p => p.cat === cat)
  const trendingInCat = trendingProducts.filter(p => p.cat === cat)
  const count = i => inCat.filter(p => p.sub === i).length
  const total = salon ? salonServices.length : inCat.length

  const byHover = hov ? inCat.filter(p => p.sub === hov) : []
  const pool = byHover.length ? byHover : (trendingInCat.length ? trendingInCat : inCat)
  const picks = [...pool].slice(0, 4)
  const heading = salon ? 'Popular services' : byHover.length ? hov : `Trending in ${cat}`

  return (
    <div className="flex flex-1 gap-8">
      <div
        className="grid flex-1 content-start gap-8"
        style={{gridTemplateColumns: `repeat(${groups.length},minmax(0,1fr))`}}
      >
        {groups.map(([title, sc, items]) => (
          <div key={title}>
            <Link
              onClick={onClose}
              to={salon ? `/services?cat=${encodeURIComponent(sc)}` : `/products?cat=${encodeURIComponent(cat)}`}
              className="mb-2 block text-sm font-bold text-primary hover:underline"
            >
              {title}
            </Link>
            {items.map(i => {
              const n = salon ? 0 : count(i)
              return (
                <Link
                  key={i}
                  onClick={onClose}
                  onMouseEnter={() => setHov(i)}
                  to={
                    salon
                      ? `/services?cat=${encodeURIComponent(sc)}`
                      : `/products?cat=${encodeURIComponent(cat)}&sub=${encodeURIComponent(i)}`
                  }
                  className={`block py-1 text-sm transition hover:translate-x-0.5 hover:text-primary ${
                    hov === i ? 'font-semibold text-primary' : n || salon ? 'text-gray-800' : 'text-gray-400'
                  }`}
                >
                  {i}
                  {n > 0 && <span className="ml-1 text-xs text-gray-400">({n})</span>}
                </Link>
              )
            })}
          </div>
        ))}
      </div>

      <div className="hidden shrink-0 lg:block">
        <div className="mb-3 flex items-center justify-between gap-6">
          <div className="text-sm font-bold text-ink">{heading}</div>
          <Link
            onClick={onClose}
            to={salon ? '/services' : `/products?cat=${encodeURIComponent(cat)}`}
            className="text-xs font-semibold text-primary hover:underline"
          >
            Shop all {total} &rarr;
          </Link>
        </div>
        <div className="flex gap-4">
          {salon
            ? salonServices.slice(0, 4).map(s => (
                <MiniCard
                  key={s.id}
                  to={`/service-details/${s.id}`}
                  img={s.imageUrl ? resolveUploadUrl(s.imageUrl) : A.facial}
                  name={s.name}
                  price={Number(s.price || 0)}
                  onClose={onClose}
                />
              ))
            : picks.map(p => (
                <MiniCard key={p.id} to={`/products/${p.id}`} img={p.img} name={p.name} price={p.price} old={p.old} onClose={onClose} />
              ))}
        </div>
      </div>
    </div>
  )
}

/* used by the second row (Makeup, Skincare ...) */
export function MegaPanel({cat, onClose}) {
  return (
    <div className="absolute inset-x-0 top-full z-40 border-t bg-white shadow-2xl" role="menu">
      <div className="mx-auto flex max-w-[1440px] px-4 py-6 sm:px-6 lg:px-10">
        <MegaBody key={cat} cat={cat} onClose={onClose} />
      </div>
    </div>
  )
}

/* used when hovering "Products" in the main menu: category rail + MegaBody */
export function ProductsPanel({onClose}) {
  const cats = [...Object.keys(mega), 'Salon Services']
  const [cat, setCat] = useState(cats[0])
  return (
    <div className="absolute inset-x-0 top-full z-40 hidden border-t bg-white shadow-2xl lg:block" role="menu">
      <div className="mx-auto flex max-w-[1440px] gap-8 px-4 py-6 sm:px-6 lg:px-10">
        <div className="w-48 shrink-0 border-r pr-4">
          {cats.map(c => (
            <Link
              key={c}
              to={c === 'Salon Services' ? '/services' : `/products?cat=${encodeURIComponent(c)}`}
              onClick={onClose}
              onMouseEnter={() => setCat(c)}
              className={`flex items-center gap-3 rounded-lg px-2 py-1.5 text-sm transition ${
                cat === c ? 'bg-pink-50 font-semibold text-primary' : 'text-gray-700 hover:text-primary'
              }`}
            >
              <img src={catImg[c]} alt="" className="h-8 w-8 rounded-full object-cover" />
              {c}
            </Link>
          ))}
          <Link to="/products" onClick={onClose} className="mt-2 block px-2 text-xs font-semibold text-primary hover:underline">
            All products &rarr;
          </Link>
        </div>
        <MegaBody key={cat} cat={cat} onClose={onClose} />
      </div>
    </div>
  )
}
