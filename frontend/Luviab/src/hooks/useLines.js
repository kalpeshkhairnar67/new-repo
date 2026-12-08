import {api} from '../api'
import {useAuth} from '../auth'
import {useEffect, useState} from 'react'

export function useLines() {
  const {cart, settings} = useAuth()
  const gst = settings && settings.gst != null ? settings.gst : 18
  const [storeProducts, setStoreProducts] = useState([])

  useEffect(() => {
    api('/api/store/products')
      .then(res => {
        const list = Object.values(res?.patch || {})
        setStoreProducts(list)
      })
      .catch(() => {})
  }, [])

  const lines = cart
    .map(c => {
      const p = storeProducts.find(x => String(x.id) === String(c.id))
      if (!p) return null
      const s = (p.sizes || []).find(x => x.l === c.size) || (p.sizes || []).find(x => x.isDefault) || p.sizes?.[0] || { price: p.price, old: p.old, l: c.size || p.defSize, stock: p.stock }
      const st = s.stock !== undefined ? s.stock : (p.stock ?? Infinity)
      return {
        ...p,
        size: s.l,
        price: Number(s.price),
        old: s.old ? Number(s.old) : undefined,
        q: c.q,
        customerMinLimit: p.customerMinLimit || 1,
        customerMaxLimit: p.customerMaxLimit || 5,
        merchantMinLimit: p.merchantMinLimit || 10,
        merchantMaxLimit: p.merchantMaxLimit || null,
        stock: st,
        issue:
          st <= 0
            ? 'Out of stock - please remove'
            : c.q > st
              ? `Only ${st} available - reduce quantity`
              : '',
      }
    })
    .filter(Boolean)

  const sub = lines.reduce((a, l) => a + l.price * l.q, 0)
  return {
    lines,
    sub,
    vat: (sub * gst) / 100,
    total: sub * (1 + gst / 100),
    gst,
    blocked: lines.some(l => l.issue),
  }
}
