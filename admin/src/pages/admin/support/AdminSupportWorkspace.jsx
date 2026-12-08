import { useCallback, useEffect, useMemo, useState } from 'react'
import { api, resolveUploadUrl } from '../../../api'
import {
  getAdminSupportConversationApi,
  getAdminSupportMessagesApi,
  assignAdminSupportConversationApi,
  updateAdminSupportConversationStatusApi,
  updateAdminSupportTicketStatusApi,
  updateAdminSupportTicketPriorityApi,
  assignAdminSupportTicketApi,
  getTicketCustomerOrdersApi,
  executeTicketExceptionActionApi,
} from '../../../services/adminSupportService'
import AdminSupportLiveChat from './AdminSupportLiveChat'

const statuses = [
  'BOT_ACTIVE',
  'WAITING_FOR_AGENT',
  'HUMAN_ACTIVE',
  'WAITING_FOR_CUSTOMER',
  'RESOLVED',
  'CLOSED',
]

const dateText = value => {
  if (!value) return '—'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleString('en-IN')
}

const money = (value, currency = 'INR') => {
  if (value === null || value === undefined || value === '') return '—'
  const amount = Number(value)
  if (!Number.isFinite(amount)) return String(value)
  try {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: currency || 'INR',
      maximumFractionDigits: 2,
    }).format(amount)
  } catch {
    return `${currency || 'INR'} ${amount.toFixed(2)}`
  }
}

const labelize = value =>
  value ? String(value).replaceAll('_', ' ').toLowerCase().replace(/\b\w/g, c => c.toUpperCase()) : '—'

const formatEventDetails = (event, agents = []) => {
  if (event.note || event.description) return event.note || event.description
  if (!event.details) return ''
  try {
    const data = typeof event.details === 'string' ? JSON.parse(event.details) : event.details
    if (!data || typeof data !== 'object') return String(event.details)
    if (data.from && data.to) {
      return `${data.ticketNumber ? `Ticket ${data.ticketNumber}: ` : ''}${labelize(data.from)} → ${labelize(data.to)}`
    }
    if (data.status) return `Status set to ${labelize(data.status)}`
    if (data.ticketNumber) return `Ticket ${data.ticketNumber}`
    if ('agentId' in data) {
      if (!data.agentId) return 'Unassigned'
      const agent = agents.find(a => Number(a.id) === Number(data.agentId))
      return `Assigned to ${agent?.name || agent?.email || `Agent #${data.agentId}`}`
    }
    return Object.entries(data).map(([k, v]) => `${labelize(k)}: ${v}`).join(' · ')
  } catch {
    return typeof event.details === 'string' ? event.details : ''
  }
}

function Section({ title, hint, children, action }) {
  return (
    <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 px-4 py-3.5 sm:px-5">
        <div>
          <h2 className="text-sm font-bold text-gray-900">{title}</h2>
          {hint && <p className="mt-0.5 text-xs text-gray-500">{hint}</p>}
        </div>
        {action}
      </div>
      <div className="p-4 sm:p-5">{children}</div>
    </section>
  )
}

function Info({ label, value, wide = false }) {
  return (
    <div className={`min-w-0 rounded-xl bg-gray-50 px-3 py-2.5 ${wide ? 'sm:col-span-2' : ''}`}>
      <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-400">{label}</p>
      <p className="mt-1 break-words text-sm font-medium text-gray-800">{value ?? '—'}</p>
    </div>
  )
}

