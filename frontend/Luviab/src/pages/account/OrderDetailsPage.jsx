import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { InvoiceModal } from '../../components/Invoice'
import { aed } from '../../utils/format'
import { resolveUploadUrl } from '../../api'
import { Track } from './Track'
import {
  createCancellationRequestApi,
  createReturnRequestApi,
  getMyOrderApi,
  getOrderCancellationRequestsApi,
  getOrderReturnRequestsApi,
} from '../../services/orderService'

const dateTime = value => {
  if (!value) return '—'
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? '—'
    : date.toLocaleString('en-IN', {
        dateStyle: 'medium',
        timeStyle: 'short',
      })
}

const formatCustomerReturnNote = note => {
  const text = String(note || '').trim()
  if (!text) return ''
  if (/^Support ticket\s+[A-Z0-9-]+\s+exception\b/i.test(text)) {
    const colonIdx = text.indexOf(':')
    return colonIdx !== -1 ? text.slice(colonIdx + 1).trim() : ''
  }
  return text
}

const statusStyle = status => {
  const s = String(status || '').toUpperCase()
  if (s === 'DELIVERED' || s === 'PAID' || s === 'REFUNDED' || s === 'COMPLETED') {
    return 'bg-emerald-50 text-emerald-700 border-emerald-200'
  }
  if (s === 'CANCELLED' || s === 'FAILED' || s === 'REJECTED') {
    return 'bg-rose-50 text-rose-700 border-rose-200'
  }
  if (s === 'SHIPPED' || s === 'OUT_FOR_DELIVERY' || s === 'RETURNED') {
    return 'bg-blue-50 text-blue-700 border-blue-200'
  }
  return 'bg-amber-50 text-amber-800 border-amber-200'
}

const REASON_OPTIONS = [
  ['CHANGED_MIND', 'Changed my mind'],
  ['ORDERED_BY_MISTAKE', 'Ordered by mistake'],
  ['DELIVERY_DELAY', 'Expected delivery is too late'],
  ['ADDRESS_CHANGE', 'Need to change shipping address'],
  ['FOUND_BETTER_PRICE', 'Found a better price elsewhere'],
  ['OTHER', 'Other'],
]

const RETURN_REASON_OPTIONS = [
  ['DAMAGED_IN_TRANSIT', 'Damaged in transit'],
  ['DEFECTIVE_PRODUCT', 'Defective or not working'],
  ['WRONG_ITEM', 'Wrong item or shade delivered'],
  ['EXPIRED_OR_USED', 'Product looks used or expired'],
  ['MISSING_PARTS', 'Missing items or accessories'],
  ['OTHER', 'Other'],
]

const CONDITION_OPTIONS = [
  ['SEALED', 'Sealed / Unopened'],
  ['OPENED', 'Opened'],
  ['USED', 'Used'],
  ['DAMAGED', 'Damaged'],
]

