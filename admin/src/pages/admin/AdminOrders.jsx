import { Badge, Card } from '../../components/ui'
import { InvoiceModal } from '../../components/Invoice'
import { ORDER_STATUS, useAuth } from '../../auth'
import {
  OrderProducts,
  PageHead,
  Pagination,
  SearchBox,
  ATable as Table,
  Tabs,
  match,
} from '../../components/admin'
import { billedTotal, money } from '../../billing'
import { rs } from '../../utils/format'
import { downloadCsv } from '../../utils/csv'
import { useSearchParams } from 'react-router-dom'
import { useState, useEffect, useCallback } from 'react'
import { getAdminOrdersPagedApi } from '../../services/orderService'

const PAGE = 15
const when = at => (at ? new Date(at).toLocaleString('en-IN') : '')

const itemsText = o =>
  (o.items || [])
    .map(i => `${i.name || i.productName || `Product #${i.id}`}${i.size && i.size !== 'Standard' ? ` (${i.size})` : ''} x ${i.q || i.quantity || 1}`)
    .join('; ')

const inp = 'w-full rounded-lg border px-3 py-2 text-sm'

function Row({ k, children }) {
  return (
    <div className="flex gap-3 py-1 text-sm">
      <div className="w-28 shrink-0 text-gray-500">{k}</div>
      <div className="min-w-0 flex-1 break-words">{children || '-'}</div>
    </div>
  )
}

function OrderDetail({ o, onClose, onInvoice }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"
        onClick={e => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">
            Order {o.id} <Badge s={o.status} />
          </h2>
          <button type="button" onClick={onClose} className="text-2xl leading-none text-gray-400 hover:text-gray-700">
            &times;
          </button>
        </div>

        <div className="mb-4 rounded-xl border p-3">
          <Row k="Customer">{o.customer}</Row>
          <Row k="Mobile">{o.phone}</Row>
          <Row k="Email">{o.email}</Row>
          <Row k="Address">{o.address}</Row>
          <Row k="Date">{o.date}</Row>
          <Row k="Payment">
            {o.paid ? 'Paid' : 'Pending'} {o.method ? `via ${o.method}` : ''} {o.ref ? `(ref ${o.ref})` : ''}
          </Row>
          <Row k="Fulfilment">{o.raw?.fulfilmentStatus || 'NOT_STARTED'}</Row>
          <Row k="Total">{money(o.total)}</Row>
        </div>

        <div className="mb-4">
          <div className="mb-2 text-sm font-semibold">Ordered Products</div>
          <OrderProducts o={o} />
        </div>

        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => onInvoice(o)} className="rounded-lg border px-4 py-2 text-sm font-medium hover:bg-gray-50">
            View invoice
          </button>
          <button type="button" onClick={onClose} className="rounded-lg border px-4 py-2 text-sm hover:bg-gray-50">
            Close
          </button>
        </div>
      </div>
    </div>
  )
}

