import {Card} from '../../components/ui'
import {InvoiceModal} from '../../components/Invoice'
import {InvoiceTable, ProductBillingTable} from '../admin/components/tables'
import {PageHead, SearchBox, Tabs} from '../../components/admin'
import {billedTotal, invoiceOf, money, productBilling} from '../../billing'
import {useAuth} from '../../auth'
import {useState} from 'react'
export function BillingPage() {
  const {orders, settings} = useAuth()
  const [tab, setTab] = useState('product')
  const [q, setQ] = useState('')
  const [inv, setInv] = useState(null)
  const billed = orders.filter(o => o.status !== 'Cancelled')
  const total = billedTotal(orders, settings.gst)
  const sub = billed.reduce((a, o) => a + invoiceOf(o, settings.gst).sub, 0)
  const stat = (l, v, s) => (
    <Card className="rounded-2xl p-5 shadow-sm">
      <div className="text-xs font-semibold text-gray-500">{l}</div>
      <div className="mt-1 text-2xl font-bold text-primary">{v}</div>
      {s && <div className="mt-0.5 text-xs text-gray-500">{s}</div>}
    </Card>
  )
  return (
    <div>
      <PageHead
        icon="receipt"
        title="Billing & invoices"
        sub="How much each product has been billed, and an invoice for every order."
      />
      <div className="mb-5 grid gap-4 sm:grid-cols-3">
        {stat('Total billed', money(total), 'Including GST, cancelled orders not counted')}
        {stat('GST in billed amount', money(total - sub), `${settings.gst}% GST`)}
        {stat('Invoices billed', billed.length, `${orders.length - billed.length} cancelled`)}
      </div>
      <Tabs
        value={tab}
        onChange={t => {
          setTab(t)
          setQ('')
        }}
        tabs={[
          ['product', 'By product', productBilling(orders, settings.gst).length],
          ['invoice', 'Invoices', orders.length],
        ]}
      />
      <SearchBox
        className="mb-4 max-w-xl"
        value={q}
        onChange={setQ}
        placeholder={
          tab === 'product'
            ? 'Search by product name...'
            : 'Search by customer, invoice or order no...'
        }
      />
      <Card className="rounded-2xl p-4 shadow-sm">
        {tab === 'product' ? (
          <ProductBillingTable orders={orders} gst={settings.gst} q={q} />
        ) : (
          <InvoiceTable orders={orders} gst={settings.gst} q={q} onOpen={setInv} />
        )}
      </Card>
      <Card className="mt-5 rounded-2xl p-5 text-sm shadow-sm">
        <div className="mb-2 font-semibold text-[#2a1245]">How GST is calculated (example)</div>
        <div className="grid gap-3 sm:grid-cols-4">
          {[
            ['Product price', '\u20b91,000'],
            [`GST (${settings.gst}%)`, money((1000 * settings.gst) / 100)],
            [
              'CGST + SGST',
              `${money((1000 * settings.gst) / 200)} + ${money((1000 * settings.gst) / 200)}`,
            ],
            ['Final bill', money(1000 * (1 + settings.gst / 100))],
          ].map(([l, v]) => (
            <div key={l} className="rounded-xl bg-pink-50 p-3">
              <div className="text-xs text-gray-500">{l}</div>
              <div className="mt-0.5 text-lg font-bold text-primary">{v}</div>
            </div>
          ))}
        </div>
        <p className="mt-3 text-xs leading-relaxed text-gray-600">
          GST = price &times; GST rate. Same state: CGST + SGST (half each). Different state: the
          full amount is IGST. Rates differ by product type, so confirm the correct rate with your
          CA before going live. If the business is registered in the UAE, VAT rules apply instead of
          GST.
        </p>
      </Card>
      {inv && <InvoiceModal mode="admin" order={inv} onClose={() => setInv(null)} />}
    </div>
  )
}
