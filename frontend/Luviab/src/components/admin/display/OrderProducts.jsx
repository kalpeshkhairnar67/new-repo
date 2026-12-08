import {Img} from '../../ui'
import {products} from '../../../data'
export const OrderProducts = ({o}) => (
  <div className="flex min-w-[190px] flex-col gap-1.5">
    {o.items.map((i, k) => {
      const p = products.find(x => x.id === i.id)
      return (
        <span key={k} className="flex items-center gap-2">
          <Img src={p && p.img} alt="" className="h-9 w-9 shrink-0" />
          <span className="leading-tight">
            <span className="block font-medium">{p ? p.name : `Product #${i.id}`}</span>
            <span className="text-xs text-gray-500">
              {i.size && i.size !== 'Standard' ? `${i.size} \u00d7 ` : 'Qty '}
              {i.q}
            </span>
          </span>
        </span>
      )
    })}
  </div>
)
