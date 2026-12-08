import {Badge} from '../../../components/ui'
import {Chip} from './Chip'
import {ATable as Table} from '../../../components/admin'
import {money, revenueRows} from '../../../billing'
import {useState} from 'react'
const Pill = ({k}) => (
  <span
    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${k === 'Product' ? 'bg-blue-100 text-blue-700' : 'bg-purple-100 text-purple-700'}`}
  >
    {k === 'Product' ? 'Product sale' : 'Competition fee'}
  </span>
)

// Total revenue with a filter: product purchases and competition fees (both amounts shown)
export function RevenuePanel({orders, regs, gst, onInvoice}) {
  const [f, setF] = useState('All')
  const all = revenueRows(orders, regs, gst)
  const of = k => all.filter(r => k === 'All' || r.kind === k)
  const sum = k => of(k).reduce((a, r) => a + r.amount, 0)
  const list = of(f)
  return (
    <div>
      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        {[
          ['All', 'Total revenue'],
          ['Product', 'Product purchases'],
          ['Competition', 'Competition registrations'],
        ].map(([k, l]) => (
          <Chip
            key={k}
            on={f === k}
            l={l}
            v={money(sum(k))}
            sub={`${of(k).length} payments`}
            onClick={() => setF(k)}
          />
        ))}
      </div>
      <Table
        empty="No payments yet."
        head={['Date', 'Type', 'Reference', 'Customer', 'Details', 'Amount', '']}
        rows={list.map(r => [
          r.date,
          <Pill k={r.kind} />,
          <span className="font-medium">{r.ref}</span>,
          r.who,
          <span className="block max-w-[260px] text-gray-600">{r.detail}</span>,
          <b>{money(r.amount)}</b>,
          r.order ? (
            <button
              type="button"
              className="font-medium text-primary hover:underline"
              onClick={() => onInvoice(r.order)}
            >
              View invoice
            </button>
          ) : (
            <Badge s={r.status} />
          ),
        ])}
      />
      <p className="mt-3 text-xs text-gray-500">
        Product amounts include GST; cancelled orders are not counted. A competition fee is counted
        once the registration is Confirmed or Approved.
      </p>
    </div>
  )
}
