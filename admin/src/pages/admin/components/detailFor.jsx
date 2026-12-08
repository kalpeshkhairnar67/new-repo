
import { Badge } from '../../../components/ui'
import { InvoiceTable, OrderTable, ProductBillingTable, productRows } from './tables'
import { ORDER_STATUS } from '../../../auth'
import { OrdersPanel } from './OrdersPanel'
import { RegistrationsPanel } from './RegistrationsPanel'
import { RevenuePanel } from './RevenuePanel'
import { ATable as Table } from '../../../components/admin'
import { TodayPanel } from './TodayPanel'
import { billedTotal, money } from '../../../billing'
import { rs } from '../../../utils/format'
// What each dashboard card shows in the table that opens below the cards
export function detailFor(k, c) {
  const { orders, products = [], sup, setInv, settings, full } = c
  const isOut = p => (p.stock ?? 0) <= 0
  const ord = (st, title) => {
    const l = orders.filter(o => !st || o.status === st)
    return {
      title,
      sub: `${l.length} order${l.length === 1 ? '' : 's'}`,
      node: (
        <OrderTable
          list={l}
          sup={sup}
          onInvoice={setInv}
          empty={`No ${st ? st.toLowerCase() + ' ' : ''}orders.`}
        />
      ),
    }
  }
  const prod = (l, title) => ({
    title,
    sub: `${l.length} product${l.length === 1 ? '' : 's'}`,
    node: (
      <Table
        empty="No products."
        head={['', 'ID', 'Product', 'Category', 'Price', 'Stock', 'Status']}
        rows={productRows(l)}
      />
    ),
  })
  if (k === 'orders')
    return {
      title: 'Orders',
      sub: `${orders.length} order${orders.length === 1 ? '' : 's'} - click a box to see only that status`,
      node: <OrdersPanel orders={orders} sup={sup} onInvoice={setInv} full={full} />,
    }
  if (k === 'all') return ord(null, 'All orders')
  if (ORDER_STATUS.includes(k)) return ord(k, `${k} orders`)
  if (k === 'products')
    return prod(
      [...products].sort((a, b) => b.id - a.id),
      'All products',
    )
  if (k === 'out') return prod(products.filter(isOut), 'Out of stock products')
  if (k === 'billing')
    return {
      title: 'Product-wise billing',
      sub: `Billed so far: ${money(billedTotal(orders, settings.gst))} incl. GST. Cancelled orders are not billed.`,
      node: <ProductBillingTable orders={orders} gst={settings.gst} />,
    }
  if (k === 'invoices')
    return {
      title: 'Invoices',
      sub: `${orders.length} invoices`,
      node: <InvoiceTable orders={orders} gst={settings.gst} onOpen={setInv} />,
    }
  if (k === 'reviews') {
    const l = Object.entries(c.reviews).flatMap(([pid, list]) =>
      list.filter(r => r.status === 'Pending').map(r => ({ ...r, pid: Number(pid) })),
    )
    return {
      title: 'Reviews waiting for approval',
      sub: `${l.length} pending`,
      node: (
        <Table
          empty="No reviews waiting for approval."
          head={['Product', 'Reviewer', 'Rating', 'Review', 'Date']}
          rows={l.map(r => [
            <span className="font-medium">
              {(products.find(x => x.id === r.pid) || {}).name || 'Product'}
            </span>,
            r.name,
            <span className="text-amber-500">{'\u2605'.repeat(r.rating)}</span>,
            <span>
              <b>{r.title}</b> {r.text}
            </span>,
            r.date,
          ])}
        />
      ),
    }
  }
  if (k === 'regs')
    return {
      title: 'Registrations',
      sub: 'Competition registrations and new buyers',
      node: <RegistrationsPanel regs={c.regs} buyers={c.buyers} />,
    }
  if (k === 'today')
    return {
      title: "Today's report",
      sub: 'Orders, money received, registrations and new buyers today',
      node: (
        <TodayPanel
          orders={orders}
          regs={c.regs}
          buyers={c.buyers}
          gst={settings.gst}
          onInvoice={setInv}
        />
      ),
    }
  if (k === 'revenue')
    return {
      title: 'Total revenue',
      sub: 'Product purchases and competition registrations',
      node: <RevenuePanel orders={orders} regs={c.regs} gst={settings.gst} onInvoice={setInv} />,
    }
  if (k === 'accounts') {
    const all = c.admins
    return {
      title: 'Admin accounts',
      sub: `${all.length} accounts`,
      node: (
        <Table
          head={['Name', 'Email', 'Mobile', 'Role', 'Status']}
          rows={all.map(a => [
            <span className="font-medium">{a.name}</span>,
            a.email,
            a.phone || '-',
            a.role === 'super' ? 'Super admin' : 'Admin',
            <Badge s={a.active === false ? 'Disabled' : 'Active'} />,
          ])}
        />
      ),
    }
  }
  if (k === 'topups') {
    const l = c.wallet.tx.filter(t => t.type === 'Add Money')
    return {
      title: 'Wallet top-ups',
      sub: `${l.length} top-ups`,
      node: (
        <Table
          empty="No top-ups yet."
          head={['Date', 'Buyer', 'Method', 'Amount', 'Status']}
          rows={l.map(t => [
            t.date,
            <span className="font-medium">{t.who || 'Buyer'}</span>,
            t.method,
            rs(t.amount),
            <Badge s={t.status} />,
          ])}
        />
      ),
    }
  }
  return null
}
