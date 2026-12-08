import {Btn, Card, Img, Stars} from '../../components/ui'
import {Link} from 'react-router-dom'
import {Mrp, Off} from './PriceTags'
import {isLow, isOut} from '../../utils/stock'
import {rs} from '../../utils/format'
import {useAuth} from '../../auth'
export const ProdCard = ({p}) => {
  const {addToCart, wishlist, toggleWish} = useAuth()
  const w = wishlist.some(id => Number(id) === Number(p?.id))
  const out = isOut(p)
  const sizes = Array.isArray(p.sizes) ? p.sizes : []
  const defaultVariant = sizes.find(size => size.isDefault) || sizes[0]
  const productPrice = Number(p.price)
  const rawPrice = p.price != null && Number.isFinite(productPrice) && productPrice > 0
    ? p.price
    : defaultVariant?.price
  const hasPrice = rawPrice !== null &&
    rawPrice !== undefined &&
    String(rawPrice).trim() !== '' &&
    Number.isFinite(Number(rawPrice)) &&
    Number(rawPrice) > 0
  const productMrp = Number(p.old)
  const variantMrp = Number(defaultVariant?.old)
  const rawMrp = Number.isFinite(productMrp) && productMrp > 0
    ? p.old
    : Number.isFinite(variantMrp) && variantMrp > 0
      ? defaultVariant.old
      : null
  const priceProduct = {
    ...p,
    price: hasPrice ? Number(rawPrice) : null,
    old: hasPrice ? rawMrp : null,
  }
  return (
    <Card className="group p-3 transition hover:-translate-y-1 hover:shadow-lg">
      <div className="relative">
        <Off p={priceProduct} />
        {p.custom && (
          <span
            className={`absolute left-2 z-10 rounded-full bg-primary px-2.5 py-1 text-[11px] font-bold text-white shadow ${priceProduct.sectionBadge || priceProduct.offerBadge ? 'top-10' : 'top-2'}`}
          >
            NEW
          </span>
        )}
        <button
          type="button"
          aria-label={w ? 'Remove from wishlist' : 'Add to wishlist'}
          aria-pressed={w}
          onClick={() => toggleWish(p)}
          className="absolute right-2 top-2 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 shadow transition hover:scale-110"
        >
          <svg
            viewBox="0 0 24 24"
            className={`h-4 w-4 ${w ? 'text-secondary' : 'text-gray-500'}`}
            fill={w ? 'currentColor' : 'none'}
            stroke="currentColor"
            strokeWidth="2"
          >
            <path d="M12 21C5 15 3 11 3 8a4.5 4.5 0 019-1 4.5 4.5 0 019 1c0 3-2 7-9 13z" />
          </svg>
        </button>
        <Link to={`/products/${p.id}`} className="block">
          <Img src={p.img} alt={p.name} className="aspect-square" />
        </Link>
        {out && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center rounded-lg bg-white/60">
            <span className="rounded-full bg-gray-800 px-3 py-1 text-xs font-semibold text-white">
              Out of stock
            </span>
          </div>
        )}
      </div>
      <Link to={`/products/${p.id}`}>
        <h3 className="mt-2 text-sm font-medium">{p.name}</h3>
      </Link>
      <div className="text-xs text-gray-500">{p.defSize}</div>
      <div className="flex items-center gap-1.5">
        <Stars n={Number(p.rating || 0)} />
        {Number(p.ratingCount || 0) > 0 && (
          <span className="text-xs text-gray-500">({p.ratingCount})</span>
        )}
      </div>
      <div className="text-sm font-semibold text-primary">
        {hasPrice ? rs(priceProduct.price) : 'Price unavailable'}
        <Mrp p={priceProduct} />
      </div>
      {out ? (
        <div className="text-xs font-semibold text-red-600">Out of stock</div>
      ) : (
        isLow(p) && <div className="text-xs font-semibold text-amber-600">Only {p.stock} left</div>
      )}
      <Btn
        className="mt-2 w-full disabled:cursor-not-allowed disabled:opacity-50"
        disabled={out || !hasPrice}
        onClick={() => addToCart(p)}
      >
        {out ? 'Out of stock' : hasPrice ? 'Add to Cart' : 'Price unavailable'}
      </Btn>
    </Card>
  )
}
