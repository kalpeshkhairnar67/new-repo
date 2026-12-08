
import { Badge, Card } from '../../components/ui'
import { CardHead, Hint, useDashboard } from '../admin/components/DashboardBits'
import { KPI, LiveClock, OrderProducts, PageHead, ATable as Table } from '../../components/admin'
import { Link } from 'react-router-dom'
import { isLow, isOut, products } from '../../data'
import { revenueRows } from '../../billing'
import { rs } from '../../utils/format'
import { stockBadge } from '../admin/components/stockBadge'

// Super admin dashboard: only 5 cards. Click a card to see its details below.
// (Clicking "Orders" shows every status: all, pending, confirmed, packed, shipped, delivered ...)
export function SuperOverview() {
  const { c, sel, toggle, detail, invoice } = useDashboard(true)
  const { orders, admins, settings, regs } = c
  const out = products.filter(isOut),
    low = products.filter(isLow)
  const rev = revenueRows(orders, regs, settings.gst).reduce((a, r) => a + r.amount, 0)
  const todayStr = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
  const todayCount = orders.filter(o => o.date === todayStr).length
  const K = (k, icon, tone, value, label) => (
    <KPI
      key={k}
      icon={icon}
      tone={tone}
      value={value}
      label={label}
      active={sel === k}
      onClick={() => toggle(k)}
    />
  )
  return (
    <div>
      <PageHead
        icon="dashboard"
        title="Super Admin Dashboard"
        sub="Overview of the whole store."
        right={<LiveClock />}
      />
      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {K('revenue', 'rupee', 'green', rs(Math.round(rev)), 'Total revenue')}
        {K('today', 'trend', 'pink', todayCount, "Today's report")}
        {K('accounts', 'users', 'pink', admins.length, 'Admin accounts')}
        {K('products', 'box', 'blue', products.length, 'Products')}
        {K('regs', 'clipboard', 'purple', regs.length + c.buyers.length, 'Registrations')}
        {K('orders', 'cart', 'amber', orders.length, 'Orders')}
      </div>
      {detail || <Hint />}
      {!sel && (
        <div className="grid gap-5 lg:grid-cols-2">
          <Card className="rounded-2xl p-5 shadow-sm">
            <CardHead title="Stock alerts" />
            {!out.length && !low.length ? (
              <p className="py-6 text-center text-sm text-gray-500">All products are well stocked.</p>
            ) : (
              <Table
                head={['Product', 'Stock', 'Status', '']}
                rows={[...out, ...low].slice(0, 8).map(p => [
                  <span className="font-medium">{p.name}</span>,
                  p.stock,
                  <Badge s={stockBadge(p)} />,
                  <Link
                    className="font-medium text-primary hover:underline"
                    to={`/admin/products/${p.id}`}
                  >
                    Update
                  </Link>,
                ])}
              />
            )}
          </Card>
          <Card className="rounded-2xl p-5 shadow-sm">
            <CardHead title="Recent orders" to="/admin/orders" />
            <Table
              head={['Order', 'Product', 'Customer', 'Status']}
              rows={orders
                .slice(0, 5)
                .map(o => [
                  <span className="font-medium">{o.id}</span>,
                  <OrderProducts o={o} />,
                  o.customer || 'Customer',
                  <Badge s={o.status} />,
                ])}
            />
          </Card>
        </div>
      )}
      {invoice}
    </div>
  )
}