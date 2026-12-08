import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Btn, Card } from '../../components/ui'
import { InvoiceModal } from '../../components/Invoice'
import { OrderRazorpayCheckout } from '../payment/OrderRazorpayCheckout'
import { aed } from '../../utils/format'
import { resolveUploadUrl } from '../../api'
import { getMyOrdersApi } from '../../services/orderService'

const dateTime = value => {
  if (!value) return 'Date unavailable'
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? 'Date unavailable'
    : date.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    })
}

const statusBadge = status => {
  const s = String(status || '').toUpperCase()
  if (s === 'DELIVERED') {
    return 'bg-emerald-50 text-emerald-700 border-emerald-200'
  }
  if (s === 'CANCELLED' || s === 'FAILED') {
    return 'bg-rose-50 text-rose-700 border-rose-200'
  }
  if (s === 'SHIPPED' || s === 'OUT_FOR_DELIVERY') {
    return 'bg-blue-50 text-blue-700 border-blue-200'
  }
  return 'bg-amber-50 text-amber-800 border-amber-200'
}

const PAYMENT_WINDOW_MS = 15 * 60 * 1000

const isReplacementOrder = order =>
  String(order?.orderType || '').toUpperCase() === 'REPLACEMENT' ||
  String(order?.paymentMethod || '').toUpperCase() === 'REPLACEMENT'

const isCancelledOrder = order => {
  if (isReplacementOrder(order)) return false
  return String(order?.orderStatus || '').toUpperCase() === 'CANCELLED'
}

const getRemainingPaymentMinutes = order => {
  const method = String(order?.paymentMethod || '').toUpperCase()
  const paymentStatus = String(order?.paymentStatus || '').toUpperCase()
  const orderStatus = String(order?.orderStatus || '').toUpperCase()
  if (
    isReplacementOrder(order) ||
    (method !== 'RAZORPAY' && Number(order?.razorpayAmount || 0) <= 0) ||
    paymentStatus !== 'PENDING' ||
    ['CANCELLED', 'FAILED', 'DELIVERED', 'RETURNED'].includes(orderStatus)
  ) {
    return null
  }
  const placedMs = new Date(order?.placedAt || order?.createdAt || 0).getTime()
  if (!placedMs || Number.isNaN(placedMs)) return null
  const remainingMs = PAYMENT_WINDOW_MS - (Date.now() - placedMs)
  return remainingMs > 0 ? Math.ceil(remainingMs / 60000) : 0
}

const isFailedOrUnpaidOrder = order => {
  if (isReplacementOrder(order) || isCancelledOrder(order)) return false
  const orderStatus = String(order?.orderStatus || '').toUpperCase()
  const paymentStatus = String(order?.paymentStatus || '').toUpperCase()
  return (
    orderStatus === 'FAILED' ||
    paymentStatus === 'FAILED' ||
    getRemainingPaymentMinutes(order) !== null
  )
}

const ORDER_GROUPS = [
  ['ORDERS', 'Orders'],
  ['FAILED', 'Payment Pending / Failed'],
  ['REPLACEMENTS', 'Replacements'],
  ['CANCELLED', 'Cancelled'],
]

