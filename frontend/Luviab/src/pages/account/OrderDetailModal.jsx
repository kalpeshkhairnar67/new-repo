import { useState } from 'react'
import { Link } from 'react-router-dom'
import { aed } from '../../utils/format'
import { resolveUploadUrl } from '../../api'
import { Track } from './Track'
import { cancelMyOrderApi } from '../../services/orderService'

const dateTime = value => {
  if (!value) return 'Date unavailable'
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? 'Date unavailable'
    : date.toLocaleString('en-IN', {
      dateStyle: 'medium',
      timeStyle: 'short',
    })
}

const statusStyle = status => {
  if (status === 'DELIVERED' || status === 'PAID') {
    return 'bg-emerald-50 text-emerald-700 border-emerald-200'
  }
  if (status === 'CANCELLED' || status === 'FAILED') {
    return 'bg-rose-50 text-rose-700 border-rose-200'
  }
  if (status === 'REFUNDED' || status === 'RETURNED') {
    return 'bg-blue-50 text-blue-700 border-blue-200'
  }
  return 'bg-amber-50 text-amber-800 border-amber-200'
}

export function OrderDetailModal({ order, onClose, onInvoice, onOrderUpdated }) {
  const [cancelling, setCancelling] = useState(false)
  const [showCancelPrompt, setShowCancelPrompt] = useState(false)
  const [cancelReason, setCancelReason] = useState('')
  const [cancelError, setCancelError] = useState('')

  if (!order) return null

  const items = Array.isArray(order.items) ? order.items : []
  const canCancel =
    ['PLACED', 'PENDING', 'CONFIRMED', 'PROCESSING'].includes(
      String(order.orderStatus || '').toUpperCase(),
    )

  const address = [
    order.shippingAddressLine1,
    order.shippingAddressLine2,
    order.shippingLandmark,
    order.shippingCity,
    order.shippingState,
    order.shippingPostalCode,
    order.shippingCountry,
  ].filter(Boolean)

  const handleCancelOrder = async () => {
    if (!cancelReason.trim()) {
      setCancelError('Please select or enter a cancellation reason')
      return
    }
    try {
      setCancelling(true)
      setCancelError('')
      const updated = await cancelMyOrderApi(order.orderNumber, cancelReason)
      setShowCancelPrompt(false)
      onOrderUpdated?.(updated)
    } catch (err) {
      setCancelError(err.message || 'Unable to cancel this order')
    } finally {
      setCancelling(false)
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
    >
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      <div className="relative flex max-h-[90vh] w-full max-w-3xl flex-col rounded-3xl bg-white shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-gray-100 bg-gradient-to-r from-[#32134f] to-[#71346f] px-6 py-5 text-white">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs font-medium text-pink-200">
              <span>Order Details</span>
              <span>·</span>
              <span>Placed {dateTime(order.placedAt || order.createdAt)}</span>
            </div>
            <h2 className="mt-1 truncate text-lg font-bold sm:text-xl">
              #{order.orderNumber}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-white/10 p-2 text-white/90 hover:bg-white/20 transition"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Content body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Tracking */}
          <div className="rounded-2xl border border-pink-100 bg-pink-50/30 p-5">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-sm font-bold text-gray-900">Order Progress</h3>
              <span
                className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${statusStyle(
                  order.orderStatus,
                )}`}
              >
                {String(order.orderStatus || 'UNKNOWN').replaceAll('_', ' ')}
              </span>
            </div>
            <Track status={order.orderStatus} />
          </div>

          {/* Cancellation section */}
          {order.orderStatus === 'CANCELLED' && order.cancellationReason && (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
              <span className="font-semibold">Cancellation reason:</span> {order.cancellationReason}
            </div>
          )}

          {/* Items */}
          <div>
            <h3 className="mb-3 text-sm font-bold text-gray-900">
              Items Ordered ({items.length})
            </h3>
            <div className="divide-y divide-gray-100 rounded-2xl border border-gray-100">
              {items.map(item => (
                <div key={item.id} className="flex flex-wrap items-center justify-between gap-4 p-4 hover:bg-gray-50/50 transition">
                  <div className="flex items-center gap-4 min-w-0">
                    <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-gray-100 bg-gray-50">
                      {item.imageUrl ? (
                        <img
                          src={resolveUploadUrl(item.imageUrl)}
                          alt={item.productName || 'Product'}
                          className="h-full w-full object-cover"
                          onError={e => {
                            e.currentTarget.style.display = 'none'
                            e.currentTarget.nextElementSibling?.classList.remove('hidden')
                          }}
                        />
                      ) : null}
                      <svg
                        viewBox="0 0 24 24"
                        className={`h-8 w-8 text-gray-400 ${item.imageUrl ? 'hidden' : ''}`}
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.5"
                      >
                        <path d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                      </svg>
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold text-gray-900 line-clamp-1">
                        {item.productName || 'Product'}
                      </p>
                      <p className="mt-0.5 text-xs text-gray-500">
                        {[item.variantName, item.sizeLabel].filter(Boolean).join(' · ') || 'Standard variant'}
                        {' · '}Qty {item.quantity}
                      </p>
                      {item.productSku && (
                        <p className="text-[11px] text-gray-400">SKU: {item.productSku}</p>
                      )}
                      {item.productId && (
                        <Link
                          to={`/products/${item.productId}`}
                          onClick={onClose}
                          className="mt-1 inline-block text-xs font-semibold text-primary hover:underline"
                        >
                          Buy it again
                        </Link>
                      )}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-bold text-gray-900">{aed(Number(item.lineTotal || 0))}</p>
                    <p className="text-xs text-gray-400">{aed(Number(item.unitPrice || 0))} each</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Details grid: Delivery & Payment */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-gray-100 bg-gray-50/60 p-4">
              <h4 className="text-xs font-bold uppercase tracking-wider text-gray-400">
                Delivery Address
              </h4>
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

            <div className="rounded-2xl border border-gray-100 bg-gray-50/60 p-4">
              <h4 className="text-xs font-bold uppercase tracking-wider text-gray-400">
                Payment Information
              </h4>
              <div className="mt-2 space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-gray-500">Payment method</span>
                  <span className="font-semibold text-gray-800">{order.paymentMethod || '—'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Payment status</span>
                  <span
                    className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold ${order.paymentStatus === 'PAID'
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-amber-50 text-amber-700'
                      }`}
                  >
                    {order.paymentStatus || 'PENDING'}
                  </span>
                </div>
                {Number(order.walletAmountUsed) > 0 && (
                  <div className="flex justify-between">
                    <span className="text-gray-500">Wallet used</span>
                    <span className="font-medium">{aed(Number(order.walletAmountUsed))}</span>
                  </div>
                )}
                {Number(order.razorpayAmount) > 0 && (
                  <div className="flex justify-between">
                    <span className="text-gray-500">Paid online</span>
                    <span className="font-medium">{aed(Number(order.razorpayAmount))}</span>
                  </div>
                )}
                {order.razorpayPaymentId && (
                  <p className="mt-2 border-t border-gray-200/60 pt-2 text-[10px] text-gray-400 break-all">
                    Ref: {order.razorpayPaymentId}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Pricing summary */}
          <div className="ml-auto w-full max-w-sm rounded-2xl border border-gray-100 bg-gray-50/40 p-4 space-y-2 text-xs">
            <div className="flex justify-between text-gray-600">
              <span>Items Subtotal</span>
              <span>{aed(Number(order.subtotal || 0))}</span>
            </div>
            {Number(order.productDiscountAmount) > 0 && (
              <div className="flex justify-between text-emerald-600">
                <span>Product discount</span>
                <span>-{aed(Number(order.productDiscountAmount))}</span>
              </div>
            )}
            {Number(order.couponDiscountAmount) > 0 && (
              <div className="flex justify-between text-emerald-600">
                <span>Coupon discount {order.couponCode ? `(${order.couponCode})` : ''}</span>
                <span>-{aed(Number(order.couponDiscountAmount))}</span>
              </div>
            )}
            <div className="flex justify-between text-gray-600">
              <span>Shipping / Delivery</span>
              <span>{Number(order.shippingCharge) > 0 ? aed(Number(order.shippingCharge)) : 'Free'}</span>
            </div>
            <div className="flex justify-between text-gray-600">
              <span>Estimated Tax (GST)</span>
              <span>{aed(Number(order.taxAmount || 0))}</span>
            </div>
            <div className="flex justify-between border-t border-gray-200 pt-2 text-sm font-bold text-gray-900">
              <span>Order Total</span>
              <span>{aed(Number(order.totalAmount || 0))}</span>
            </div>
          </div>

          {/* Cancel Order Prompt */}
          {showCancelPrompt && (
            <div className="rounded-2xl border border-rose-200 bg-rose-50/60 p-5 space-y-3">
              <h4 className="font-bold text-rose-900 text-sm">Cancel Order</h4>
              <p className="text-xs text-rose-700">
                Are you sure you want to cancel this order? If you already paid, any applicable refund will be processed to your source/wallet.
              </p>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Reason for cancellation *
                </label>
                <select
                  value={cancelReason}
                  onChange={e => setCancelReason(e.target.value)}
                  className="w-full rounded-xl border border-gray-200 bg-white p-2.5 text-xs outline-none focus:border-rose-400"
                >
                  <option value="">Select a reason...</option>
                  <option value="Changed my mind">Changed my mind</option>
                  <option value="Ordered by mistake">Ordered by mistake</option>
                  <option value="Expected delivery is too late">Expected delivery is too late</option>
                  <option value="Need to change shipping address">Need to change shipping address</option>
                  <option value="Found a better price elsewhere">Found a better price elsewhere</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              {cancelError && (
                <p className="text-xs font-medium text-rose-700">{cancelError}</p>
              )}
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  disabled={cancelling}
                  onClick={handleCancelOrder}
                  className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-rose-700 disabled:opacity-50"
                >
                  {cancelling ? 'Cancelling...' : 'Confirm Cancellation'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowCancelPrompt(false)}
                  className="rounded-xl border border-gray-200 bg-white px-4 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50"
                >
                  Keep Order
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 bg-gray-50 px-6 py-4">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onInvoice(order)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-pink-200 bg-white px-4 py-2 text-xs font-semibold text-[#2a1245] shadow-sm hover:bg-pink-50 transition"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4 text-primary" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
                <line x1="16" y1="13" x2="8" y2="13" />
                <line x1="16" y1="17" x2="8" y2="17" />
                <polyline points="10 9 9 9 8 9" />
              </svg>
              {order.buyerGstin ? 'Download GST Invoice' : 'Download Invoice'}
            </button>
          </div>

          <div className="flex items-center gap-2">
            {canCancel && !showCancelPrompt && (
              <button
                type="button"
                onClick={() => setShowCancelPrompt(true)}
                className="rounded-xl border border-rose-200 bg-white px-4 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 transition"
              >
                Cancel Order
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl bg-gray-900 px-4 py-2 text-xs font-semibold text-white hover:bg-gray-800 transition"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
