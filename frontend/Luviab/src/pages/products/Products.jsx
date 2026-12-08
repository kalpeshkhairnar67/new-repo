import {Btn} from '../../components/ui'
import {PageWrap} from '../../components/PageWrap'
import {ProdCard} from './ProdCard'
import {api} from '../../api'
import {useEffect, useState} from 'react'
import {useSearchParams} from 'react-router-dom'
export function Products() {
  const [sp] = useSearchParams()
  const section = sp.get('section') || ''
  const campaignCard = sp.get('campaignCard') || ''
  const showcase = sp.get('showcase') || ''
  const [cat, setCat] = useState(sp.get('cat') || 'All')
  const [q, setQ] = useState(sp.get('q') || '')
  const [sort, setSort] = useState('new')
  const [off, setOff] = useState(sp.get('offers') === '1')
  const [sb, setSb] = useState(sp.get('sub') || '')
  const [shown, setShown] = useState(12)
  const [products, setProducts] = useState([])
  const [cats, setCats] = useState([])
  const [loading, setLoading] = useState(true)
  const [backendError, setBackendError] = useState(false)
  useEffect(() => {
    Promise.all([api('/api/store/products'), campaignCard ? api(`/api/store/homepage-campaign/cards/${campaignCard}/products`) : showcase ? api(`/api/store/homepage-showcase/${showcase}/products`) : section ? api(`/api/store/homepage-placements/${section}`) : Promise.resolve(null)])
      .then(([result, placements]) => {
        const rows = Object.values(result?.patch || {}).map(p => ({
          ...p,
          sub: p.sub || '',
          sizes: p.sizes?.length ? p.sizes : [{l: p.defSize || 'Standard', price: Number(p.price || 0), old: p.old || undefined}],
          rating: p.rating || 0,
          ratingCount: p.ratingCount || 0,
        }))
        const ids = placements ? placements.map(x => Number(x.id)) : null
        const defaultBadge = {DEALS:'BIG DEAL', FESTIVE_DEALS:'FESTIVE SALE', BESTSELLERS:'BESTSELLER'}[section] || ''
        setProducts(ids ? ids.map(id => { const p = rows.find(x => Number(x.id) === id); const placement = placements.find(x => Number(x.id) === id); return p ? {...p, sectionBadge: placement?.badge_text || placement?.card_title || defaultBadge} : null }).filter(Boolean) : rows)
        setCats([...new Set(rows.map(p => p.cat).filter(Boolean))])
        setBackendError(false)
      })
      .catch(() => { setProducts([]); setCats([]); setBackendError(true) })
      .finally(() => setLoading(false))
  }, [section, campaignCard, showcase])
  useEffect(() => {
    setShown(12)
  }, [cat, q, sort, off, sb])
  useEffect(() => {
    setCat(sp.get('cat') || 'All')
    setQ(sp.get('q') || '')
    setOff(sp.get('offers') === '1')
    setSb(sp.get('sub') || '')
  }, [sp])
  let l = products.filter(
    p =>
      (cat === 'All' || p.cat === cat) &&
      (!sb || p.sub === sb) &&
      (!off || p.old) &&
      p.name.toLowerCase().includes(q.toLowerCase()),
  )
  if (sort === 'new') l = [...l].sort((a, b) => b.id - a.id)
  if (sort === 'pop') l = [...l].sort((a, b) => (b.ratingCount || 0) - (a.ratingCount || 0))
  if (sort === 'low') l = [...l].sort((a, b) => a.price - b.price)
  if (sort === 'high') l = [...l].sort((a, b) => b.price - a.price)
  const sel =
    'rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40'
  return (
    <PageWrap>
      <div className="mb-4 flex flex-col gap-3 sm:flex-row">
        <input
          value={q}
          onChange={e => setQ(e.target.value)}
          placeholder="Search products..."
          className={`${sel} flex-1`}
        />
        <select
          value={cat}
          onChange={e => {
            setCat(e.target.value)
            setSb('')
          }}
          className={sel}
          aria-label="Category"
        >
          <option value="All">All Categories</option>
          {cats.map(c => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <select
          value={sort}
          onChange={e => setSort(e.target.value)}
          className={sel}
          aria-label="Sort"
        >
          <option value="new">Newest first</option>
          <option value="pop">Popularity</option>
          <option value="low">Price: low to high</option>
          <option value="high">Price: high to low</option>
        </select>
        <label className={`${sel} flex cursor-pointer items-center gap-2 whitespace-nowrap`}>
          <input type="checkbox" checked={off} onChange={e => setOff(e.target.checked)} />
          Offers only
        </label>
      </div>
      <div className="mb-4 flex flex-wrap items-center gap-2 text-sm text-gray-500">
        <span>Showing {l.length} products</span>
        {sb && (
          <span className="flex items-center gap-1 rounded-full bg-pink-100 px-3 py-1 text-primary">
            {cat !== 'All' && cat + ' > '}
            {sb}
            <button
              type="button"
              aria-label="Clear subcategory"
              onClick={() => setSb('')}
              className="ml-1 font-bold"
            >
              &times;
            </button>
          </span>
        )}
      </div>
      {loading ? (
        <div className="rounded-xl border bg-white p-8 text-center text-gray-500">Loading products...</div>
      ) : backendError ? (
        <div className="rounded-xl border bg-white p-8 text-center text-gray-500">No products are available right now.</div>
      ) : l.length ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {l.slice(0, shown).map(p => (
            <ProdCard key={p.id} p={p} />
          ))}
        </div>
      ) : (
        <div className="rounded-xl border bg-white p-8 text-center text-gray-500">
          {sb
            ? `No ${sb} products yet. New arrivals are coming soon.`
            : 'No products match. Try another category or search term.'}
          {sb && (
            <div className="mt-3">
              <Btn variant="s" onClick={() => setSb('')}>
                View all {cat === 'All' ? 'products' : cat}
              </Btn>
            </div>
          )}
        </div>
      )}
      {l.length > shown && (
        <div className="mt-6 text-center">
          <Btn variant="s" onClick={() => setShown(shown + 12)}>
            Load more products ({l.length - shown} more)
          </Btn>
        </div>
      )}
    </PageWrap>
  )
}