function StatusPill({ value }) {
  const status = String(value || '').toUpperCase()
  const tone = status === 'DELIVERED' || status === 'RESOLVED' || status === 'PAID'
    ? 'bg-emerald-50 text-emerald-700'
    : status === 'CANCELLED' || status === 'FAILED' || status === 'CLOSED'
      ? 'bg-rose-50 text-rose-700'
      : 'bg-blue-50 text-blue-700'
  return (
    <span className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold ${tone}`}>
      {labelize(value)}
    </span>
  )
}

function OrderTimeline({ order }) {
  const milestones = [
    ['Order placed', order.placedAt || order.createdAt],
    ['Payment received', order.paidAt],
    ['Shipped', order.shippedAt],
    ['Delivered', order.deliveredAt],
    ['Cancelled', order.cancelledAt],
  ].filter(([, date]) => date)

  if (!milestones.length) {
    return <p className="text-sm text-gray-500">No order milestone timestamps are available.</p>
  }

  return (
    <ol className="space-y-3">
      {milestones.map(([label, date], index) => (
        <li key={label} className="flex gap-3">
          <span className="mt-1.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[10px] font-bold text-primary">
            {index + 1}
          </span>
          <div className="min-w-0 flex-1 border-b border-gray-100 pb-3 last:border-0 last:pb-0">
            <p className="text-xs font-semibold text-gray-800">{label}</p>
            <p className="mt-0.5 text-xs text-gray-500">{dateText(date)}</p>
          </div>
        </li>
      ))}
    </ol>
  )
}

function OrderPanel({ order, loading, error }) {
  if (loading) {
    return (
      <Section title="Linked order" hint="Loading the order record">
        <div className="animate-pulse space-y-3">
          <div className="h-5 w-1/3 rounded bg-gray-100" />
          <div className="h-20 rounded-xl bg-gray-100" />
          <div className="h-20 rounded-xl bg-gray-100" />
        </div>
      </Section>
    )
  }

  if (error) {
    return (
      <Section title="Linked order">
        <p className="text-sm text-amber-700">{error}</p>
      </Section>
    )
  }

  if (!order) return null

  const address = [
    order.shippingAddressLine1,
    order.shippingAddressLine2,
    order.shippingLandmark,
    order.shippingCity,
    order.shippingState,
    order.shippingPostalCode,
    order.shippingCountry,
  ].filter(Boolean).join(', ')

  const items = order.items || []

  return (
    <div className="space-y-4">
      <Section
        title="Linked order"
        hint={`Order ${order.orderNumber || `#${order.id}`}`}
        action={<StatusPill value={order.orderStatus} />}
      >
        <div className="grid gap-2 sm:grid-cols-2">
          <Info label="Order number" value={order.orderNumber} />
          <Info label="Placed" value={dateText(order.placedAt || order.createdAt)} />
          <Info label="Payment status" value={<StatusPill value={order.paymentStatus} />} />
          <Info label="Payment method" value={labelize(order.paymentMethod)} />
          <Info label="Total amount" value={money(order.totalAmount, order.currency)} />
          <Info label="Currency" value={order.currency || 'INR'} />
        </div>
      </Section>

      <Section title={`Items (${items.length})`} hint="Products and pricing captured on this order">
        {items.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-left text-xs">
              <thead>
                <tr className="border-b border-gray-100 text-[10px] uppercase tracking-wide text-gray-400">
                  <th className="pb-2 pr-3 font-semibold">Product</th>
                  <th className="pb-2 px-2 font-semibold">SKU / Variant</th>
                  <th className="pb-2 px-2 text-right font-semibold">Qty</th>
                  <th className="pb-2 pl-2 text-right font-semibold">Line total</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item, index) => (
                  <tr key={item.id || index} className="border-b border-gray-50 last:border-0">
                    <td className="py-3 pr-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-gray-200 bg-gray-50">
                          {item.imageUrl ? (
                            <img
                              src={resolveUploadUrl(item.imageUrl)}
                              alt={item.productName || 'Order item'}
                              className="h-full w-full object-cover"
                              onError={e => {
                                e.currentTarget.style.display = 'none'
                                e.currentTarget.nextElementSibling?.classList.remove('hidden')
                              }}
                            />
                          ) : null}
                          <svg
                            viewBox="0 0 24 24"
                            className={`h-5 w-5 text-gray-400 ${item.imageUrl ? 'hidden' : ''}`}
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.5"
                          >
                            <path d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                          </svg>
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-gray-800">{item.productName || `Product #${item.productId || '—'}`}</p>
                          <p className="mt-0.5 text-[10px] text-gray-400">{money(item.unitPrice, order.currency)} each</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-2 py-3 text-gray-500">
                      <p>{item.productSku || item.variantSku || '—'}</p>
                      <p className="mt-0.5">{[item.variantName, item.sizeLabel].filter(Boolean).join(' · ') || '—'}</p>
                    </td>
                    <td className="px-2 py-3 text-right text-gray-700">{item.quantity ?? '—'}</td>
                    <td className="py-3 pl-2 text-right font-semibold text-gray-800">{money(item.lineTotal, order.currency)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-sm text-gray-500">No item details were returned for this order.</p>
        )}
      </Section>

      <Section title="Payment and price breakdown">
        <div className="grid gap-2 sm:grid-cols-2">
          <Info label="MRP total" value={money(order.mrpTotal, order.currency)} />
          <Info label="Product discount" value={money(order.productDiscountAmount, order.currency)} />
          <Info label="Subtotal" value={money(order.subtotal, order.currency)} />
          <Info label="Coupon" value={order.couponCode || '—'} />
          <Info label="Coupon discount" value={money(order.couponDiscountAmount, order.currency)} />
          <Info label="Shipping" value={order.freeShipping ? 'Free' : money(order.shippingCharge, order.currency)} />
          <Info label="Taxable amount" value={money(order.taxableAmount, order.currency)} />
          <Info label="Tax total" value={money(order.taxAmount, order.currency)} />
          <Info label="Wallet used" value={money(order.walletAmountUsed, order.currency)} />
          <Info label="Razorpay amount" value={money(order.razorpayAmount, order.currency)} />
          <Info label="COD amount" value={money(order.codAmount, order.currency)} />
          <Info label="Razorpay order ID" value={order.razorpayOrderId} />
          <Info label="Razorpay payment ID" value={order.razorpayPaymentId} wide />
        </div>
      </Section>

      <Section title="Delivery details">
        <div className="grid gap-2 sm:grid-cols-2">
          <Info label="Recipient" value={order.shippingName} />
          <Info label="Phone" value={order.shippingPhone} />
          <Info label="Email" value={order.shippingEmail} />
          <Info label="Address" value={address || 'No shipping address on record'} wide />
          <Info label="Customer note" value={order.customerNote} wide />
          {order.cancellationReason && <Info label="Cancellation reason" value={order.cancellationReason} wide />}
        </div>
      </Section>

      <Section title="Order milestones" hint="Milestones available in the current order response">
        <OrderTimeline order={order} />
        <p className="mt-3 border-t border-gray-100 pt-3 text-[10px] leading-5 text-gray-400">
          This timeline is built from the order's stored milestone timestamps. It is not a complete audit log of every status change or payment event.
        </p>
      </Section>
    </div>
  )
}

