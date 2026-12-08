import {rs} from '../../utils/format'
export const Off = ({p}) => (p.sectionBadge || p.offerBadge) ? (
  <div className="absolute left-2 top-2 z-10 flex flex-col items-start gap-1">
    {p.sectionBadge && <span className="rounded-full bg-primary px-2.5 py-1 text-[11px] font-bold text-white shadow">{p.sectionBadge}</span>}
    {p.offerBadge && <span className="rounded-full bg-secondary px-2.5 py-1 text-[11px] font-bold text-white shadow">{p.offerBadge}</span>}
  </div>
) : null

export const Mrp = ({p}) => {
  const price = Number(p.price)
  const old = Number(p.old)
  const hasMrp = Number.isFinite(old) && old > 0
  const strikeMrp = Number.isFinite(price) && price > 0 && old > price
  return (
    <span className="mt-1 block min-h-4 text-xs font-normal text-gray-400">
      {hasMrp && (
        <span className={strikeMrp ? 'line-through' : ''}>MRP {rs(old)}</span>
      )}
    </span>
  )
}
