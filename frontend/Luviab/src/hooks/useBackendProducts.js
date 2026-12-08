import {useEffect, useState} from 'react'
import {api} from '../api'

export function useBackendProducts(section) {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [placement, setPlacement] = useState(null)
  useEffect(() => {
    Promise.all([api('/api/store/products'), section ? api(`/api/store/homepage-placements/${section}`) : Promise.resolve(null)])
      .then(([result, placements]) => {
        const all = Object.values(result?.patch || {})
        const ids = placements ? placements.map(x => Number(x.id)) : null
        setPlacement(placements?.[placements.length - 1] || null)
        const defaultBadge = {DEALS:'BIG DEAL', FESTIVE_DEALS:'FESTIVE SALE', BESTSELLERS:'BESTSELLER'}[section] || ''
        setProducts(ids ? ids.map(id => { const p = all.find(x => Number(x.id) === id); const placement = placements.find(x => Number(x.id) === id); return p ? {...p, sectionBadge: placement?.badge_text || defaultBadge} : null }).filter(Boolean) : all)
      })
      .catch(() => setProducts([]))
      .finally(() => setLoading(false))
  }, [])
  return {products, loading, placement}
}