export function Orders() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [orders, setOrders] = useState([])
  const [activeGroup, setActiveGroup] = useState('ORDERS')
  const [page, setPage] = useState(0)
  const PAGE_SIZE = 8
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')

  // Invoice modal
  const [invoiceOrder, setInvoiceOrder] = useState(null)

  const requestedOrder = searchParams.get('order')

  const loadOrders = async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true)
    else setLoading(true)
    setError('')
    try {
      const response = await getMyOrdersApi({ page: 0, size: 100 })
      if (response && response.content) {
        setOrders(response.content)
      } else if (Array.isArray(response)) {
        setOrders(response)
      } else {
        setOrders([])
      }
    } catch (loadError) {
      setError(loadError.message || 'Unable to load your orders.')
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  useEffect(() => {
    loadOrders()
  }, [])

  const replacementOrders = orders.filter(isReplacementOrder)
  const cancelledOrders = orders.filter(isCancelledOrder)
  const failedOrUnpaidOrders = orders.filter(isFailedOrUnpaidOrder)
  const normalOrders = orders.filter(
    o => !isReplacementOrder(o) && !isCancelledOrder(o) && !isFailedOrUnpaidOrder(o),
  )

  const groupOrders =
    activeGroup === 'REPLACEMENTS'
      ? replacementOrders
      : activeGroup === 'FAILED'
        ? failedOrUnpaidOrders
        : activeGroup === 'CANCELLED'
          ? cancelledOrders
          : normalOrders

  const totalElements = groupOrders.length
  const totalPages = Math.max(1, Math.ceil(totalElements / PAGE_SIZE))
  const safePage = Math.min(page, totalPages - 1)
  const visibleOrders = groupOrders.slice(safePage * PAGE_SIZE, (safePage + 1) * PAGE_SIZE)

  // Navigate to dedicated order details page if ?order= is present
  useEffect(() => {
    if (requestedOrder) {
      navigate(`/account/orders/${encodeURIComponent(requestedOrder)}`, { replace: true })
    }
  }, [requestedOrder, navigate])

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-100 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#2a1245]">
            My Orders
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            {totalElements > 0
              ? `${totalElements} order${totalElements === 1 ? '' : 's'} placed`
              : 'Track, return, or buy items again'}
          </p>
        </div>
        <button
          type="button"
          disabled={refreshing || loading}
          onClick={() => loadOrders(true)}
          className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2 text-xs font-semibold text-gray-700 shadow-sm transition hover:bg-gray-50 disabled:opacity-50"
        >
          <svg
            viewBox="0 0 24 24"
            className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`}
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path d="M23 4v6h-6M1 20v-6h6" />
            <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
          </svg>
          {refreshing ? 'Refreshing…' : 'Refresh'}
        </button>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-gray-200 pb-3">
        {ORDER_GROUPS.map(([key, label]) => {
          const count =
            key === 'REPLACEMENTS'
              ? replacementOrders.length
              : key === 'FAILED'
                ? failedOrUnpaidOrders.length
                : key === 'CANCELLED'
                  ? cancelledOrders.length
                  : normalOrders.length
          const active = activeGroup === key
          return (
            <button
              key={key}
              type="button"
              onClick={() => {
                setActiveGroup(key)
                setPage(0)
              }}
              className={`inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-semibold transition ${active
                  ? 'bg-primary text-white shadow-sm'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
            >
              <span>{label}</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${active ? 'bg-white/20 text-white' : 'bg-white text-gray-600'
                  }`}
              >
                {count}
              </span>
            </button>
          )
        })}
      </div>

      {error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
          <button
            type="button"
            className="ml-2 font-semibold underline"
            onClick={() => loadOrders(true)}
          >
            Try again
          </button>
        </div>
      )}

      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map(n => (
            <div
              key={n}
              className="h-44 w-full animate-pulse rounded-2xl border border-gray-100 bg-gray-50"
            />
          ))}
        </div>
      ) : !visibleOrders.length ? (
        <Card className="rounded-3xl p-12 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-pink-50 text-primary">
            <svg
              viewBox="0 0 24 24"
              className="h-8 w-8"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
            >
              <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
              <line x1="3" y1="6" x2="21" y2="6" />
              <path d="M16 10a4 4 0 0 1-8 0" />
            </svg>
          </div>
          <p className="mt-4 text-lg font-bold text-gray-900">No orders found</p>
          <p className="mt-1 text-sm text-gray-500">
            You haven't placed any orders yet. Once placed, they will appear here.
          </p>
          <Btn to="/products" className="mt-6">
            Explore Products
          </Btn>
        </Card>
      ) : (
        <div className="space-y-5">
          {visibleOrders.map(order => {
            const items = Array.isArray(order.items) ? order.items : []
            const firstItem = items[0]
            const remainingCount = Math.max(0, items.length - 1)
            const totalQty = items.reduce(
              (sum, i) => sum + Number(i.quantity || 1),
              0,
            )
            const remainingMins = getRemainingPaymentMinutes(order)

            return (
              <div
                key={order.orderNumber}
                className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm transition hover:shadow-md"
              >
                {/* Amazon-style Card Header bar */}
                <div className="flex flex-wrap items-center justify-between gap-y-2 gap-x-6 border-b border-gray-200 bg-gray-50/80 px-5 py-3 text-xs text-gray-600 sm:px-6">
                  <div className="flex flex-wrap items-center gap-x-6 gap-y-1">
                    <div>
                      <span className="block text-[10px] uppercase font-bold text-gray-400">
                        Order Placed
                      </span>
                      <span className="font-medium text-gray-800">
                        {dateTime(order.placedAt || order.createdAt)}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[10px] uppercase font-bold text-gray-400">
                        Total
                      </span>
                      <span className="font-bold text-gray-900">
                        {aed(Number(order.totalAmount || 0))}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[10px] uppercase font-bold text-gray-400">
                        Ship To
                      </span>
                      <span className="font-medium text-gray-800 truncate max-w-[140px] block" title={order.shippingName}>
                        {order.shippingName || 'Customer'}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="text-[11px] font-mono font-semibold text-gray-500">
                      #{order.orderNumber}
                    </span>
                    {!isCancelledOrder(order) && !isFailedOrUnpaidOrder(order) && (
                      <button
                        type="button"
                        onClick={() => setInvoiceOrder(order)}
                        className="font-medium text-primary hover:underline text-xs"
                      >
                        Invoice
                      </button>
                    )}
                  </div>
                </div>

                {/* Amazon-style Card Body */}
                <div className="p-5 sm:p-6">
                  <div className="flex flex-col justify-between gap-5 md:flex-row md:items-center">
                    {/* Left: Product visual preview */}
                    <div className="flex items-start gap-4 min-w-0">
                      {/* Product Thumbnail / Stack */}
                      <div className="relative flex h-20 w-20 shrink-0 items-center justify-center rounded-xl border border-gray-200 bg-pink-50/20 overflow-hidden shadow-inner">
                        {firstItem?.imageUrl ? (
                          <img
                            src={resolveUploadUrl(firstItem.imageUrl)}
                            alt={firstItem.productName || 'Order item'}
                            className="h-full w-full object-cover"
                            onError={e => {
                              e.currentTarget.style.display = 'none'
                              e.currentTarget.nextElementSibling?.classList.remove('hidden')
                            }}
                          />
                        ) : null}
                        <svg
                          viewBox="0 0 24 24"
                          className={`h-10 w-10 text-primary/40 ${firstItem?.imageUrl ? 'hidden' : ''}`}
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.5"
                        >
                          <path d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                        </svg>

                        {remainingCount > 0 && (
                          <div className="absolute inset-0 flex items-center justify-center bg-black/40 text-white font-bold text-xs backdrop-blur-[1px]">
                            +{remainingCount} more
                          </div>
                        )}
                      </div>

                      {/* Product information */}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span
                            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${statusBadge(
                              remainingMins !== null ? 'PENDING' : order.orderStatus,
                            )}`}
                          >
                            {remainingMins !== null
                              ? 'AWAITING PAYMENT'
                              : String(order.orderStatus || 'PLACED').replaceAll('_', ' ')}
                          </span>
                          <span className="text-xs text-gray-400">
                            · {totalQty} item{totalQty === 1 ? '' : 's'}
                          </span>
                        </div>

                        <h3 className="mt-1 font-bold text-gray-900 line-clamp-1 text-sm sm:text-base">
                          {firstItem?.productName || 'Order Items'}
                        </h3>

                        <p className="mt-0.5 text-xs text-gray-500 line-clamp-1">
                          {items.length > 1
                            ? `${firstItem?.productName || 'Item'} + ${remainingCount} other product${remainingCount === 1 ? '' : 's'}`
                            : [...new Set([firstItem?.variantName, firstItem?.sizeLabel].map(v => v?.trim()).filter(Boolean))].join(' · ') || 'Standard variant'}
                        </p>

                        {remainingMins !== null && (
                          <p className={`mt-1 text-[11px] font-medium ${remainingMins > 0 ? 'text-amber-700' : 'text-rose-600'}`}>
                            {remainingMins > 0
                              ? `Payment pending — complete within ${remainingMins} min`
                              : '15-minute payment window expired'}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Right: Actions */}
                    <div className="flex shrink-0 flex-wrap items-center gap-2.5 md:flex-col md:items-end">
                      {remainingMins !== null && remainingMins > 0 && (
                        <OrderRazorpayCheckout
                          orderNumber={order.orderNumber}
                          customer={{
                            name: order.shippingName,
                            email: order.shippingEmail,
                            phone: order.shippingPhone,
                          }}
                          amount={Number(order.razorpayAmount || order.totalAmount || 0)}
                          onVerified={() => loadOrders(true)}
                        />
                      )}

                      {!isFailedOrUnpaidOrder(order) && (
                        <Link
                          to={`/account/orders/${encodeURIComponent(order.orderNumber)}`}
                          className="w-full sm:w-auto text-center rounded-xl bg-primary px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:opacity-90 active:scale-95"
                        >
                          View Order Details
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Pagination controls */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between border-t border-gray-100 pt-5 text-xs font-semibold">
          <p className="text-gray-500">
            Page {safePage + 1} of {totalPages}
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safePage === 0 || loading}
              onClick={() => setPage(p => Math.max(0, p - 1))}
              className="rounded-xl border border-gray-200 bg-white px-4 py-2 text-gray-700 shadow-sm transition hover:bg-gray-50 disabled:opacity-40"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages - 1 || loading}
              onClick={() => setPage(p => p + 1)}
              className="rounded-xl border border-gray-200 bg-white px-4 py-2 text-gray-700 shadow-sm transition hover:bg-gray-50 disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* Invoice Modal */}
      {invoiceOrder && (
        <InvoiceModal
          order={invoiceOrder}
          mode="buyer"
          onClose={() => setInvoiceOrder(null)}
        />
      )}
    </div>
  )
}
