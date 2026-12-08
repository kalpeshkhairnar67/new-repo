import {Badge, Card} from '../../components/ui'
import {CardHead, Hint, useDashboard} from './components/DashboardBits'
import {KPI, LiveClock, OrderProducts, PageHead, ATable as Table} from '../../components/admin'
import {Link} from 'react-router-dom'
import {rs} from '../../utils/format'
import {stockBadge} from './components/stockBadge'
import {api} from '../../api'
import {useEffect, useState} from 'react'

export function AdminDashboard() {
  const {c, sel, toggle, detail, invoice} = useDashboard()
  const {orders} = c
  const [summary, setSummary] = useState(null)
  const [stockAlerts, setStockAlerts] = useState([])
  const [showFeeBreakdown, setShowFeeBreakdown] = useState(false)

  useEffect(() => {
    api('/api/admin/dashboard/summary').then(setSummary).catch(() => setSummary(null))
    api('/api/admin/products/stock-alerts').then(setStockAlerts).catch(() => setStockAlerts([]))
  }, [])

  const grossRev = summary ? Number(summary.total_revenue || 0) : 0
  const gatewayFees = summary ? Number(summary.gateway_fees || 0) : 0
  const netSettlement = summary ? Number(summary.net_revenue || 0) : 0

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
        title="Admin Dashboard"
        sub="Real-time insights and operational metrics."
        right={<LiveClock />}
      />

      <div className="mb-6 grid gap-3 grid-cols-2 sm:grid-cols-3 lg:grid-cols-5">
        {K('revenue', 'rupee', 'green', summary ? rs(Math.round(grossRev)) : '—', 'Total revenue')}
        {K('today', 'trend', 'pink', summary ? summary.orders_today : '—', "Today's report")}
        {K('products', 'box', 'blue', summary ? summary.products : '—', 'Products')}
        {K('orders', 'cart', 'pink', summary ? summary.orders : '—', 'Orders')}
        {K('regs', 'clipboard', 'blue', summary ? summary.registrations + (summary.buyers || 0) : '—', 'Registrations')}
      </div>

      {/* Razorpay Gateway Net Bank Settlement Breakdown */}
      {summary && (
        <div className="mb-6 rounded-2xl border border-pink-100 bg-pink-50/40 p-4 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-sm font-semibold text-[#2a1245]">
                Bank Settlement (Razorpay 2% + 18% GST)
              </div>
              <p className="mt-0.5 text-xs text-gray-600">
                Gross sales received vs actual net amount credited to bank account.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowFeeBreakdown(v => !v)}
              className="text-xs font-semibold text-primary hover:underline"
            >
              {showFeeBreakdown ? 'Hide Breakdown \u2191' : 'View Payout Breakdown \u2193'}
            </button>
          </div>

          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-gray-100 bg-white p-3 shadow-xs">
              <span className="text-[11px] font-medium text-gray-500 uppercase tracking-wider">Gross Total Revenue</span>
              <div className="mt-1 text-xl font-bold text-gray-900">{rs(Math.round(grossRev))}</div>
              <span className="text-[11px] text-gray-500">Orders + Competition payments</span>
            </div>

            <div className="rounded-xl border border-red-100 bg-white p-3 shadow-xs">
              <span className="text-[11px] font-medium text-red-600 uppercase tracking-wider">Est. Razorpay Deductions</span>
              <div className="mt-1 text-xl font-bold text-red-600">-{rs(Math.round(gatewayFees))}</div>
              <span className="text-[11px] text-red-600">2% transaction fee + 18% GST (2.36%)</span>
            </div>

            <div className="rounded-xl border border-emerald-100 bg-white p-3 shadow-xs">
              <span className="text-[11px] font-medium text-emerald-700 uppercase tracking-wider">Net Bank Payout</span>
              <div className="mt-1 text-xl font-bold text-emerald-600">{rs(Math.round(netSettlement))}</div>
              <span className="text-[11px] text-emerald-700 font-medium">Actual net bank settlement</span>
            </div>
          </div>

          {showFeeBreakdown && (
            <div className="mt-3 border-t border-pink-200/60 pt-3 text-xs text-gray-600 grid gap-2 sm:grid-cols-2">
              <div>
                <b>Online Payments:</b> Processed through Razorpay incur a flat 2.0% fee plus 18% GST on the fee (effective 2.36%).
              </div>
              <div>
                <b>Wallet Payments:</b> 100% credited with ₹0 gateway fee deduction.
              </div>
            </div>
          )}
        </div>
      )}

      {detail || <Hint />}

      {!sel && (
        <div className="grid gap-5 lg:grid-cols-2">
          <Card className="rounded-2xl p-5 shadow-sm">
            <CardHead title="Stock alerts" />
            {!stockAlerts.length ? (
              <p className="py-6 text-center text-sm text-gray-500">All products are well stocked.</p>
            ) : (
              <Table
                head={['Product', 'Stock', 'Status', '']}
                rows={stockAlerts.slice(0, 8).map(p => [
                  <span key={p.id} className="font-medium">{p.name}</span>,
                  p.stock,
                  <Badge key={`badge-${p.id}`} s={stockBadge(p)} />,
                  <Link
                    key={`link-${p.id}`}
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
            <CardHead title="Recent orders" />
            {!(orders && orders.length) ? (
              <p className="py-6 text-center text-sm text-gray-500">No orders placed yet.</p>
            ) : (
              <Table
                head={['Order', 'Product', 'Customer', 'Status']}
                rows={orders
                  .slice(0, 5)
                  .map(o => [
                    <span key={o.id} className="font-medium">{o.id}</span>,
                    <OrderProducts key={`prod-${o.id}`} o={o} />,
                    o.customer || 'Customer',
                    <Badge key={`status-${o.id}`} s={o.status} />,
                  ])}
              />
            )}
          </Card>
        </div>
      )}

      {invoice}
    </div>
  )
}
