
import { useEffect, useMemo, useState } from 'react'
import { api } from '../../api'
import { useAuth } from '../../auth'

const toNumber = (value, fallback = 0) => {
  if (value == null || value === '') return fallback
  const number = Number(value)
  return Number.isFinite(number) ? number : fallback
}

const toLimit = (value, fallback) => {
  const limit = toNumber(value, fallback)
  return limit > 0 ? limit : fallback
}

const findVariant = (product, cartItem) => {
  const variants = Array.isArray(product.sizes)
    ? product.sizes
    : []

  if (!variants.length) return null

  return (
    variants.find(v => String(v.l) === String(cartItem.size)) ||
    variants.find(v => v.isDefault === true) ||
    variants[0]
  )
}

export function useLines(overrideItems = null) {
  const { cart, isMerchant, user } = useAuth()
  const sourceItems = Array.isArray(overrideItems) ? overrideItems : cart
  const merchant = Boolean(
    isMerchant || user?.roles?.includes('MERCHANT'),
  )
  const [storeProducts, setStoreProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    api('/api/store/products')
      .then(response => {
        if (!active) return

        const products = Object.values(
          response?.patch || {},
        )

        setStoreProducts(products)
        setError('')
      })
      .catch(err => {
        if (!active) return
        setError(err.message || 'Unable to load products')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  const lines = useMemo(() => {
    return (Array.isArray(sourceItems) ? sourceItems : [])
      .map(item => {
        const product = storeProducts.find(
          p => String(p.id) === String(item.id),
        )

        if (!product) {
          return {
            id: item.id,
            size: item.size,
            q: item.q,
            missing: true,
            issue: 'Product unavailable - please remove',
          }
        }

        const variant = findVariant(product, item)
        const hasVariants =
          Array.isArray(product.sizes) &&
          product.sizes.length > 0

        // The backend already applies active product/variant offers.
        // Do not calculate the offer again in the frontend.
        const selectedPrice = hasVariants
          ? variant?.price
          : product.price

        const selectedMrp = hasVariants
          ? variant?.old
          : product.old

        const price = toNumber(selectedPrice)
        const old = toNumber(selectedMrp)

        const stock = toNumber(
          variant?.stock ?? product.stock,
          0,
        )

        const quantity = Math.max(1, toNumber(item.q, 1))

        const customerMinLimit = toLimit(
          variant?.customerMinLimit ?? product.customerMinLimit,
          1,
        )
        const customerMaxLimit = toLimit(
          variant?.customerMaxLimit ?? product.customerMaxLimit,
          5,
        )

        const merchantMinLimit = toLimit(
          variant?.merchantMinLimit ?? product.merchantMinLimit,
          10,
        )

        const merchantMaxValue =
          variant?.merchantMaxLimit ?? product.merchantMaxLimit
        const merchantMaxLimit =
          merchantMaxValue == null
            ? null
            : toLimit(merchantMaxValue, null)

        const minLimit = merchant
          ? merchantMinLimit
          : customerMinLimit
        const maxLimit = merchant
          ? merchantMaxLimit
          : customerMaxLimit

        const available =
          product.availableForSale !== false &&
          variant?.availableForSale !== false &&
          stock > 0

        let issue = ''

        if (!available) {
          issue = 'Out of stock or unavailable'
        } else if (quantity > stock) {
          issue = `Only ${stock} available - reduce quantity`
        } else if (quantity < minLimit) {
          issue = `Minimum order quantity is ${minLimit}`
        } else if (maxLimit != null && quantity > maxLimit) {
          issue = `Maximum order quantity is ${maxLimit}`
        }

        const unitSavings = Math.max(0, old - price)

        return {
          ...product,

          id: product.id,
          variantId: variant?.id ?? null,

          size: variant?.l || product.defSize || item.size,

          price,
          old: old > price ? old : null,

          q: quantity,
          stock,

          hasVariants,

          priceSource: hasVariants
            ? 'VARIANT'
            : 'GLOBAL_PRODUCT',

          customerMinLimit,
          customerMaxLimit,
          merchantMinLimit,
          merchantMaxLimit,

          sku: variant?.sku || product.sku || null,

          unitSavings,
          savings: unitSavings * quantity,

          lineSubtotal: price * quantity,

          issue,
          missing: false,
        }
      })
      .filter(Boolean)
  }, [sourceItems, storeProducts, merchant])

  const validLines = lines.filter(line => !line.missing)

  const subtotal = validLines.reduce(
    (sum, line) => sum + line.lineSubtotal,
    0,
  )

  const productSavings = validLines.reduce(
    (sum, line) => sum + line.savings,
    0,
  )

  const mrpTotal = subtotal + productSavings

  const blocked =
    lines.length === 0 ||
    lines.some(line => line.missing || line.issue)

  return {
    lines,
    subtotal,
    sub: subtotal,
    productSavings,
    mrpTotal,
    total: subtotal,

    // Tax is not independently calculated here.
    // Checkout must use the backend's authoritative breakdown.
    vat: null,
    gst: null,

    blocked,
    loading,
    error,
  }
}