export function OrderDetailsPage() {
  const { orderNumber } = useParams()
  const [order, setOrder] = useState(null)
  const [cancellations, setCancellations] = useState([])
  const [returns, setReturns] = useState([])
  const [historyTab, setHistoryTab] = useState('RETURN')

  useEffect(() => {
    const hasReturns = returns.some(req =>
      (req.items || []).some(i => i.resolutionType === 'REFUND'),
    )
    const hasReplacements = returns.some(req =>
      (req.items || []).some(i => i.resolutionType === 'REPLACEMENT'),
    )
    if (!hasReturns && hasReplacements) {
      setHistoryTab('REPLACEMENT')
    } else if (hasReturns) {
      setHistoryTab('RETURN')
    }
  }, [returns])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [invoiceOpen, setInvoiceOpen] = useState(false)

  // Return / Replace form state
  const [showReturnForm, setShowReturnForm] = useState(false)
  const [showProductPickerModal, setShowProductPickerModal] = useState(false)
  const [returnItems, setReturnItems] = useState({})
  const [returnNote, setReturnNote] = useState('')
  const [refundToWallet, setRefundToWallet] = useState(false)
  const [submittingReturn, setSubmittingReturn] = useState(false)
  const [returnError, setReturnError] = useState('')
  const [returnSuccess, setReturnSuccess] = useState('')

  // Cancellation form state
  const [showCancelForm, setShowCancelForm] = useState(false)
  const [cancellationType, setCancellationType] = useState('FULL')
  const [reasonCode, setReasonCode] = useState('CHANGED_MIND')
  const [customerReason, setCustomerReason] = useState('')
  const [selectedItems, setSelectedItems] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [cancelError, setCancelError] = useState('')
  const [cancelSuccess, setCancelSuccess] = useState('')

  const loadData = useCallback(async () => {
    if (!orderNumber) return
    setLoading(true)
    setError('')
    try {
      const [orderData, cancelList, returnList] = await Promise.all([
        getMyOrderApi(orderNumber),
        getOrderCancellationRequestsApi(orderNumber).catch(() => []),
        getOrderReturnRequestsApi(orderNumber).catch(() => []),
      ])
      setOrder(orderData)
      setCancellations(Array.isArray(cancelList) ? cancelList : [])
      setReturns(Array.isArray(returnList) ? returnList : [])

      const itemMap = {}
      const retMap = {}
      for (const item of orderData?.items || []) {
        itemMap[item.id] = {
          selected: true,
          quantity: item.quantity,
        }
        const defaultRes = item.returnable ? 'REFUND' : 'REPLACEMENT'
        retMap[item.id] = {
          selected: Boolean(item.returnable || item.replaceable),
          quantity: item.quantity,
          resolutionType: defaultRes,
          reasonCode: 'DAMAGED_IN_TRANSIT',
          conditionAtRequest: 'OPENED',
          customerDescription: '',
        }
      }
      setSelectedItems(itemMap)
      setReturnItems(retMap)
    } catch (err) {
      setError(err.message || 'Unable to load order details.')
    } finally {
      setLoading(false)
    }
  }, [orderNumber])

  useEffect(() => {
    loadData()
  }, [loadData])

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-48 animate-pulse rounded-xl bg-gray-100" />
        <div className="h-44 animate-pulse rounded-2xl bg-gray-100" />
        <div className="h-44 animate-pulse rounded-2xl bg-gray-100" />
      </div>
    )
  }

  if (error || !order) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">
        <p className="font-semibold">{error || 'Order not found.'}</p>
        <Link
          to="/account/orders"
          className="mt-3 inline-block font-semibold text-primary underline"
        >
          Back to My Orders
        </Link>
      </div>
    )
  }

  const items = Array.isArray(order.items) ? order.items : []
  const orderStatus = String(order.orderStatus || '').toUpperCase()
  const fulfilmentStatus = String(order.fulfilmentStatus || 'NOT_STARTED').toUpperCase()

  const isDispatched =
    ['SHIPPED', 'OUT_FOR_DELIVERY'].includes(orderStatus) ||
    [
      'PICKED_UP',
      'DISPATCHED',
      'IN_TRANSIT',
      'OUT_FOR_DELIVERY',
      'DELIVERED',
      'RTO_REQUESTED',
      'RTO_IN_TRANSIT',
      'RTO_RECEIVED',
      'RTO_DELIVERED',
    ].includes(fulfilmentStatus)
  const isClosed = ['DELIVERED', 'CANCELLED', 'RETURNED', 'FAILED'].includes(orderStatus)
  const hasActiveFullCancellation = cancellations.some(
    req =>
      String(req.cancellationType || '').toUpperCase() === 'FULL' &&
      !['REJECTED', 'FAILED', 'CANCELLED'].includes(String(req.status || '').toUpperCase()),
  )
  const hasActiveCancellation = cancellations.some(
    req => !['REJECTED', 'FAILED', 'CANCELLED'].includes(String(req.status || '').toUpperCase()),
  )
  const cancellationAlreadyRequested =
    hasActiveFullCancellation || (items.length <= 1 && hasActiveCancellation)
  const isInstantCancelEligible =
    !isClosed &&
    !isDispatched &&
    !cancellationAlreadyRequested &&
    ['PLACED', 'CONFIRMED', 'PENDING_PAYMENT', 'PENDING'].includes(orderStatus) &&
    fulfilmentStatus === 'NOT_STARTED'
  const canRequestCancellation = !isClosed && !isDispatched && !cancellationAlreadyRequested && !isInstantCancelEligible

  const isWithinWindow = (deliveredAt, windowDays) => {
    if (!deliveredAt || !windowDays || windowDays <= 0) return false
    const d = new Date(deliveredAt)
    if (Number.isNaN(d.getTime())) return false
    d.setDate(d.getDate() + Number(windowDays))
    return new Date() <= d
  }

  const isReplacementOrder =
    String(order.orderType || '').toUpperCase() === 'REPLACEMENT' ||
    String(order.paymentMethod || '').toUpperCase() === 'REPLACEMENT'

  const delivered = orderStatus === 'DELIVERED' && !isReplacementOrder
  const alreadyRequestedQty = orderItemId =>
    returns
      .filter(r => !['REJECTED', 'CANCELLED', 'FAILED'].includes(String(r.status || '').toUpperCase()))
      .flatMap(r => r.items || [])
      .filter(i => i.orderItemId === orderItemId && !['REJECTED', 'CANCELLED'].includes(String(i.status || '').toUpperCase()))
      .reduce((sum, i) => sum + Number(i.requestedQuantity || 0), 0)

  const remainingReturnQty = item =>
    Math.max(0, Number(item.quantity || 0) - alreadyRequestedQty(item.id))

  const canRefundItem = item =>
    delivered &&
    remainingReturnQty(item) > 0 &&
    Boolean(item.returnable) &&
    isWithinWindow(order.deliveredAt, item.returnWindowDays)
  const canReplaceItem = item =>
    delivered &&
    remainingReturnQty(item) > 0 &&
    Boolean(item.replaceable) &&
    isWithinWindow(order.deliveredAt, item.replacementWindowDays) &&
    (item.availableStock == null || Number(item.availableStock) > 0)

  const isReplacementOutOfStock = item =>
    delivered &&
    remainingReturnQty(item) > 0 &&
    Boolean(item.replaceable) &&
    isWithinWindow(order.deliveredAt, item.replacementWindowDays) &&
    item.availableStock != null &&
    Number(item.availableStock) <= 0

  const eligibleReturnItems = items.filter(i => canRefundItem(i) || canReplaceItem(i))
  const anyRefundEligible = items.some(canRefundItem)
  const anyReplaceEligible = items.some(canReplaceItem)

  const returnButtonLabel =
    anyRefundEligible && anyReplaceEligible
      ? 'Return / Replace'
      : anyRefundEligible
        ? 'Return for Refund'
        : 'Request Replacement'

  const handleSubmitReturn = async e => {
    e.preventDefault()
    setReturnError('')
    setReturnSuccess('')

    const chosen = eligibleReturnItems
      .filter(item => returnItems[item.id]?.selected)
      .map(item => {
        const cur = returnItems[item.id] || {}
        const allowRefund = canRefundItem(item)
        const allowReplace = canReplaceItem(item)
        let resolution = cur.resolutionType || (allowRefund ? 'REFUND' : 'REPLACEMENT')
        if (resolution === 'REFUND' && !allowRefund) resolution = 'REPLACEMENT'
        if (resolution === 'REPLACEMENT' && !allowReplace) resolution = 'REFUND'

        return {
          orderItemId: item.id,
          quantity: Number(cur.quantity || item.quantity),
          resolutionType: resolution,
          reasonCode: cur.reasonCode || 'DAMAGED_IN_TRANSIT',
          conditionAtRequest: cur.conditionAtRequest || 'OPENED',
          customerDescription: cur.customerDescription || '',
          refundDestination:
            String(order.paymentMethod || '').toUpperCase() === 'WALLET' || refundToWallet
              ? 'WALLET'
              : 'ORIGINAL_SOURCE',
        }
      })

    if (!chosen.length) {
      setReturnError('Select at least one eligible item to return or replace.')
      return
    }

    setSubmittingReturn(true)
    try {
      await createReturnRequestApi(order.orderNumber, {
        items: chosen,
        customerNote: returnNote.trim() || null,
        idempotencyKey: crypto.randomUUID(),
      })
      setShowReturnForm(false)
      setReturnNote('')
      setRefundToWallet(false)
      setReturnSuccess('Your return / replacement request has been submitted.')
      await loadData()
    } catch (err) {
      setReturnError(err.message || 'Unable to submit return request.')
    } finally {
      setSubmittingReturn(false)
    }
  }

  const address = [
    order.shippingAddressLine1,
    order.shippingAddressLine2,
    order.shippingLandmark,
    order.shippingCity,
    order.shippingState,
    order.shippingPostalCode,
    order.shippingCountry,
  ].filter(Boolean)

  const handleSubmitCancellation = async e => {
    e.preventDefault()
    setCancelError('')
    setCancelSuccess('')

    const typeToSend = isInstantCancelEligible || items.length <= 1 ? 'FULL' : cancellationType
    let itemsPayload = []
    if (typeToSend === 'PARTIAL') {
      itemsPayload = items
        .filter(item => selectedItems[item.id]?.selected)
        .map(item => ({
          orderItemId: item.id,
          quantity: Number(selectedItems[item.id]?.quantity || item.quantity),
        }))
      if (!itemsPayload.length) {
        setCancelError('Select at least one item for partial cancellation.')
        return
      }
    }

    setSubmitting(true)
    try {
      await createCancellationRequestApi(order.orderNumber, {
        cancellationType: typeToSend,
        reasonCode,
        customerReason: customerReason.trim() || REASON_OPTIONS.find(([c]) => c === reasonCode)?.[1] || 'Cancelled by customer',
        idempotencyKey: crypto.randomUUID(),
        items: itemsPayload,
      })
      setShowCancelForm(false)
      setCustomerReason('')
      setCancelSuccess(
        isInstantCancelEligible
          ? 'Your order has been cancelled and any eligible refund has been initiated.'
          : 'Your cancellation request has been submitted for admin review.',
      )
      await loadData()
    } catch (err) {
      setCancelError(err.message || 'Unable to process cancellation.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-100 pb-5">
        <div>
          <Link
            to="/account/orders"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
          >
            &larr; Back to My Orders
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-[#2a1245]">
              Order #{order.orderNumber}
            </h1>
            <span
              className={`inline-flex rounded-full border px-3 py-0.5 text-xs font-bold ${statusStyle(
                (String(order.paymentMethod || '').toUpperCase() === 'RAZORPAY' || Number(order.razorpayAmount || 0) > 0) &&
                String(order.paymentStatus || '').toUpperCase() === 'PENDING' &&
                !['CANCELLED', 'FAILED', 'DELIVERED', 'RETURNED'].includes(orderStatus)
                  ? 'PENDING'
                  : order.orderStatus,
              )}`}
            >
              {(String(order.paymentMethod || '').toUpperCase() === 'RAZORPAY' || Number(order.razorpayAmount || 0) > 0) &&
              String(order.paymentStatus || '').toUpperCase() === 'PENDING' &&
              !['CANCELLED', 'FAILED', 'DELIVERED', 'RETURNED'].includes(orderStatus)
                ? 'AWAITING PAYMENT'
                : String(order.orderStatus || 'PLACED').replaceAll('_', ' ')}
            </span>
          </div>
          <p className="mt-1 text-xs text-gray-500">
            Placed on {dateTime(order.placedAt || order.createdAt)}
          </p>
        </div>
      </div>

      {cancelSuccess && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-800">
          {cancelSuccess}
        </div>
      )}

      {/* Section 1: Order Items */}
      <section className="rounded-2xl border border-gray-200 bg-white p-5 sm:p-6 shadow-sm">
        <h2 className="mb-4 text-base font-bold text-[#2a1245]">
          Order Items ({items.length})
        </h2>
        <div className="max-h-[420px] overflow-y-auto divide-y divide-gray-100 rounded-xl border border-gray-100">
          {items.map(item => (
            <div key={item.id} className="flex flex-wrap items-center justify-between gap-4 p-4">
              <div className="flex items-center gap-4 min-w-0">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-gray-100 bg-gray-50">
                  {item.imageUrl ? (
                    <img
                      src={resolveUploadUrl(item.imageUrl)}
                      alt={item.productName || 'Product'}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <svg viewBox="0 0 24 24" className="h-7 w-7 text-gray-400" fill="none" stroke="currentColor" strokeWidth="1.5">
                      <path d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                    </svg>
                  )}
                </div>
                <div className="min-w-0">
                  <Link
                    to={item.productId ? `/products/${item.productId}` : '/products'}
                    className="font-semibold text-gray-900 hover:text-primary hover:underline"
                  >
                    {item.productName || 'Product'}
                  </Link>
                  <p className="mt-0.5 text-xs text-gray-500">
                    {[...new Set([item.variantName, item.sizeLabel].map(v => v?.trim()).filter(Boolean))].join(' · ') || 'Standard'} · Qty: {item.quantity}
                  </p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-sm font-bold text-gray-900">
                  {aed(Number(item.lineTotal || 0))}
                </p>
                <p className="text-xs text-gray-400">
                  {aed(Number(item.unitPrice || 0))} each
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Section 2: Delivery Tracking */}
      <section className="rounded-2xl border border-pink-100 bg-pink-50/30 p-5 sm:p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-[#2a1245]">Delivery Tracking</h2>
          </div>
          {order.trackingNumber && (
            <div className="rounded-xl border border-pink-200 bg-white px-3 py-1.5 text-xs">
              <span className="text-gray-500">Tracking #:</span>{' '}
              <span className="font-semibold text-gray-900">{order.trackingNumber}</span>
              {order.courierProviderName ? ` (${order.courierProviderName})` : ''}
            </div>
          )}
        </div>

        <Track
          status={
            (String(order.paymentMethod || '').toUpperCase() === 'RAZORPAY' || Number(order.razorpayAmount || 0) > 0) &&
            String(order.paymentStatus || '').toUpperCase() === 'PENDING' &&
            !['CANCELLED', 'FAILED', 'DELIVERED', 'RETURNED'].includes(orderStatus)
              ? 'AWAITING_PAYMENT'
              : order.orderStatus
          }
        />

        <div className="mt-5 grid gap-3 border-t border-pink-100 pt-4 text-xs text-gray-600 sm:grid-cols-4">
          <div>
            <span className="block text-gray-400">Placed</span>
            <span className="font-medium text-gray-800">{dateTime(order.placedAt || order.createdAt)}</span>
          </div>
          <div>
            <span className="block text-gray-400">Shipped</span>
            <span className="font-medium text-gray-800">{dateTime(order.shippedAt)}</span>
          </div>
          <div>
            <span className="block text-gray-400">Delivered</span>
            <span className="font-medium text-gray-800">{dateTime(order.deliveredAt)}</span>
          </div>
          <div>
            <span className="block text-gray-400">Cancelled</span>
            <span className="font-medium text-gray-800">{dateTime(order.cancelledAt)}</span>
          </div>
        </div>
      </section>

      {/* Section 3: Order Details, Payment Info & Invoice */}
      <section className="rounded-2xl border border-gray-200 bg-white p-5 sm:p-6 shadow-sm space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-bold text-[#2a1245]">
            Order Details & Payment Information
          </h2>
          <button
            type="button"
            onClick={() => setInvoiceOpen(true)}
            className="rounded-xl border border-pink-200 bg-pink-50/50 px-3.5 py-2 text-xs font-semibold text-[#2a1245] hover:bg-pink-50 transition"
          >
            View / Print Invoice
          </button>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-gray-100 bg-gray-50/60 p-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-gray-400">
              Shipping Address
            </h3>
            <p className="mt-2 text-sm font-semibold text-gray-900">
              {order.shippingName || 'Recipient'}
            </p>
            <p className="mt-1 text-xs leading-5 text-gray-600">
              {address.length ? address.join(', ') : 'Address unavailable'}
            </p>
            {order.shippingPhone && (
              <p className="mt-2 text-xs text-gray-500">
                <span className="font-medium text-gray-700">Phone:</span> {order.shippingPhone}
              </p>
            )}
          </div>

          <div className="rounded-xl border border-gray-100 bg-gray-50/60 p-4 space-y-2 text-xs">
            <h3 className="text-xs font-bold uppercase tracking-wider text-gray-400">
              Payment & Summary
            </h3>
            {isReplacementOrder ? (
              <div className="rounded-lg border border-blue-100 bg-blue-50/60 p-3 text-xs text-blue-900 space-y-1">
                <p className="font-semibold">Replacement Order</p>
                <p className="text-blue-700">
                  No additional payment is required for this replacement. {order.customerNote || ''}
                </p>
              </div>
            ) : (
              <>
                <div className="flex justify-between">
                  <span className="text-gray-500">Payment Method</span>
                  <span className="font-semibold text-gray-800">{order.paymentMethod || '—'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Payment Status</span>
                  <span className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-bold ${statusStyle(order.paymentStatus)}`}>
                    {order.paymentStatus || 'PENDING'}
                  </span>
                </div>
                {Number(order.walletAmountUsed) > 0 && (
                  <div className="flex justify-between">
                    <span className="text-gray-500">Wallet Used</span>
                    <span className="font-medium">{aed(Number(order.walletAmountUsed))}</span>
                  </div>
                )}
                {Number(order.razorpayAmount) > 0 && (
                  <div className="flex justify-between">
                    <span className="text-gray-500">Paid Online (Razorpay)</span>
                    <span className="font-medium">{aed(Number(order.razorpayAmount))}</span>
                  </div>
                )}
                <div className="flex justify-between border-t border-gray-200 pt-2">
                  <span className="text-gray-500">Items Subtotal</span>
                  <span>{aed(Number(order.subtotal || 0))}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Shipping</span>
                  <span>{Number(order.shippingCharge) > 0 ? aed(Number(order.shippingCharge)) : 'Free'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Tax (GST)</span>
                  <span>{aed(Number(order.taxAmount || 0))}</span>
                </div>
                <div className="flex justify-between border-t border-gray-200 pt-2 text-sm font-bold text-gray-900">
                  <span>Order Total</span>
                  <span>{aed(Number(order.totalAmount || 0))}</span>
                </div>
              </>
            )}
          </div>
        </div>
      </section>

      {/* Section 4: Cancellation / Request Cancellation */}
      <section className="rounded-2xl border border-gray-200 bg-white p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-[#2a1245]">
              Order Cancellation
            </h2>
            <p className="mt-0.5 text-xs text-gray-500">
              {orderStatus === 'CANCELLED'
                ? 'This order has been cancelled.'
                : isDispatched && !isClosed
                  ? 'This order has already been dispatched. Please refuse delivery at your doorstep or request a return after delivery.'
                  : cancellationAlreadyRequested
                    ? 'A cancellation request is already in progress for this order.'
                    : isInstantCancelEligible
                      ? 'This order has not been packed or shipped yet. You can cancel it immediately.'
                      : canRequestCancellation
                        ? 'This order is currently being packed. Submit a cancellation hold request for warehouse review.'
                        : 'Cancellation is not available for this order.'}
            </p>
          </div>

          {(isInstantCancelEligible || canRequestCancellation) && (
            <button
              type="button"
              onClick={() => setShowCancelForm(true)}
              className="rounded-xl bg-rose-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-rose-700 transition"
            >
              {isInstantCancelEligible ? 'Cancel Order' : 'Request Cancellation'}
            </button>
          )}
        </div>

        {order.cancellationReason && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
            <span className="font-semibold">Cancellation reason:</span> {order.cancellationReason}
          </div>
        )}

        {showCancelForm && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
            onClick={() => !submitting && setShowCancelForm(false)}
          >
            <div
              className="flex max-h-[85vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
              onClick={e => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
                <h3 className="text-base font-bold text-[#2a1245]">
                  {isInstantCancelEligible ? 'Confirm Instant Cancellation' : 'Request Order Cancellation'}
                </h3>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => setShowCancelForm(false)}
                  className="rounded-lg p-1 text-xl leading-none text-gray-400 hover:bg-gray-100 hover:text-gray-700 disabled:opacity-40"
                >
                  &times;
                </button>
              </div>

              <form onSubmit={handleSubmitCancellation} className="flex-1 overflow-y-auto p-5 space-y-4">

              {canRequestCancellation && items.length > 1 && (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-gray-700">
                    Cancellation Type
                  </label>
                  <select
                    value={cancellationType}
                    onChange={e => setCancellationType(e.target.value)}
                    className="w-full rounded-xl border border-gray-200 bg-white p-2.5 text-xs outline-none focus:border-rose-400"
                  >
                    <option value="FULL">Full Order</option>
                    <option value="PARTIAL">Selected Items (Partial)</option>
                  </select>
                </div>
              )}

              {canRequestCancellation && items.length > 1 && cancellationType === 'PARTIAL' && (
              <div className="space-y-2">
                <p className="text-xs font-semibold text-gray-700">Select items to cancel</p>
                {items.map(item => {
                  const cur = selectedItems[item.id] || {}
                  return (
                    <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-white p-3 text-xs">
                      <label className="flex items-center gap-2 font-medium">
                        <input
                          type="checkbox"
                          checked={Boolean(cur.selected)}
                          onChange={e =>
                            setSelectedItems(p => ({
                              ...p,
                              [item.id]: { ...p[item.id], selected: e.target.checked },
                            }))
                          }
                        />
                        {item.productName} (Max {item.quantity})
                      </label>
                      {cur.selected && (
                        <input
                          type="number"
                          min={1}
                          max={item.quantity}
                          value={cur.quantity ?? item.quantity}
                          onChange={e =>
                            setSelectedItems(p => ({
                              ...p,
                              [item.id]: { ...p[item.id], quantity: e.target.value },
                            }))
                          }
                          className="w-20 rounded-lg border px-2 py-1 text-xs"
                        />
                      )}
                    </div>
                  )
                })}
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs font-semibold text-gray-700">
                Reason *
              </label>
              <select
                value={reasonCode}
                onChange={e => setReasonCode(e.target.value)}
                className="w-full rounded-xl border border-gray-200 bg-white p-2.5 text-xs outline-none focus:border-rose-400"
              >
                {REASON_OPTIONS.map(([code, label]) => (
                  <option key={code} value={code}>{label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-gray-700">
                Additional Details (optional)
              </label>
              <textarea
                rows={3}
                value={customerReason}
                onChange={e => setCustomerReason(e.target.value)}
                placeholder="Tell us why you want to cancel..."
                className="w-full rounded-xl border border-gray-200 bg-white p-2.5 text-xs outline-none focus:border-rose-400"
              />
            </div>

            {cancelError && (
              <p className="text-xs font-medium text-rose-700">{cancelError}</p>
            )}

                <div className="flex flex-wrap justify-end gap-2 border-t border-gray-100 pt-4">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => setShowCancelForm(false)}
                    className="rounded-xl border border-gray-200 bg-white px-4 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="rounded-xl bg-rose-600 px-5 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
                  >
                    {submitting
                      ? 'Submitting...'
                      : isInstantCancelEligible
                        ? 'Confirm Cancellation'
                        : 'Submit Cancellation Request'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {cancellations.length > 0 && (
          <div className="space-y-2 pt-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-gray-400">
              Cancellation History
            </h3>
            {cancellations.map(req => (
              <div key={req.id} className="rounded-xl border border-gray-100 bg-gray-50/70 p-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-gray-900">
                    Request #{req.id} · {req.cancellationType} ({req.requestStage})
                  </span>
                  <span className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-bold ${statusStyle(req.status)}`}>
                    {String(req.status).replaceAll('_', ' ')}
                  </span>
                </div>
                <p className="mt-1 text-gray-600">
                  Reason: {req.customerReason || req.reasonCode} · Requested: {dateTime(req.requestedAt)}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Section 5: Return / Replacement (Delivered Orders) */}
      {delivered && (
        <section className="rounded-2xl border border-gray-200 bg-white p-5 sm:p-6 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-[#2a1245]">
                Returns &amp; Replacements
              </h2>
              <p className="mt-0.5 text-xs text-gray-500">
                {eligibleReturnItems.length > 0
                  ? 'Select eligible items from this order to request a return or replacement.'
                  : returns.length > 0
                    ? 'All eligible items in this order already have a return or replacement request.'
                    : 'No items in this order are currently eligible for return or replacement.'}
              </p>
            </div>

            {eligibleReturnItems.length > 0 && !showReturnForm && (
              <button
                type="button"
                onClick={() => setShowReturnForm(true)}
                className="rounded-xl bg-primary px-4 py-2.5 text-xs font-semibold text-white shadow-sm hover:opacity-90 transition"
              >
                {returnButtonLabel}
              </button>
            )}
          </div>

          {returnSuccess && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-800">
              {returnSuccess}
            </div>
          )}

          {showReturnForm && (
            <div
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
              role="dialog"
              aria-modal="true"
              onClick={() => setShowReturnForm(false)}
            >
              <div
                className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
                onClick={e => e.stopPropagation()}
              >
                <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4">
                  <div>
                    <h3 className="text-base font-bold text-[#2a1245]">{returnButtonLabel}</h3>
                    <p className="text-xs text-gray-500">Order #{order.orderNumber}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowReturnForm(false)}
                    className="rounded-lg p-1.5 text-xl leading-none text-gray-400 hover:bg-gray-100 hover:text-gray-700"
                  >
                    &times;
                  </button>
                </div>

                <form onSubmit={handleSubmitReturn} className="flex-1 overflow-y-auto p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-pink-100 bg-pink-50/40 p-3">
                    <div className="text-xs">
                      <span className="font-semibold text-[#2a1245]">
                        {eligibleReturnItems.filter(i => returnItems[i.id]?.selected).length} of {eligibleReturnItems.length} eligible product(s) selected
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowProductPickerModal(true)}
                      className="rounded-xl border border-primary bg-white px-3.5 py-2 text-xs font-semibold text-primary hover:bg-pink-50 transition"
                    >
                      Select Products
                    </button>
                  </div>

                  {eligibleReturnItems.filter(i => returnItems[i.id]?.selected).length === 0 ? (
                    <div className="rounded-xl border border-dashed border-gray-200 p-6 text-center text-xs text-gray-500">
                      No products selected. Click <strong>Select Products</strong> above to choose items.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {eligibleReturnItems
                        .filter(item => returnItems[item.id]?.selected)
                        .map(item => {
                          const cur = returnItems[item.id] || {}
                          const allowRefund = canRefundItem(item)
                          const allowReplace = canReplaceItem(item)

                          return (
                            <div key={item.id} className="rounded-xl border border-gray-200 bg-white p-3.5 text-xs space-y-3">
                              <div className="flex items-center justify-between gap-3">
                                <div className="flex items-center gap-3 min-w-0">
                                  <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-gray-100 bg-gray-50">
                                    {item.imageUrl ? (
                                      <img
                                        src={resolveUploadUrl(item.imageUrl)}
                                        alt={item.productName || 'Product'}
                                        className="h-full w-full object-cover"
                                      />
                                    ) : (
                                      <svg viewBox="0 0 24 24" className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" strokeWidth="1.5">
                                        <path d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                                      </svg>
                                    )}
                                  </div>
                                  <div className="min-w-0">
                                    <p className="truncate font-semibold text-gray-900">{item.productName}</p>
                                    <p className="text-[11px] text-gray-500">
                                      {[...new Set([item.variantName, item.sizeLabel].map(v => v?.trim()).filter(Boolean))].join(' · ') || 'Standard'} · Max {remainingReturnQty(item)}
                                    </p>
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setReturnItems(p => ({
                                      ...p,
                                      [item.id]: { ...p[item.id], selected: false },
                                    }))
                                  }
                                  className="text-[11px] font-semibold text-rose-600 hover:underline"
                                >
                                  Remove
                                </button>
                              </div>

                              <div className="grid gap-2 sm:grid-cols-4">
                                <label className="block">
                                  <span className="mb-1 block text-[11px] font-medium text-gray-600">Quantity</span>
                                  <input
                                    type="number"
                                    min={1}
                                    max={remainingReturnQty(item)}
                                    value={Math.min(Number(cur.quantity ?? remainingReturnQty(item)), remainingReturnQty(item))}
                                    onChange={e =>
                                      setReturnItems(p => ({
                                        ...p,
                                        [item.id]: { ...p[item.id], quantity: e.target.value },
                                      }))
                                    }
                                    className="w-full rounded-lg border px-2.5 py-1.5 text-xs"
                                  />
                                </label>

                                <label className="block">
                                  <span className="mb-1 block text-[11px] font-medium text-gray-600">Resolution</span>
                                  <select
                                    value={cur.resolutionType || (allowRefund ? 'REFUND' : 'REPLACEMENT')}
                                    onChange={e =>
                                      setReturnItems(p => ({
                                        ...p,
                                        [item.id]: { ...p[item.id], resolutionType: e.target.value },
                                      }))
                                    }
                                    className="w-full rounded-lg border bg-white px-2.5 py-1.5 text-xs"
                                  >
                                    {allowRefund && <option value="REFUND">Return</option>}
                                    {allowReplace && <option value="REPLACEMENT">Replacement</option>}
                                  </select>
                                  {isReplacementOutOfStock(item) && (
                                    <p className="mt-1 text-[11px] font-medium text-amber-700">
                                      Replacement unavailable (Out of stock){allowRefund ? ' — Refund available' : ''}
                                    </p>
                                  )}
                                </label>

                                <label className="block">
                                  <span className="mb-1 block text-[11px] font-medium text-gray-600">Reason</span>
                                  <select
                                    value={cur.reasonCode || 'DAMAGED_IN_TRANSIT'}
                                    onChange={e =>
                                      setReturnItems(p => ({
                                        ...p,
                                        [item.id]: { ...p[item.id], reasonCode: e.target.value },
                                      }))
                                    }
                                    className="w-full rounded-lg border bg-white px-2.5 py-1.5 text-xs"
                                  >
                                    {RETURN_REASON_OPTIONS.map(([c, l]) => (
                                      <option key={c} value={c}>{l}</option>
                                    ))}
                                  </select>
                                </label>

                                <label className="block">
                                  <span className="mb-1 block text-[11px] font-medium text-gray-600">Package Condition</span>
                                  <select
                                    value={cur.conditionAtRequest || 'OPENED'}
                                    onChange={e =>
                                      setReturnItems(p => ({
                                        ...p,
                                        [item.id]: { ...p[item.id], conditionAtRequest: e.target.value },
                                      }))
                                    }
                                    className="w-full rounded-lg border bg-white px-2.5 py-1.5 text-xs"
                                  >
                                    {CONDITION_OPTIONS.map(([c, l]) => (
                                      <option key={c} value={c}>{l}</option>
                                    ))}
                                  </select>
                                </label>

                                <label className="block sm:col-span-4">
                                  <span className="mb-1 block text-[11px] font-medium text-gray-600">Item Details (optional)</span>
                                  <input
                                    value={cur.customerDescription || ''}
                                    onChange={e =>
                                      setReturnItems(p => ({
                                        ...p,
                                        [item.id]: { ...p[item.id], customerDescription: e.target.value },
                                      }))
                                    }
                                    placeholder="Describe the issue..."
                                    className="w-full rounded-lg border px-2.5 py-1.5 text-xs"
                                  />
                                </label>
                              </div>
                            </div>
                          )
                        })}
                    </div>
                  )}

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-gray-700">
                      Additional Note (optional)
                    </label>
                    <textarea
                      rows={2}
                      value={returnNote}
                      onChange={e => setReturnNote(e.target.value)}
                      placeholder="Any pickup or issue notes..."
                      className="w-full rounded-xl border border-gray-200 bg-white p-2.5 text-xs outline-none focus:border-primary"
                    />
                  </div>

                  {String(order.paymentMethod || '').toUpperCase() === 'WALLET' ? (
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5 text-xs text-emerald-800">
                      Paid via Wallet — after admin approval, any eligible refund is credited to your Luviab Wallet.
                    </div>
                  ) : (Number(order.razorpayAmount || 0) > 0 ||
                    ['RAZORPAY', 'ONLINE'].includes(String(order.paymentMethod || '').toUpperCase())) ? (
                    <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-purple-200 bg-purple-50/50 px-3.5 py-3 text-xs">
                      <input
                        type="checkbox"
                        checked={refundToWallet}
                        onChange={e => setRefundToWallet(e.target.checked)}
                        className="mt-0.5 h-4 w-4 rounded border-gray-300 text-primary"
                      />
                      <div>
                        <span className="font-semibold text-[#2a1245]">
                          Need amount immediately? Select Credit to Wallet
                        </span>
                        <p className="mt-0.5 text-[11px] text-gray-600">
                          If refund is issued (or replacement is out of stock), credit goes instantly to your Luviab Wallet. Leave unchecked to refund to your original payment method.
                        </p>
                      </div>
                    </label>
                  ) : null}

                  {returnError && (
                    <p className="text-xs font-medium text-rose-700">{returnError}</p>
                  )}

                  <div className="flex flex-wrap justify-end gap-2 border-t border-gray-100 pt-4">
                    <button
                      type="button"
                      onClick={() => setShowReturnForm(false)}
                      className="rounded-xl border border-gray-200 bg-white px-4 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={submittingReturn}
                      className="rounded-xl bg-primary px-5 py-2 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50"
                    >
                      {submittingReturn ? 'Submitting...' : 'Submit Request'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {showProductPickerModal && (
            <div
              className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
              role="dialog"
              aria-modal="true"
              onClick={() => setShowProductPickerModal(false)}
            >
              <div
                className="flex max-h-[80vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
                onClick={e => e.stopPropagation()}
              >
                <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
                  <h4 className="text-sm font-bold text-[#2a1245]">
                    Select Products to Return / Replace
                  </h4>
                  <button
                    type="button"
                    onClick={() => setShowProductPickerModal(false)}
                    className="rounded-lg p-1 text-xl leading-none text-gray-400 hover:bg-gray-100 hover:text-gray-700"
                  >
                    &times;
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto divide-y divide-gray-100 p-4">
                  {eligibleReturnItems.map(item => {
                    const checked = Boolean(returnItems[item.id]?.selected)
                    return (
                      <label
                        key={item.id}
                        className="flex cursor-pointer items-center gap-3 py-3 hover:bg-gray-50/70 rounded-xl px-2 transition"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={e =>
                            setReturnItems(p => ({
                              ...p,
                              [item.id]: { ...p[item.id], selected: e.target.checked },
                            }))
                          }
                          className="h-4 w-4 rounded border-gray-300 text-primary"
                        />
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-gray-100 bg-gray-50">
                          {item.imageUrl ? (
                            <img
                              src={resolveUploadUrl(item.imageUrl)}
                              alt={item.productName || 'Product'}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <svg viewBox="0 0 24 24" className="h-6 w-6 text-gray-400" fill="none" stroke="currentColor" strokeWidth="1.5">
                              <path d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                            </svg>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-semibold text-gray-900">
                            {item.productName || 'Product'}
                          </p>
                          <p className="mt-0.5 text-[11px] text-gray-500">
                            {[...new Set([item.variantName, item.sizeLabel].map(v => v?.trim()).filter(Boolean))].join(' · ') || 'Standard'} · Qty eligible: {remainingReturnQty(item)}
                          </p>
                          {isReplacementOutOfStock(item) && (
                            <p className="mt-0.5 text-[11px] font-medium text-amber-700">
                              Replacement unavailable (Out of stock)
                            </p>
                          )}
                        </div>
                      </label>
                    )
                  })}
                </div>

                <div className="flex justify-end border-t border-gray-100 px-5 py-3">
                  <button
                    type="button"
                    onClick={() => setShowProductPickerModal(false)}
                    className="rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-white hover:opacity-90"
                  >
                    Done
                  </button>
                </div>
              </div>
            </div>
          )}

          {returns.length > 0 && (() => {
            const returnHistory = returns.filter(req =>
              (req.items || []).some(i => i.resolutionType === 'REFUND'),
            )
            const replacementHistory = returns.filter(req =>
              (req.items || []).some(i => i.resolutionType === 'REPLACEMENT'),
            )
            const activeTab = historyTab
            const visibleRows = activeTab === 'REPLACEMENT' ? replacementHistory : returnHistory

            return (
              <div className="space-y-3 pt-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-gray-400">
                    Return / Replacement History
                  </h3>
                  <div className="inline-flex rounded-xl border border-gray-200 bg-gray-50 p-1 text-xs font-semibold">
                    <button
                      type="button"
                      onClick={() => setHistoryTab('RETURN')}
                      className={`rounded-lg px-3 py-1 transition ${
                        activeTab === 'RETURN'
                          ? 'bg-white text-gray-900 shadow-sm'
                          : 'text-gray-500 hover:text-gray-800'
                      }`}
                    >
                      Returns ({returnHistory.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setHistoryTab('REPLACEMENT')}
                      className={`rounded-lg px-3 py-1 transition ${
                        activeTab === 'REPLACEMENT'
                          ? 'bg-white text-gray-900 shadow-sm'
                          : 'text-gray-500 hover:text-gray-800'
                      }`}
                    >
                      Replacements ({replacementHistory.length})
                    </button>
                  </div>
                </div>

                {visibleRows.length === 0 ? (
                  <p className="rounded-xl border border-gray-100 bg-gray-50/70 p-3 text-xs text-gray-500">
                    No {activeTab === 'RETURN' ? 'returns' : 'replacements'} recorded for this order.
                  </p>
                ) : (
                  visibleRows.map(req => {
                    const matchingItems = (req.items || []).filter(i =>
                      activeTab === 'RETURN'
                        ? i.resolutionType === 'REFUND'
                        : i.resolutionType === 'REPLACEMENT',
                    )
                    const noteText = formatCustomerReturnNote(req.customerNote)
                    return (
                      <div key={`${activeTab}-${req.id}`} className="rounded-xl border border-gray-100 bg-gray-50/70 p-3 text-xs">
                        <p className="font-semibold text-gray-900">
                          {matchingItems
                            .map(i =>
                              i.requestedQuantity > 1
                                ? `${i.productName} × ${i.requestedQuantity}`
                                : i.productName,
                            )
                            .join(', ')}
                        </p>
                        <p className="mt-1 text-gray-600">
                          Requested: {dateTime(req.requestedAt)} {noteText ? `· ${noteText}` : ''}
                        </p>
                      </div>
                    )
                  })
                )}
              </div>
            )
          })()}
        </section>
      )}

      {invoiceOpen && (
        <InvoiceModal
          order={order}
          mode="buyer"
          onClose={() => setInvoiceOpen(false)}
        />
      )}
    </div>
  )
}