export function AdminOrders({ embedded = false }) {
  const { user, settings, notify } = useAuth()
  const sup = user?.role === 'super'
  const [sp, setSp] = useSearchParams()
  const tab = sp.get('status') || 'All'
  const [q, setQ] = useState('')
  const [page, setPage] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [totalElements, setTotalElements] = useState(0)
  const [inv, setInv] = useState(null)
  const [openId, setOpenId] = useState('')
  const [backendOrders, setBackendOrders] = useState([])
  const [loading, setLoading] = useState(false)

  const fetchOrders = useCallback(async () => {
    setLoading(true)
    try {
      const data = await getAdminOrdersPagedApi({
        orderStatus: tab === 'All' ? null : tab,
        q,
        page,
      })
      const rows = Array.isArray(data?.content) ? data.content : (Array.isArray(data) ? data : [])
      setTotalPages(data?.totalPages || 1)
      setTotalElements(data?.totalElements ?? rows.length)
      // Map OrderResponse into UI structure expected by Admin
      const mapped = rows.map(o => {
        const addrParts = [
          o.shippingAddressLine1,
          o.shippingAddressLine2,
          o.shippingLandmark,
          o.shippingCity,
          o.shippingState,
          o.shippingPostalCode,
        ].filter(Boolean)

        return {
          id: o.orderNumber,
          customer: o.shippingName || 'Customer',
          phone: o.shippingPhone || '-',
          email: o.shippingEmail || '-',
          address: addrParts.join(', ') || 'Address not provided',
          date: o.placedAt ? new Date(o.placedAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '-',
          total: Number(o.totalAmount || 0),
          status: o.orderStatus || 'PENDING',
          paid: o.paymentStatus === 'PAID',
          method: o.paymentMethod || 'ONLINE',
          ref: o.razorpayPaymentId || o.razorpayOrderId || '-',
          cancellationReason: o.cancellationReason || '',
          items: (o.items || []).map(i => ({
            id: i.productId,
            name: i.productName,
            q: i.quantity,
            price: Number(i.unitPrice || 0),
            size: i.sizeLabel || i.variantName || 'Standard',
            lineTotal: Number(i.lineTotal || 0),
          })),
          raw: o,
        }
      })
      setBackendOrders(mapped)
    } catch {
      setBackendOrders([])
      setTotalPages(1)
      setTotalElements(0)
    } finally {
      setLoading(false)
    }
  }, [tab, q, page])

  useEffect(() => {
    fetchOrders()
  }, [fetchOrders])

  const list = backendOrders
  const shown = backendOrders
  const open = backendOrders.find(o => o.id === openId)

  const handleStatusChange = async (orderNumber, fulfilmentStatus, note = '') => {
    try {
      if (fulfilmentStatus === 'CANCELLED') {
        await updateOrderStatusApi(orderNumber, 'CANCELLED', note)
        await updateFulfilmentStatusApi(orderNumber, 'CANCELLED', note).catch(() => {})
      } else {
        await updateFulfilmentStatusApi(orderNumber, fulfilmentStatus, note)
      }
      notify?.(`Order ${orderNumber} fulfilment updated to ${fulfilmentStatus}`)
      fetchOrders()
    } catch (e) {
      notify?.(e.message || 'Could not update fulfilment status')
      throw e
    }
  }

  const exportCsv = () =>
    downloadCsv(`orders-${new Date().toISOString().slice(0, 10)}.csv`, [
      ['Order ID', 'Date', 'Customer', 'Mobile', 'Email', 'Address', 'Products', 'Amount', 'Payment', 'Status'],
      ...list.map(o => [
        o.id,
        o.date,
        o.customer,
        o.phone,
        o.email,
        o.address,
        itemsText(o),
        o.total,
        o.method ? `${o.paid ? 'Paid' : 'Unpaid'} - ${o.method}` : '',
        o.status,
      ]),
    ])

  return (
    <div>
      {!embedded && (
        <PageHead
          icon="cart"
          title="Orders"
          sub={
            `${backendOrders.length} orders total` +
            (sup
              ? ` - billed ${rs(Math.round(billedTotal(backendOrders, settings?.gst || 18)))} incl. GST`
              : '')
          }
        />
      )}

      <Tabs
        value={tab}
        onChange={t => {
          setPage(0)
          setSp(prev => {
            const next = new URLSearchParams(prev)
            if (t === 'All') next.delete('status')
            else next.set('status', t)
            return next
          })
        }}
        tabs={['All', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED'].map(k => [
          k,
          k,
          backendOrders.filter(o => k === 'All' || o.status === k).length,
        ])}
      />

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <SearchBox
          className="max-w-xl flex-1"
          value={q}
          onChange={v => {
            setPage(0)
            setQ(v)
          }}
          placeholder="Search by customer, product, mobile or order no..."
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
        {loading ? (
          <div className="py-12 text-center text-sm text-gray-500">Loading orders from backend...</div>
        ) : (
          <Table
            empty="No orders match."
            head={['Order ID', 'Product', 'Customer', 'Mobile', 'Date', 'Amount', 'Status', 'Details']}
            rows={shown.map(o => [
              <span key={o.id} className="font-medium text-primary">{o.id}</span>,
              <OrderProducts key={`prod-${o.id}`} o={o} compact />,
              o.customer || 'Customer',
              o.phone || '-',
              o.date,
              money(o.total),
              <Badge key={`badge-${o.id}`} s={o.status} />,
              <button
                key={`btn-${o.id}`}
                type="button"
                className="font-medium text-primary hover:underline"
                onClick={() => setOpenId(o.id)}
              >
                Details
              </button>,
            ])}
          />
        )}

        <Pagination
          page={page}
          totalPages={totalPages}
          totalElements={totalElements}
          onPageChange={setPage}
          disabled={loading}
        />


      </Card>

      {open && (
        <OrderDetail
          key={open.id}
          o={open}
          onClose={() => setOpenId('')}
          onInvoice={o => {
            setOpenId('')
            setInv(o)
          }}
        />
      )}

      {inv && <InvoiceModal mode="admin" order={inv} onClose={() => setInv(null)} />}
    </div>
  )
}
