import { Chip } from './Chip'
import { Link } from 'react-router-dom'
import { OrderTable } from './tables'
import { useState } from 'react'

// Dashboard card: a box for All orders and one for every status, above the same orders table
export function OrdersPanel({ orders, sup, onInvoice, full = false }) {
  const chips = full ? ['All', 'Delivered', 'Cancelled', 'Returned'] : ['Delivered', 'Cancelled', 'Returned']
  const [f, setF] = useState(full ? 'All' : 'Delivered')
  const count = s => orders.filter(o => s === 'All' || o.status === s).length
  const list = orders.filter(o => f === 'All' || o.status === f)
  return (
    <div>
      <div className="mb-4 grid gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {chips.map(s => (
          <Chip
            key={s}
            on={f === s}
            l={s === 'All' ? 'All orders' : s}
            v={count(s)}
            onClick={() => setF(s)}
          />
        ))}
      </div>
      <OrderTable
        list={list}
        sup={sup}
        onInvoice={onInvoice}
        empty={f === 'All' ? 'No orders yet.' : `No ${f.toLowerCase()} orders.`}
      />
      <p className="mt-3 text-xs text-gray-500">
        To change the status or add the tracking number, open the{' '}
        <Link to="/admin/orders" className="font-medium text-primary hover:underline">
          Orders page
        </Link>
        .
      </p>
    </div>
  )
}