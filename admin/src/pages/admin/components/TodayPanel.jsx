import {Badge, Btn} from '../../../components/ui'
import {Chip} from './Chip'
import {ATable as Table} from '../../../components/admin'
import {money, regAmount} from '../../../billing'
import {useState} from 'react'

const isSameDay = (dateStr, targetDate) => {
  if (!dateStr) return false
  const d = new Date(dateStr)
  if (isNaN(d.getTime())) {
    // If format like "24 Nov 2026"
    const parsed = Date.parse(dateStr)
    if (isNaN(parsed)) return false
    const d2 = new Date(parsed)
    return d2.toDateString() === targetDate.toDateString()
  }
  return d.toDateString() === targetDate.toDateString()
}

export function TodayPanel({orders = [], regs = [], buyers = [], gst = 18, onInvoice}) {
  const [range, setRange] = useState('today')

  const now = new Date()
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  const DAY = 86400000

  const checkInRange = itemDateStr => {
    if (!itemDateStr) return false
    const time = new Date(itemDateStr).getTime()
    const validTime = isNaN(time) ? Date.parse(itemDateStr) : time
    if (isNaN(validTime)) return false

    if (range === 'today') return validTime >= todayStart
    if (range === 'yesterday') return validTime >= todayStart - DAY && validTime < todayStart
    if (range === 'week') return validTime >= todayStart - 6 * DAY
    return true // 'all'
  }

  const to = orders.filter(o => checkInRange(o.rawDate || o.date))
  const tr = regs.filter(r => checkInRange(r.regDate || r.date))
  const tb = buyers.filter(b => checkInRange(b.date))

  const prod = to
    .filter(o => o.status !== 'CANCELLED' && o.status !== 'Cancelled')
    .reduce((a, o) => a + Number(o.total || 0), 0)

  const comp = tr
    .filter(r => ['Confirmed', 'Approved', 'CONFIRMED', 'APPROVED'].includes(r.status))
    .reduce((a, r) => a + Number(r.amount || regAmount(r) || 0), 0)

  const n = st => to.filter(o => o.status === st || o.status === st.toUpperCase()).length

  const rows = [
    ...to.map(o => ({
      k: 'Order',
      ref: o.id,
      who: o.customer || 'Customer',
      detail: (o.items || []).map(i => `${i.name || 'Product'} \u00d7 ${i.q || 1}`).join(', ') || 'Order items',
      amt: o.status === 'CANCELLED' || o.status === 'Cancelled' ? '-' : money(o.total),
      status: o.status,
      order: o,
    })),
    ...tr.map(r => ({
      k: 'Competition',
      ref: r.no,
      who: r.applicant || '-',
      detail: r.name,
      amt: money(r.amount || regAmount(r) || 0),
      status: r.status,
    })),
    ...tb.map(b => ({
      k: 'New buyer',
      ref: '-',
      who: b.name,
      detail: [b.biz, b.email].filter(Boolean).join(' - ') || b.email,
      amt: '-',
      status: 'Registered',
    })),
  ]

  const col = {
    Order: 'bg-blue-100 text-blue-700',
    Competition: 'bg-purple-100 text-purple-700',
    'New buyer': 'bg-emerald-100 text-emerald-700',
  }

  return (
    <div id="today-report">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="text-sm font-semibold text-[#2a1245]">
          Activity Report for {range === 'today' ? 'Today' : range === 'yesterday' ? 'Yesterday' : range === 'week' ? 'Last 7 Days' : 'All Time'}
        </div>
        <select
          aria-label="Report period"
          value={range}
          onChange={e => setRange(e.target.value)}
          className="no-print rounded-lg border px-3 py-1.5 text-sm bg-white"
        >
          <option value="today">Today</option>
          <option value="yesterday">Yesterday</option>
          <option value="week">Last 7 days</option>
          <option value="all">All time</option>
        </select>
        <Btn type="button" variant="s" className="no-print" onClick={() => window.print()}>
          Print report
        </Btn>
      </div>

      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Chip
          l="Orders"
          v={to.length}
          sub={`${n('Pending')} pending, ${n('Delivered')} delivered, ${n('Cancelled')} cancelled`}
        />
        <Chip
          l="Money received"
          v={money(prod + comp)}
          sub={`Products ${money(prod)} + events ${money(comp)}`}
        />
        <Chip l="Event registrations" v={tr.length} sub={`${money(comp)} paid/confirmed`} />
        <Chip l="New accounts" v={tb.length} sub="Registered users" />
      </div>

      <Table
        empty="No recorded activity in this time period."
        head={['Type', 'Reference', 'Customer', 'Details', 'Amount', 'Status', '']}
        rows={rows.map((r, idx) => [
          <span key={`type-${idx}`} className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${col[r.k] || 'bg-gray-100 text-gray-700'}`}>
            {r.k}
          </span>,
          <span key={`ref-${idx}`} className="font-medium text-primary">{r.ref}</span>,
          r.who,
          <span key={`det-${idx}`} className="block max-w-[260px] truncate text-gray-600">{r.detail}</span>,
          <b key={`amt-${idx}`}>{r.amt}</b>,
          <Badge key={`st-${idx}`} s={r.status} />,
          r.order ? (
            <button
              key={`act-${idx}`}
              type="button"
              className="no-print font-medium text-primary hover:underline text-xs"
              onClick={() => onInvoice(r.order)}
            >
              View invoice
            </button>
          ) : (
            ''
          ),
        ])}
      />
    </div>
  )
}
