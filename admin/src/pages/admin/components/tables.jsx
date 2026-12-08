import {Badge, Img} from '../../../components/ui'
import {OrderProducts, ATable as Table, match} from '../../../components/admin'
import {invoiceOf, money, productBilling, regAmount} from '../../../billing'
import {rs} from '../../../utils/format'
import {stockBadge} from './stockBadge'
export const OrderTable = ({list, sup, onInvoice, empty}) => (
  <Table
    empty={empty}
    head={[
      'Order ID',
      'Product',
      'Customer',
      'Mobile',
      'Date',
      'Amount',
      'Status',
      ...(sup ? ['Invoice'] : []),
    ]}
    rows={list.map(o => [
      <span className="font-medium">{o.id}</span>,
      <OrderProducts o={o} />,
      o.customer || 'Customer',
      o.phone || '-',
      o.date,
      money(o.total),
      <Badge s={o.status} />,
      ...(sup
        ? [
            <button
              type="button"
              className="font-medium text-primary hover:underline"
              onClick={() => onInvoice(o)}
            >
              View invoice
            </button>,
          ]
        : []),
    ])}
  />
)

export const ProductBillingTable = ({orders, gst, q = ''}) => {
  const rows = productBilling(orders, gst).filter(r => match(q, [r.name], [r.id]))
  const t = rows.reduce(
    (a, r) => ({u: a.u + r.units, s: a.s + r.sub, g: a.g + r.gst, t: a.t + r.total}),
    {u: 0, s: 0, g: 0, t: 0},
  )
  return (
    <Table
      empty="No billed products yet."
      head={['Product', 'Orders', 'Units sold', 'Amount', 'GST', 'Billed total']}
      rows={[
        ...rows.map(r => [
          <span className="flex items-center gap-3">
            <Img src={r.img} alt="" className="h-10 w-10 shrink-0" />
            <span className="font-medium">{r.name}</span>
          </span>,
          r.orders,
          r.units,
          money(r.sub),
          money(r.gst),
          <b>{money(r.total)}</b>,
        ]),
        ...(rows.length
          ? [
              [
                <b>Total</b>,
                '',
                <b>{t.u}</b>,
                <b>{money(t.s)}</b>,
                <b>{money(t.g)}</b>,
                <b className="text-primary">{money(t.t)}</b>,
              ],
            ]
          : []),
      ]}
    />
  )
}

export const InvoiceTable = ({orders, gst, q = '', onOpen}) => {
  const rows = orders
    .map(o => invoiceOf(o, gst))
    .filter(i => match(q, [i.order.customer], [i.no, i.order.id, i.order.phone]))
  return (
    <Table
      empty="No invoices match."
      head={['Invoice', 'Order', 'Customer', 'Date', 'Status', 'Amount (incl. GST)', '']}
      rows={rows.map(i => [
        <span className="font-medium">{i.no}</span>,
        i.order.id,
        i.order.customer || 'Customer',
        i.order.date,
        <Badge s={i.order.status} />,
        <span
          className={
            i.order.status === 'Cancelled' ? 'text-gray-400 line-through' : 'font-semibold'
          }
        >
          {money(i.total)}
        </span>,
        <button
          type="button"
          className="font-medium text-primary hover:underline"
          onClick={() => onOpen(i.order)}
        >
          View invoice
        </button>,
      ])}
    />
  )
}

export const productRows = l =>
  l.map(p => [
    <Img src={p.img} alt="" className="h-10 w-10" />,
    <span className="text-gray-500">#{p.id}</span>,
    <span className="font-medium">{p.name}</span>,
    p.cat,
    rs(p.price),
    p.stock,
    <Badge s={stockBadge(p)} />,
  ])

export const CompRegTable = ({list}) => (
  <Table
    empty="No registrations."
    head={[
      'Reg. no',
      'Applicant',
      'Mobile',
      'Type',
      'Event / Competition',
      'Registered on',
      'Fee',
      'Status',
    ]}
    rows={list.map(r => [
      <span className="font-medium">{r.no}</span>,
      r.applicant || '-',
      r.phone || '-',
      r.type,
      r.name,
      r.regDate || r.date,
      regAmount(r) ? money(regAmount(r)) : 'Free',
      <Badge s={r.status} />,
    ])}
  />
)

export const BuyerTable = ({list, orders}) => (
  <Table
    empty="No buyers have registered yet."
    head={['Buyer', 'Email', 'Mobile', 'Business', 'City', 'Registered on', 'Orders']}
    rows={list.map(b => [
      <span className="font-medium">{b.name}</span>,
      b.email,
      b.phone || '-',
      b.biz || '-',
      b.city || '-',
      b.date,
      orders.filter(o => o.email === b.email).length,
    ])}
  />
)
