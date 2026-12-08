import { Badge, Card } from '../../components/ui'
import { KPI, PageHead, ATable as Table } from '../../components/admin'
import { ORDER_STATUS, useAuth } from '../../auth'
import { money, regAmount, regCounts } from '../../billing'
import { products } from '../../data'
import { downloadCsv } from '../../utils/csv'
import { useState } from 'react'

const RANGES = [
  ['7', 'Last 7 days'],
  ['30', 'Last 30 days'],
  ['90', 'Last 90 days'],
  ['all', 'All time'],
]
const DAY = 86400000
const stamp = o => o.placedAt || Date.parse(o.date) || 0
const regStamp = r => Date.parse(r.regDate || r.date) || 0
const notSold = o => ['Cancelled', 'Returned'].includes(o.status)
const nameOf = id => {
  const p = products.find(x => x.id === id)
  return p ? p.name : `Product #${id}`
}
const itemsText = o => (o.items || []).map(i => `${nameOf(i.id)} × ${i.q}`).join(', ')
const dateOf = t => (t ? new Date(t).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '-')

export function AdminReports() {
  const { orders, regs = [], buyers = [] } = useAuth()
  const [range, setRange] = useState('30')
  const [sel, setSel] = useState('total')
  const from = range === 'all' ? 0 : Date.now() - Number(range) * DAY

  // ---- product orders ----
  const inRange = orders.filter(o => stamp(o) >= from)
  const sold = inRange.filter(o => !notSold(o))
  const notSoldList = inRange.filter(notSold)
  const productSales = sold.reduce((a, o) => a + Number(o.total || 0), 0)

  // ---- competition registrations + buyer registrations ----
  const compRegs = regs.filter(r => r.type === 'Competition' && (range === 'all' || regStamp(r) >= from))
  const paidRegs = compRegs.filter(regCounts)
  const compFees = paidRegs.reduce((a, r) => a + regAmount(r), 0)
  const buyerRegs = buyers.filter(
    b => range === 'all' || !Date.parse(b.date) || Date.parse(b.date) >= from,
  )
  const totalSales = productSales + compFees

  // ---- rows used by the detail tables and the CSV ----
  const saleRows = [
    ...sold.map(o => ({
      type: 'Product order',
      ref: o.id,
      who: o.customer || 'Customer',
      detail: itemsText(o),
      ts: stamp(o),
      amount: Number(o.total || 0),
      status: o.status,
    })),
    ...paidRegs.map(r => ({
      type: 'Competition fee',
      ref: r.no,
      who: r.applicant || '-',
      detail: r.name,
      ts: regStamp(r),
      amount: regAmount(r),
      status: r.status,
    })),
  ].sort((a, b) => b.ts - a.ts)

  const regRows = [
    ...compRegs.map(r => ({
      type: 'Competition',
      ref: r.no || '-',
      who: r.applicant || '-',
      phone: r.phone || '-',
      detail: r.name,
      date: r.regDate || r.date || '-',
      fee: regAmount(r),
      status: r.status,
    })),
    ...buyerRegs.map(b => ({
      type: 'Buyer',
      ref: '-',
      who: b.name,
      phone: b.phone || '-',
      detail: b.biz || b.email || '-',
      date: b.date || '-',
      fee: 0,
      status: 'Active',
    })),
  ]

  // ---- best-selling products ----
  const byProduct = new Map()
  sold.forEach(o =>
    (o.items || []).forEach(i => {
      const r = byProduct.get(i.id) || { id: i.id, qty: 0, amount: 0 }
      r.qty += i.q
      r.amount += Number(i.price || 0) * i.q
      byProduct.set(i.id, r)
    }),
  )
  const unitsSold = sold.reduce((a, o) => a + (o.items || []).reduce((x, i) => x + Number(i.q || 0), 0), 0)
  const top = [...byProduct.values()].sort((a, b) => b.qty - a.qty).slice(0, 10)

  // ---- competitions: registrations and fees per competition ----
  const byComp = new Map()
  compRegs.forEach(r => {
    const c = byComp.get(r.name) || { name: r.name, regs: 0, paid: 0, fees: 0 }
    c.regs += 1
    if (regCounts(r)) {
      c.paid += 1
      c.fees += regAmount(r)
    }
    byComp.set(r.name, c)
  })
  const comps = [...byComp.values()].sort((a, b) => b.regs - a.regs)

  const byStatus = ORDER_STATUS.map(s => [s, inRange.filter(o => o.status === s).length])
  const label = RANGES.find(r => r[0] === range)[1]
  const today = new Date().toISOString().slice(0, 10)
  const btn =
    'rounded-lg border border-primary px-4 py-2 text-sm font-medium text-primary hover:bg-pink-50 disabled:opacity-40'
  const toggle = k => setSel(s => (s === k ? '' : k))

  const orderTable = list => (
    <Table
      empty="Nothing in this period."
      head={['Order ID', 'Product', 'Customer', 'Date', 'Amount', 'Status']}
      rows={list.map(o => [
        <span className="font-medium">{o.id}</span>,
        <span className="block max-w-[260px] text-gray-600">{itemsText(o)}</span>,
        o.customer || 'Customer',
        o.date,
        money(o.total),
        <Badge s={o.status} />,
      ])}
    />
  )

  const detail = {
    total: [
      'Total sales',
      `${saleRows.length} payments - product orders and competition fees`,
      <Table
        empty="No sales in this period."
        head={['Type', 'Reference', 'Customer', 'Details', 'Date', 'Amount', 'Status']}
        rows={saleRows.map(r => [
          r.type,
          <span className="font-medium">{r.ref}</span>,
          r.who,
          <span className="block max-w-[260px] text-gray-600">{r.detail}</span>,
          dateOf(r.ts),
          <b>{money(r.amount)}</b>,
          <Badge s={r.status} />,
        ])}
      />,
    ],
    fees: [
      'Competition fees',
      `${paidRegs.length} paid registration${paidRegs.length === 1 ? '' : 's'}`,
      <Table
        empty="No competition fees in this period."
        head={['Reg no', 'Name', 'Competition', 'Date', 'Fee', 'Status']}
        rows={paidRegs.map(r => [
          <span className="font-medium">{r.no}</span>,
          r.applicant || '-',
          r.name,
          r.regDate || r.date || '-',
          <b>{money(regAmount(r))}</b>,
          <Badge s={r.status} />,
        ])}
      />,
    ],
    orders: ['Orders', `${inRange.length} order${inRange.length === 1 ? '' : 's'}`, orderTable(inRange)],
    regs: [
      'Competition registrations',
      `${compRegs.length} registration${compRegs.length === 1 ? '' : 's'}`,
      <Table
        empty="No registrations in this period."
        head={['Type', 'Reg no', 'Name', 'Mobile', 'Competition / business', 'Date', 'Fee', 'Status']}
        rows={regRows.filter(r => r.type === 'Competition').map(r => [
          <span
            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${r.type === 'Competition' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'}`}
          >
            {r.type}
          </span>,
          r.ref,
          r.who,
          r.phone,
          r.detail,
          r.date,
          r.fee ? money(r.fee) : '-',
          <Badge s={r.status} />,
        ])}
      />,
    ],
    buyers: [
      'Buyers',
      `${buyerRegs.length} new buyer${buyerRegs.length === 1 ? '' : 's'} in this period`,
      <Table
        empty="No new buyers in this period."
        head={['Name', 'Email', 'Mobile', 'Business', 'Joined']}
        rows={buyerRegs.map(b => [
          <span className="font-medium">{b.name}</span>,
          b.email || '-',
          b.phone || '-',
          b.biz || '-',
          b.date || '-',
        ])}
      />,
    ],
    purchases: [
      'Purchases',
      `${unitsSold} unit${unitsSold === 1 ? '' : 's'} sold across ${top.length} product${top.length === 1 ? '' : 's'}`,
      <Table
        empty="No purchases in this period."
        head={['Product', 'Units sold', 'Amount (before GST)']}
        rows={[...byProduct.values()]
          .sort((a, b) => b.qty - a.qty)
          .map(r => [nameOf(r.id), r.qty, money(r.amount)])}
      />,
    ],
    cancel: [
      'Cancelled / returned',
      `${notSoldList.length} order${notSoldList.length === 1 ? '' : 's'}`,
      orderTable(notSoldList),
    ],
  }[sel]

  return (
    <div>
      <PageHead
        icon="trend"
        title="Reports"
        sub={`${label} - product orders and competition fees. Cancelled and returned orders are not counted as sales`}
      />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <select
          aria-label="Report period"
          value={range}
          onChange={e => setRange(e.target.value)}
          className="rounded-lg border px-3 py-2 text-sm"
        >
          {RANGES.map(([k, l]) => (
            <option key={k} value={k}>
              {l}
            </option>
          ))}
        </select>
        <button
          type="button"
          disabled={!inRange.length}
          onClick={() =>
            downloadCsv(`orders-${range}-${today}.csv`, [
              ['Order ID', 'Date', 'Customer', 'Amount', 'Status'],
              ...inRange.map(o => [o.id, o.date, o.customer, o.total, o.status]),
            ])
          }
          className={btn}
        >
          Export orders CSV
        </button>
        <button
          type="button"
          disabled={!regRows.length}
          onClick={() =>
            downloadCsv(`registrations-${range}-${today}.csv`, [
              ['Type', 'Reg No', 'Name', 'Mobile', 'Competition / business', 'Date', 'Fee', 'Status'],
              ...regRows.map(r => [r.type, r.ref, r.who, r.phone, r.detail, r.date, r.fee, r.status]),
            ])
          }
          className={btn}
        >
          Export registrations CSV
        </button>
        <button
          type="button"
          disabled={!top.length}
          onClick={() =>
            downloadCsv(`best-sellers-${range}-${today}.csv`, [
              ['Product', 'Units sold', 'Amount (before GST)'],
              ...top.map(r => [nameOf(r.id), r.qty, r.amount]),
            ])
          }
          className={btn}
        >
          Export best sellers CSV
        </button>
      </div>

      <div className="mb-2 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <KPI icon="rupee" tone="green" value={money(totalSales)} label="Money received" active={sel === 'total'} onClick={() => toggle('total')} />
        <KPI icon="cart" tone="pink" value={inRange.length} label="Orders received" active={sel === 'orders'} onClick={() => toggle('orders')} />
        <KPI icon="box" tone="amber" value={unitsSold} label="Purchases (units)" active={sel === 'purchases'} onClick={() => toggle('purchases')} />
        <KPI icon="trophy" tone="purple" value={compRegs.length} label="Competition regs" active={sel === 'regs'} onClick={() => toggle('regs')} />
        <KPI icon="users" tone="blue" value={buyerRegs.length} label="Buyers" active={sel === 'buyers'} onClick={() => toggle('buyers')} />
        <KPI icon="trend" tone="red" value={notSoldList.length} label="Cancelled / returned" active={sel === 'cancel'} onClick={() => toggle('cancel')} />
      </div>
      <p className="mb-5 text-center text-xs text-gray-500">Click a card to see its details below.</p>

      {detail && (
        <Card className="mb-5 rounded-2xl p-5 shadow-sm">
          <div className="mb-3 flex items-start justify-between gap-3">
            <div>
              <div className="font-semibold text-[#2a1245]">{detail[0]}</div>
              <div className="text-xs text-gray-500">{detail[1]}</div>
            </div>
            <button type="button" aria-label="Close" onClick={() => setSel('')} className="text-xl leading-none text-gray-400 hover:text-gray-700">
              &times;
            </button>
          </div>
          {detail[2]}
        </Card>
      )}

      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="rounded-2xl p-4 shadow-sm">
          <div className="mb-3 font-semibold">Best-selling products</div>
          <Table
            empty="No sales in this period."
            head={['Product', 'Units', 'Amount']}
            rows={top.map(r => [nameOf(r.id), r.qty, money(r.amount)])}
          />
        </Card>
        <Card className="rounded-2xl p-4 shadow-sm">
          <div className="mb-3 font-semibold">Orders by status</div>
          <Table head={['Status', 'Orders']} rows={byStatus.map(([s, n]) => [s, n])} />
        </Card>
        <Card className="rounded-2xl p-4 shadow-sm lg:col-span-2">
          <div className="mb-3 font-semibold">Competitions</div>
          <Table
            empty="No competition registrations in this period."
            head={['Competition', 'Registrations', 'Paid / confirmed', 'Fees received']}
            rows={comps.map(c => [c.name, c.regs, c.paid, money(c.fees)])}
          />
        </Card>
      </div>
    </div>
  )
}