import {Img} from '../../ui'
import {products} from '../../../data'

export const OrderProducts = ({o, compact = false}) => {
  const items = o?.items || []
  const shown = compact ? items.slice(0, 1) : items
  const extraCount = compact ? Math.max(0, items.length - 1) : 0

  return (
    <div className="flex min-w-[190px] flex-col gap-1.5">
      {shown.map((i, k) => {
        const p = products.find(x => x.id === i.id)
        const name = i.name || (p && p.name) || `Product #${i.id}`
        return (
          <span key={k} className="flex items-center gap-2">
            <Img src={i.imageUrl || (p && p.img)} alt="" className="h-9 w-9 shrink-0" />
            <span className="min-w-0 leading-tight">
              <span className="block truncate font-medium max-w-[180px]" title={name}>
                {name}
              </span>
              <span className="flex items-center gap-1.5 text-xs text-gray-500">
                <span>
                  {i.size && i.size !== 'Standard' ? `${i.size} \u00d7 ` : 'Qty '}
                  {i.q}
                </span>
                {extraCount > 0 && (
                  <span className="rounded-full bg-pink-50 px-2 py-0.5 text-[11px] font-semibold text-primary">
                    +{extraCount} more
                  </span>
                )}
              </span>
            </span>
          </span>
        )
      })}
    </div>
  )
}
