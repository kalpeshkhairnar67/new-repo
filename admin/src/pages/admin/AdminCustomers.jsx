import {Badge, Card} from '../../components/ui'
import {PageHead, SearchBox, ATable as Table, match} from '../../components/admin'
import {money} from '../../billing'
import {useAuth} from '../../auth'
import {downloadCsv} from '../../utils/csv'
import {useState} from 'react'

// Customers = registered buyers (backend) + anybody who placed an order.
function buildCustomers(buyers, orders) {
  const map = new Map()
  const key = e => String(e || '').trim().toLowerCase()
  buyers.forEach(b => {
    map.set(key(b.email), {
      email: b.email,
      name: b.name,
      phone: b.phone,
      biz: b.biz,
      city: b.city,
      joined: b.date,
      orders: [],
    })
  })
  orders.forEach(o => {
    const k = key(o.email) || 'phone:' + (o.phone || o.customer)
    if (!map.has(k)) {
      map.set(k, {email: o.email || '', name: o.customer, phone: o.phone, biz: '', city: '', joined: '', orders: []})
    }
    map.get(k).orders.push(o)
  })
  return [...map.values()].map(c => {
    const billed = c.orders.filter(o => !['Cancelled', 'Returned'].includes(o.status))
    return {
      ...c,
      count: c.orders.length,
      spent: billed.reduce((a, o) => a + Number(o.total || 0), 0),
      last: c.orders.length ? c.orders[0].date : '',
    }
  })
}

export function AdminCustomers() {
  const {buyers, orders} = useAuth()
  const [q, setQ] = useState('')
  const [open, setOpen] = useState('')
  const all = buildCustomers(buyers, orders)
  const list = all
    .filter(c => match(q, [c.name, c.biz, c.city], [c.email, c.phone]))
    .sort((a, b) => b.spent - a.spent)
  const sel = all.find(c => (c.email || c.phone) === open)

  const exportCsv = () =>
    downloadCsv(`customers-${new Date().toISOString().slice(0, 10)}.csv`, [
      ['Name', 'Email', 'Mobile', 'Business', 'City', 'Joined', 'Orders', 'Total spent (not cancelled)', 'Last order'],
      ...list.map(c => [c.name, c.email, c.phone, c.biz, c.city, c.joined, c.count, c.spent, c.last]),
    ])

  return (
    <div>
      <PageHead icon="user" title="Customers" sub={`${all.length} customers`} />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <SearchBox
          className="max-w-xl flex-1"
          value={q}
          onChange={setQ}
          placeholder="Search by name, email, mobile or city..."
        />
        <button
          type="button"
          onClick={exportCsv}
          disabled={!list.length}
          className="rounded-lg border border-primary px-4 py-2 text-sm font-medium text-primary hover:bg-pink-50 disabled:opacity-40"
        >
          Export CSV ({list.length})
        </button>
      </div>
      <Card className="rounded-2xl p-4 shadow-sm">
        <Table
          empty="No customers yet."
          head={['Customer', 'Email', 'Mobile', 'City', 'Orders', 'Total spent', 'Last order', '']}
          rows={list.map(c => [
            <span className="font-medium">
              {c.name || '-'}
              {c.biz && <span className="block text-xs font-normal text-gray-500">{c.biz}</span>}
            </span>,
            c.email || '-',
            c.phone || '-',
            c.city || '-',
            c.count,
            money(c.spent),
            c.last || '-',
            c.count ? (
              <button
                type="button"
                className="font-medium text-primary hover:underline"
                onClick={() => setOpen(open === (c.email || c.phone) ? '' : c.email || c.phone)}
              >
                {open === (c.email || c.phone) ? 'Hide orders' : 'View orders'}
              </button>
            ) : (
              ''
            ),
          ])}
        />
      </Card>
      {sel && (
        <Card className="mt-4 rounded-2xl p-4 shadow-sm">
          <div className="mb-3 font-semibold">Orders of {sel.name || sel.email}</div>
          <Table
            head={['Order ID', 'Date', 'Amount', 'Status']}
            rows={sel.orders.map(o => [o.id, o.date, money(o.total), <Badge s={o.status} />])}
          />
        </Card>
      )}
    </div>
  )
}