function GenericItemPanel({ title, item, loading, error, fields = [] }) {
  if (loading) {
    return (
      <Section title={title} hint="Loading record details">
        <div className="animate-pulse space-y-3">
          <div className="h-5 w-1/3 rounded bg-gray-100" />
          <div className="h-20 rounded-xl bg-gray-100" />
        </div>
      </Section>
    )
  }

  if (error) {
    return (
      <Section title={title}>
        <p className="text-sm text-amber-700">{error}</p>
      </Section>
    )
  }

  if (!item) return null

  return (
    <Section title={title} hint={`Record ID #${item.id || item.registrationNo || '—'}`}>
      <div className="grid gap-2 sm:grid-cols-2">
        {fields.map(([label, val, wide]) => (
          <Info key={label} label={label} value={val} wide={wide} />
        ))}
      </div>
    </Section>
  )
}

export default function AdminSupportWorkspace({
  conversationId,
  agents = [],
  onBack,
  onDataChanged,
}) {
  const [conversation, setConversation] = useState(null)
  const [messages, setMessages] = useState([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [confirmAction, setConfirmAction] = useState(null)
  const [order, setOrder] = useState(null)
  const [orderLoading, setOrderLoading] = useState(false)
  const [orderError, setOrderError] = useState('')
  const [relatedRecord, setRelatedRecord] = useState(null)
  const [relatedLoading, setRelatedLoading] = useState(false)
  const [relatedError, setRelatedError] = useState('')
  const [customerOrders, setCustomerOrders] = useState([])
  const [ordersLoading, setOrdersLoading] = useState(false)
  const [exceptionAction, setExceptionAction] = useState('REFUND')
  const [selectedOrderNumber, setSelectedOrderNumber] = useState('')
  const [selectedOrderItemId, setSelectedOrderItemId] = useState('')
  const [exceptionQty, setExceptionQty] = useState(1)
  const [refundDestination, setRefundDestination] = useState('ORIGINAL_SOURCE')
  const [exceptionNote, setExceptionNote] = useState('')
  const [exceptionBusy, setExceptionBusy] = useState(false)
  const [exceptionNotice, setExceptionNotice] = useState('')

  const loadWorkspace = useCallback(async () => {
    try {
      setError('')
      const [detail, history] = await Promise.all([
        getAdminSupportConversationApi(conversationId),
        getAdminSupportMessagesApi(conversationId),
      ])
      setConversation(detail)
      setMessages(history)
    } catch (err) {
      setError(err.message || 'Could not load this conversation.')
    } finally {
      setLoading(false)
    }
  }, [conversationId])

  useEffect(() => {
    setLoading(true)
    setConversation(null)
    setMessages([])
    loadWorkspace()
  }, [loadWorkspace])

  const relatedType = conversation?.relatedType ?? conversation?.related_type
  const relatedId = conversation?.relatedId ?? conversation?.related_id
  const linkedTicketNumber =
    conversation?.ticket?.ticketNumber || conversation?.ticket?.ticket_number || ''

  useEffect(() => {
    if (!linkedTicketNumber) {
      setCustomerOrders([])
      setSelectedOrderNumber('')
      setSelectedOrderItemId('')
      setExceptionNotice('')
      return
    }
    setOrdersLoading(true)
    setExceptionNotice('')
    getTicketCustomerOrdersApi(linkedTicketNumber)
      .then(orders => {
        setCustomerOrders(orders)
        const preferred =
          (order?.orderNumber && orders.find(o => o.orderNumber === order.orderNumber)) ||
          orders[0]
        const firstItem = preferred?.items?.[0]
        setSelectedOrderNumber(preferred?.orderNumber || '')
        setSelectedOrderItemId(firstItem ? String(firstItem.id) : '')
        setExceptionQty(firstItem?.quantity || 1)
        if (String(preferred?.paymentMethod || '').toUpperCase() === 'WALLET') {
          setRefundDestination('WALLET_ONLY')
        }
      })
      .catch(() => {
        setCustomerOrders([])
        setSelectedOrderNumber('')
        setSelectedOrderItemId('')
      })
      .finally(() => setOrdersLoading(false))
  }, [linkedTicketNumber, order?.orderNumber])

  const selectedExceptionOrder =
    customerOrders.find(o => o.orderNumber === selectedOrderNumber) || null
  const selectedExceptionItems = selectedExceptionOrder?.items || []
  const selectedExceptionItem =
    selectedExceptionItems.find(i => String(i.id) === String(selectedOrderItemId)) || null

  const handleExceptionAction = async actionType => {
    if (!linkedTicketNumber || !selectedOrderNumber || !selectedOrderItemId) return
    try {
      setExceptionBusy(true)
      setError('')
      setExceptionNotice('')
      const res = await executeTicketExceptionActionApi(linkedTicketNumber, {
        actionType,
        orderNumber: selectedOrderNumber,
        orderItemId: Number(selectedOrderItemId),
        quantity: Number(exceptionQty) || 1,
        refundDestination,
        reasonCode: 'SUPPORT_EXCEPTION',
        note: exceptionNote.trim(),
        resolveTicket: true,
      })
      setExceptionNotice(res?.message || `${actionType} executed successfully.`)
      setExceptionNote('')
      await loadWorkspace()
      onDataChanged?.()
    } catch (err) {
      setError(err.message || 'Could not execute order exception action.')
    } finally {
      setExceptionBusy(false)
    }
  }

  const loadLinkedOrder = useCallback(async () => {
    if (String(relatedType || '').toUpperCase() !== 'ORDER' || !relatedId) {
      setOrder(null)
      setOrderError('')
      setOrderLoading(false)
      return
    }

    try {
      setOrderLoading(true)
      setOrderError('')
      setOrder(null)

      // The current admin API identifies an order by orderNumber, while
      // Support stores the related order's numeric database ID.
      const allOrders = await api('/api/admin/orders')
      const matched = (Array.isArray(allOrders) ? allOrders : []).find(
        item => Number(item.id) === Number(relatedId),
      )

      if (!matched?.orderNumber) {
        setOrderError(`Could not find order record #${relatedId} in the admin order list.`)
        return
      }

      const detail = await api(`/api/admin/orders/${encodeURIComponent(matched.orderNumber)}`)
      setOrder(detail)
    } catch (err) {
      setOrderError(err.message || 'Could not load linked order details.')
    } finally {
      setOrderLoading(false)
    }
  }, [relatedType, relatedId])

  useEffect(() => {
    loadLinkedOrder()
  }, [loadLinkedOrder])

  const loadOtherRelated = useCallback(async () => {
    const type = String(relatedType || '').toUpperCase()
    if (!type || type === 'ORDER' || !relatedId) {
      setRelatedRecord(null)
      setRelatedLoading(false)
      setRelatedError('')
      return
    }

    try {
      setRelatedLoading(true)
      setRelatedError('')
      setRelatedRecord(null)

      if (type === 'SERVICE') {
        try {
          const detail = await api(`/api/services/bookings/${encodeURIComponent(relatedId)}`)
          setRelatedRecord(detail)
        } catch {
          const list = await api('/api/services/bookings/my').catch(() => [])
          const found = (Array.isArray(list) ? list : []).find(
            s => Number(s.id) === Number(relatedId) || String(s.registrationNo) === String(relatedId)
          )
          if (found) setRelatedRecord(found)
          else setRelatedError(`Service booking #${relatedId} could not be retrieved.`)
        }
      } else if (type === 'COMPETITION') {
        try {
          const detail = await api(`/api/competitions/registrations/${encodeURIComponent(relatedId)}`)
          setRelatedRecord(detail)
        } catch {
          const comps = await api('/api/admin/competitions').catch(() => [])
          const found = (Array.isArray(comps) ? comps : []).find(
            c => Number(c.id) === Number(relatedId)
          )
          if (found) setRelatedRecord(found)
          else setRelatedError(`Competition record #${relatedId} could not be retrieved.`)
        }
      } else if (type === 'EVENT') {
        try {
          const detail = await api(`/api/events/registrations/${encodeURIComponent(relatedId)}`)
          setRelatedRecord(detail)
        } catch {
          const evts = await api('/api/admin/events').catch(() => [])
          const found = (Array.isArray(evts) ? evts : []).find(
            e => Number(e.id) === Number(relatedId)
          )
          if (found) setRelatedRecord(found)
          else setRelatedError(`Event record #${relatedId} could not be retrieved.`)
        }
      }
    } catch (err) {
      setRelatedError(err.message || 'Could not load related record.')
    } finally {
      setRelatedLoading(false)
    }
  }, [relatedType, relatedId])

  useEffect(() => {
    loadOtherRelated()
  }, [loadOtherRelated])

  const assignAgent = async agentId => {
    try {
      setBusy(true)
      await assignAdminSupportConversationApi(conversationId, agentId || null)
      await loadWorkspace()
      onDataChanged?.()
    } catch (err) {
      setError(err.message || 'Could not assign agent.')
    } finally {
      setBusy(false)
    }
  }

  const changeStatus = async status => {
    try {
      setBusy(true)
      await updateAdminSupportConversationStatusApi(conversationId, status)
      await loadWorkspace()
      onDataChanged?.()
    } catch (err) {
      setError(err.message || 'Could not update status.')
    } finally {
      setBusy(false)
    }
  }

  const updateTicketStatus = async (ticketNumber, status) => {
    try {
      setBusy(true)
      await updateAdminSupportTicketStatusApi(ticketNumber, status)
      await loadWorkspace()
      onDataChanged?.()
    } catch (err) {
      setError(err.message || 'Could not update ticket status.')
    } finally {
      setBusy(false)
    }
  }

  const updateTicketPriority = async (ticketNumber, priority) => {
    try {
      setBusy(true)
      await updateAdminSupportTicketPriorityApi(ticketNumber, priority)
      await loadWorkspace()
      onDataChanged?.()
    } catch (err) {
      setError(err.message || 'Could not update ticket priority.')
    } finally {
      setBusy(false)
    }
  }

  const assignTicketAgent = async (ticketNumber, agentId) => {
    try {
      setBusy(true)
      await assignAdminSupportTicketApi(ticketNumber, agentId || null)
      await loadWorkspace()
      onDataChanged?.()
    } catch (err) {
      setError(err.message || 'Could not assign ticket.')
    } finally {
      setBusy(false)
    }
  }

  const refreshMessages = useCallback(async () => {
    const [history, detail] = await Promise.all([
      getAdminSupportMessagesApi(conversationId),
      getAdminSupportConversationApi(conversationId),
    ])
    setMessages(history)
    setConversation(detail)
  }, [conversationId])

  const activity = useMemo(
    () => conversation?.events || conversation?.conversationEvents || [],
    [conversation],
  )

  if (loading) {
    return (
      <div className="w-full min-w-0 rounded-2xl border border-gray-200 bg-white p-12 text-center text-sm text-gray-500">
        Loading conversation workspace...
      </div>
    )
  }

  if (!conversation) {
    return (
      <div className="w-full min-w-0 rounded-2xl border border-gray-200 bg-white p-8">
        <button type="button" onClick={onBack} className="text-sm font-semibold text-primary">← Back to conversations</button>
        <p className="mt-5 text-sm text-red-600">{error || 'Conversation not found.'}</p>
      </div>
    )
  }

  return (
    <div className="w-full min-w-0 max-w-full">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-start">
        {/* Left pane: header + scrollable content */}
        <div className="min-w-0 flex-1 space-y-4">
          <header className="flex min-w-0 flex-wrap items-center justify-between gap-3 rounded-2xl border border-gray-200 bg-white px-4 py-3 shadow-sm sm:px-5">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={onBack}
                className="shrink-0 rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50"
              >
                ← Back
              </button>
              <div className="min-w-0">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-400">Conversation #{conversation.id}</p>
                <h1 className="truncate text-base font-bold text-gray-900 sm:text-lg">{conversation.title || conversation.subject || 'Support conversation'}</h1>
                <p className="mt-0.5 truncate text-xs text-gray-500">{conversation.customerName || conversation.customer_name || 'Customer'} · {conversation.customerEmail || conversation.customer_email || 'Email unavailable'}</p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-bold ${
                  conversation.customerOnline
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                    : 'border-gray-200 bg-gray-50 text-gray-500'
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    conversation.customerOnline ? 'bg-emerald-500' : 'bg-gray-400'
                  }`}
                />
                {conversation.customerOnline ? 'Online' : 'Offline'}
              </span>
              <StatusPill value={conversation.ticket?.status || conversation.status} />
              <span className="hidden rounded-full bg-gray-100 px-2.5 py-1 text-[10px] font-semibold text-gray-600 sm:inline-flex">
                {labelize(conversation.handlingMode || conversation.handling_mode)}
              </span>
            </div>
          </header>

          {error && (
            <div className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
          )}
          <Section title="Customer profile" hint="Customer linked to this conversation">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-lg font-bold text-primary">
                {(conversation.customerName || conversation.customer_name || 'C').charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-gray-900">{conversation.customerName || conversation.customer_name || `Customer #${conversation.customerId || conversation.customer_id || '—'}`}</p>
                <p className="break-all text-xs text-gray-500">{conversation.customerEmail || conversation.customer_email || 'Email unavailable'}</p>
                <p className="mt-1 text-[10px] text-gray-400">Customer ID: {conversation.customerId || conversation.customer_id || '—'}</p>
              </div>
            </div>
          </Section>

          <Section title="Conversation details">
            <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
              <Info label="Subject" value={conversation.subject} />
              <Info label="Category" value={conversation.category} />
              <Info label="Handling mode" value={labelize(conversation.handlingMode || conversation.handling_mode)} />
              <Info label="Created" value={dateText(conversation.createdAt || conversation.created_at)} />
              <Info label="Last activity" value={dateText(conversation.lastMessageAt || conversation.last_message_at)} />
              <Info label="Related record" value={relatedType ? `${relatedType} · ${relatedId || '—'}` : 'None'} />
            </div>
          </Section>

          <Section title="Assignment and status">
            {conversation.ticket && (
              <div className="mb-3 rounded-xl border border-purple-200 bg-purple-50/70 px-3.5 py-2.5 text-xs text-purple-800">
                Escalated to Ticket{' '}
                <span className="font-bold">
                  {conversation.ticket.ticketNumber || conversation.ticket.ticket_number}
                </span>{' '}
                ({labelize(conversation.ticket.status)}). Conversation status and assignment are locked here—manage them from the{' '}
                <span className="font-semibold">Tickets</span> tab.
              </div>
            )}
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-xs font-semibold text-gray-600">
                Assigned agent
                <select
                  disabled={busy || Boolean(conversation.ticket)}
                  value={conversation.assignedAgentId || conversation.assigned_agent_id || ''}
                  onChange={event => {
                    const nextVal = event.target.value
                    const agentName = nextVal
                      ? agents.find(a => String(a.id) === String(nextVal))?.name || `Agent #${nextVal}`
                      : 'Unassigned'
                    setConfirmAction({
                      title: 'Confirm agent assignment',
                      message: `Assign this conversation to ${agentName}?`,
                      confirmLabel: 'Assign',
                      onConfirm: () => assignAgent(nextVal),
                    })
                  }}
                  className="mt-1.5 w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm font-normal outline-none focus:border-primary disabled:opacity-60"
                >
                  <option value="">Unassigned</option>
                  {agents.map(agent => <option key={agent.id} value={agent.id}>{agent.name || agent.email}</option>)}
                </select>
              </label>
              <label className="text-xs font-semibold text-gray-600">
                Conversation status
                <select
                  disabled={busy || Boolean(conversation.ticket)}
                  value={conversation.status || ''}
                  onChange={event => {
                    const nextStatus = event.target.value
                    setConfirmAction({
                      title: 'Confirm status change',
                      message: `Change conversation status from ${labelize(conversation.status)} to ${labelize(nextStatus)}?`,
                      confirmLabel: 'Update status',
                      danger: ['CLOSED', 'RESOLVED'].includes(nextStatus),
                      onConfirm: () => changeStatus(nextStatus),
                    })
                  }}
                  className="mt-1.5 w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm font-normal outline-none focus:border-primary disabled:opacity-60"
                >
                  {statuses.map(status => <option key={status} value={status}>{labelize(status)}</option>)}
                </select>
              </label>
            </div>
          </Section>

          {String(relatedType || '').toUpperCase() === 'ORDER' && (
            <OrderPanel order={order} loading={orderLoading} error={orderError} />
          )}

          {String(relatedType || '').toUpperCase() === 'SERVICE' && (
            <GenericItemPanel
              title="Linked service booking"
              item={relatedRecord}
              loading={relatedLoading}
              error={relatedError}
              fields={[
                ['Registration / ID', relatedRecord?.registrationNo || relatedRecord?.id],
                ['Service Name', relatedRecord?.serviceName || relatedRecord?.serviceTitle],
                ['Status', relatedRecord?.status ? <StatusPill value={relatedRecord.status} /> : '—'],
                ['Booking Date', dateText(relatedRecord?.bookingDate || relatedRecord?.createdAt)],
                ['Amount', money(relatedRecord?.amount || relatedRecord?.totalAmount)],
                ['Applicant', relatedRecord?.applicantName || relatedRecord?.name],
              ]}
            />
          )}

          {String(relatedType || '').toUpperCase() === 'COMPETITION' && (
            <GenericItemPanel
              title="Linked competition"
              item={relatedRecord}
              loading={relatedLoading}
              error={relatedError}
              fields={[
                ['Registration / ID', relatedRecord?.registrationNo || relatedRecord?.id],
                ['Competition Name', relatedRecord?.competitionName || relatedRecord?.title || relatedRecord?.name],
                ['Status', relatedRecord?.status ? <StatusPill value={relatedRecord.status} /> : '—'],
                ['Registered At', dateText(relatedRecord?.registeredAt || relatedRecord?.createdAt || relatedRecord?.eventDate)],
                ['Amount', money(relatedRecord?.amount || relatedRecord?.entryFee)],
                ['Applicant', relatedRecord?.applicantName],
              ]}
            />
          )}

          {String(relatedType || '').toUpperCase() === 'EVENT' && (
            <GenericItemPanel
              title="Linked event / awareness"
              item={relatedRecord}
              loading={relatedLoading}
              error={relatedError}
              fields={[
                ['Registration / ID', relatedRecord?.registrationNo || relatedRecord?.id],
                ['Event Title', relatedRecord?.eventTitle || relatedRecord?.title || relatedRecord?.name],
                ['Status', relatedRecord?.status ? <StatusPill value={relatedRecord.status} /> : '—'],
                ['Event Date / Reg Date', dateText(relatedRecord?.registeredAt || relatedRecord?.createdAt || relatedRecord?.eventDate)],
                ['Amount', money(relatedRecord?.amount || relatedRecord?.registrationFee)],
                ['Applicant', relatedRecord?.applicantName || relatedRecord?.attendeeName],
              ]}
            />
          )}

          <Section
            title="Related support ticket"
            action={
              conversation.ticket &&
              String(conversation.ticket.status || '').toUpperCase() !== 'CLOSED' && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    const ticketNum = conversation.ticket.ticketNumber || conversation.ticket.ticket_number
                    setConfirmAction({
                      title: 'Close support ticket',
                      message: `Are you sure you want to close Ticket ${ticketNum}? Neither you nor the customer will be able to send further replies.`,
                      confirmLabel: 'Close Ticket',
                      danger: true,
                      onConfirm: () => updateTicketStatus(ticketNum, 'CLOSED'),
                    })
                  }}
                  className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-50"
                >
                  Close Ticket
                </button>
              )
            }
          >
            {conversation.ticket ? (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-gray-50 p-3">
                  <div>
                    <p className="text-sm font-bold text-gray-800">{conversation.ticket.ticketNumber || conversation.ticket.ticket_number || 'Ticket'}</p>
                    <p className="mt-1 text-xs text-gray-500">{labelize(conversation.ticket.status)}</p>
                  </div>
                  <StatusPill value={conversation.ticket.priority || 'NORMAL'} />
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  <label className="text-xs font-semibold text-gray-600">
                    Ticket status
                    <select
                      disabled={busy || String(conversation.ticket.status || '').toUpperCase() === 'CLOSED'}
                      value={conversation.ticket.status || 'OPEN'}
                      onChange={event => {
                        const nextStatus = event.target.value
                        const ticketNum = conversation.ticket.ticketNumber || conversation.ticket.ticket_number
                        setConfirmAction({
                          title: 'Confirm ticket status change',
                          message: `Change Ticket ${ticketNum} status from ${labelize(conversation.ticket.status)} to ${labelize(nextStatus)}?`,
                          confirmLabel: 'Update status',
                          danger: nextStatus === 'RESOLVED',
                          onConfirm: () => updateTicketStatus(ticketNum, nextStatus),
                        })
                      }}
                      className="mt-1.5 w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-normal outline-none focus:border-primary disabled:opacity-60"
                    >
                      {['OPEN', 'IN_PROGRESS', 'WAITING_FOR_CUSTOMER', 'RESOLVED'].map(s => (
                        <option key={s} value={s}>{labelize(s)}</option>
                      ))}
                      {String(conversation.ticket.status || '').toUpperCase() === 'CLOSED' && (
                        <option value="CLOSED">Closed</option>
                      )}
                    </select>
                  </label>
                  <label className="text-xs font-semibold text-gray-600">
                    Ticket priority
                    <select
                      disabled={busy}
                      value={conversation.ticket.priority || 'NORMAL'}
                      onChange={event => {
                        const nextPriority = event.target.value
                        const ticketNum = conversation.ticket.ticketNumber || conversation.ticket.ticket_number
                        setConfirmAction({
                          title: 'Confirm priority change',
                          message: `Change Ticket ${ticketNum} priority from ${labelize(conversation.ticket.priority || 'NORMAL')} to ${labelize(nextPriority)}?`,
                          confirmLabel: 'Update priority',
                          onConfirm: () => updateTicketPriority(ticketNum, nextPriority),
                        })
                      }}
                      className="mt-1.5 w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-normal outline-none focus:border-primary disabled:opacity-60"
                    >
                      {['LOW', 'NORMAL', 'HIGH', 'URGENT'].map(p => (
                        <option key={p} value={p}>{labelize(p)}</option>
                      ))}
                    </select>
                  </label>
                  <label className="text-xs font-semibold text-gray-600">
                    Ticket assignee
                    <select
                      disabled={busy}
                      value={conversation.ticket.assignedAgentId || conversation.ticket.assigned_agent_id || ''}
                      onChange={event => {
                        const nextVal = event.target.value
                        const ticketNum = conversation.ticket.ticketNumber || conversation.ticket.ticket_number
                        const agentName = nextVal
                          ? agents.find(a => String(a.id) === String(nextVal))?.name || `Agent #${nextVal}`
                          : 'Unassigned'
                        setConfirmAction({
                          title: 'Confirm ticket assignment',
                          message: `Assign Ticket ${ticketNum} to ${agentName}?`,
                          confirmLabel: 'Assign',
                          onConfirm: () => assignTicketAgent(ticketNum, nextVal),
                        })
                      }}
                      className="mt-1.5 w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-normal outline-none focus:border-primary disabled:opacity-60"
                    >
                      <option value="">Unassigned</option>
                      {agents.map(agent => <option key={agent.id} value={agent.id}>{agent.name || agent.email}</option>)}
                    </select>
                  </label>
                </div>
              </div>
            ) : (
              <p className="text-sm text-gray-500">No formal ticket is linked to this conversation.</p>
            )}
          </Section>

          {conversation.ticket && (
            <Section title="Order exception actions" hint="Issue an exception Refund, Return, or Replacement even if policy or window restricts it">
              {(() => {
                const executedException =
                  exceptionNotice ||
                  conversation.ticket.executedException ||
                  conversation.ticket.executed_exception ||
                  ''
                const ticketClosed = ['RESOLVED', 'CLOSED'].includes(
                  String(conversation.ticket.status || '').toUpperCase(),
                )
                if (executedException) {
                  return (
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
                      {executedException}
                    </div>
                  )
                }
                if (ticketClosed) {
                  return (
                    <p className="rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 text-xs text-gray-500">
                      Order exception actions are closed because this ticket is {labelize(conversation.ticket.status)}.
                    </p>
                  )
                }
                return (
                  <div className="space-y-3">
                    <div className="flex flex-wrap gap-1.5">
                      {['REFUND', 'RETURN', 'REPLACEMENT'].map(mode => (
                        <button
                          key={mode}
                          type="button"
                          disabled={exceptionBusy}
                          onClick={() => setExceptionAction(mode)}
                          className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                            exceptionAction === mode
                              ? 'bg-gray-900 text-white'
                              : 'bg-white text-gray-700 border border-gray-200 hover:bg-gray-50'
                          }`}
                        >
                          {mode === 'REFUND'
                            ? 'Refund'
                            : mode === 'RETURN'
                              ? 'Return'
                              : 'Replacement'}
                        </button>
                      ))}
                    </div>

                    {ordersLoading ? (
                      <p className="text-xs text-gray-500">Loading customer orders...</p>
                    ) : customerOrders.length === 0 ? (
                      <p className="text-xs text-gray-500">
                        No eligible customer orders found for this ticket.
                      </p>
                    ) : (
                      <>
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <label className="block text-xs font-semibold text-gray-600">
                            Customer Order
                            <select
                              value={selectedOrderNumber}
                              onChange={event => {
                                const nextOrderNo = event.target.value
                                setSelectedOrderNumber(nextOrderNo)
                                const nextOrder = customerOrders.find(o => o.orderNumber === nextOrderNo)
                                const firstItem = nextOrder?.items?.[0]
                                setSelectedOrderItemId(firstItem ? String(firstItem.id) : '')
                                setExceptionQty(firstItem?.quantity || 1)
                                if (String(nextOrder?.paymentMethod || '').toUpperCase() === 'WALLET') {
                                  setRefundDestination('WALLET_ONLY')
                                }
                              }}
                              className="mt-1 w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-normal outline-none focus:border-primary"
                            >
                              {customerOrders.map(ord => (
                                <option key={ord.orderNumber} value={ord.orderNumber}>
                                  {ord.orderNumber} · {ord.orderStatus} · ₹{Number(ord.totalAmount || 0).toFixed(2)}
                                </option>
                              ))}
                            </select>
                          </label>

                          <label className="block text-xs font-semibold text-gray-600">
                            Order Item
                            <select
                              value={selectedOrderItemId}
                              onChange={event => {
                                const nextId = event.target.value
                                setSelectedOrderItemId(nextId)
                                const item = selectedExceptionItems.find(i => String(i.id) === nextId)
                                setExceptionQty(item?.quantity || 1)
                              }}
                              className="mt-1 w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-normal outline-none focus:border-primary"
                            >
                              {selectedExceptionItems.map(item => (
                                <option key={item.id} value={String(item.id)}>
                                  {item.productName} (Qty {item.quantity})
                                </option>
                              ))}
                            </select>
                          </label>
                        </div>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <label className="block text-xs font-semibold text-gray-600">
                            Quantity
                            <input
                              type="number"
                              min={1}
                              max={selectedExceptionItem?.quantity || 1}
                              value={exceptionQty}
                              onChange={event => setExceptionQty(event.target.value)}
                              className="mt-1 w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-normal outline-none focus:border-primary"
                            />
                          </label>

                          {exceptionAction !== 'REPLACEMENT' && (
                            <label className="block text-xs font-semibold text-gray-600">
                              Refund Destination
                              <select
                                value={
                                  String(selectedExceptionOrder?.paymentMethod || '').toUpperCase() === 'WALLET'
                                    ? 'WALLET_ONLY'
                                    : refundDestination
                                }
                                onChange={event => setRefundDestination(event.target.value)}
                                className="mt-1 w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-normal outline-none focus:border-primary"
                              >
                                {String(selectedExceptionOrder?.paymentMethod || '').toUpperCase() !== 'WALLET' && (
                                  <option value="ORIGINAL_SOURCE">Original Payment Source</option>
                                )}
                                <option value="WALLET_ONLY">Customer Wallet</option>
                              </select>
                            </label>
                          )}
                        </div>

                        <label className="block text-xs font-semibold text-gray-600">
                          Exception reason / note
                          <input
                            type="text"
                            value={exceptionNote}
                            onChange={event => setExceptionNote(event.target.value)}
                            maxLength={500}
                            placeholder={`Why ${exceptionAction.toLowerCase()} exception is approved...`}
                            className="mt-1 w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-normal outline-none focus:border-primary"
                          />
                        </label>

                        <div className="flex justify-end pt-1">
                          <button
                            type="button"
                            disabled={exceptionBusy || !selectedOrderNumber || !selectedOrderItemId}
                            onClick={() => handleExceptionAction(exceptionAction)}
                            className="rounded-xl bg-gray-900 px-4 py-2 text-xs font-semibold text-white hover:bg-gray-800 disabled:opacity-50"
                          >
                            {exceptionBusy
                              ? 'Processing...'
                              : exceptionAction === 'REFUND'
                                ? 'Issue Exception Refund'
                                : exceptionAction === 'RETURN'
                                  ? 'Approve Exception Return'
                                  : 'Approve Exception Replacement'}
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                )
              })()}
            </Section>
          )}

          <Section title="Conversation activity" hint="Recorded support events">
            {activity.length ? (
              <ol className="space-y-3">
                {activity.map((event, index) => (
                  <li key={event.id || index} className="flex gap-3">
                    <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-primary/60" />
                    <div className="min-w-0 flex-1 border-b border-gray-100 pb-3 last:border-0 last:pb-0">
                      <p className="text-xs font-semibold text-gray-800">{labelize(event.eventType || event.event_type || 'Updated')}</p>
                      <p className="mt-1 text-xs text-gray-500">{formatEventDetails(event, agents)}</p>
                      <p className="mt-1 text-[10px] text-gray-400">{dateText(event.createdAt || event.created_at)}</p>
                    </div>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="text-sm text-gray-500">No activity events available.</p>
            )}
          </Section>
        </div>

        {/* Right pane: live chat, pinned/sticky within view height */}
        <aside className="w-full shrink-0 xl:w-[380px] xl:sticky xl:top-[80px]">
          <section className="flex h-[calc(100vh-100px)] min-h-[580px] min-w-0 flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
            <AdminSupportLiveChat
              conversationId={conversationId}
              messages={messages}
              attachments={conversation?.attachments || []}
              closed={
                conversation?.ticket
                  ? ['CLOSED', 'RESOLVED'].includes(String(conversation.ticket.status || '').toUpperCase())
                  : ['CLOSED', 'RESOLVED'].includes(String(conversation?.status || '').toUpperCase())
              }
              onRefresh={refreshMessages}
              onDataChanged={onDataChanged}
            />
          </section>
        </aside>
      </div>

      {confirmAction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-[1px]">
          <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-6 shadow-2xl">
            <h3 className="text-base font-bold text-gray-900">{confirmAction.title}</h3>
            <p className="mt-2 text-sm leading-6 text-gray-600">{confirmAction.message}</p>
            <div className="mt-5 flex justify-end gap-2.5">
              <button
                type="button"
                disabled={busy}
                onClick={() => setConfirmAction(null)}
                className="rounded-xl border border-gray-200 bg-white px-4 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={async () => {
                  const fn = confirmAction.onConfirm
                  setConfirmAction(null)
                  await fn?.()
                }}
                className={`rounded-xl px-4 py-2 text-xs font-semibold text-white shadow-sm disabled:opacity-50 ${
                  confirmAction.danger
                    ? 'bg-rose-600 hover:bg-rose-700'
                    : 'bg-primary hover:opacity-90'
                }`}
              >
                {confirmAction.confirmLabel || 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
