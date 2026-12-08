
import { useCallback, useEffect, useState } from 'react'
import {
  getAdminSupportTicketsApi,
  getAdminSupportTicketApi,
  updateAdminSupportTicketStatusApi,
  updateAdminSupportTicketPriorityApi,
  assignAdminSupportTicketApi,
  getTicketCustomerOrdersApi,
  executeTicketExceptionActionApi,
} from '../../../services/adminSupportService'

const statuses = [
  'OPEN',
  'IN_PROGRESS',
  'WAITING_FOR_CUSTOMER',
  'RESOLVED',
  'CLOSED',
]

const priorities = ['LOW', 'NORMAL', 'HIGH', 'URGENT']

const dateText = value => {
  if (!value) return '—'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleString('en-IN')
}

const statusStyle = status => {
  const styles = {
    OPEN: 'bg-pink-50 text-pink-700',
    IN_PROGRESS: 'bg-blue-50 text-blue-700',
    WAITING_FOR_CUSTOMER: 'bg-amber-50 text-amber-700',
    RESOLVED: 'bg-emerald-50 text-emerald-700',
    CLOSED: 'bg-gray-100 text-gray-600',
  }

  return styles[status] || 'bg-gray-100 text-gray-600'
}

const priorityStyle = priority => {
  const styles = {
    LOW: 'bg-gray-100 text-gray-600',
    NORMAL: 'bg-blue-50 text-blue-700',
    HIGH: 'bg-orange-50 text-orange-700',
    URGENT: 'bg-red-50 text-red-700',
  }

  return styles[priority] || 'bg-gray-100 text-gray-600'
}

export default function AdminSupportTickets({
  agents = [],
  refreshKey,
  onDataChanged,
  onOpenConversation,
}) {
  const [tickets, setTickets] = useState([])
  const [selectedNumber, setSelectedNumber] = useState('')
  const [ticket, setTicket] = useState(null)

  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [priority, setPriority] = useState('')
  const [agentId, setAgentId] = useState('')

  const [note, setNote] = useState('')
  const [loading, setLoading] = useState(true)
  const [detailLoading, setDetailLoading] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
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

  const loadTickets = useCallback(async () => {
    try {
      setLoading(true)
      setError('')

      const data = await getAdminSupportTicketsApi({
        status,
        priority,
        agentId,
      })

      setTickets(data)
    } catch (err) {
      setError(err.message || 'Could not load support tickets.')
    } finally {
      setLoading(false)
    }
  }, [status, priority, agentId])

  const loadDetail = useCallback(async number => {
    if (!number) return

    try {
      setDetailLoading(true)
      setError('')
      const data = await getAdminSupportTicketApi(number)
      setTicket(data)
    } catch (err) {
      setError(err.message || 'Could not load ticket details.')
    } finally {
      setDetailLoading(false)
    }
  }, [])

  useEffect(() => {
    loadTickets()
  }, [loadTickets, refreshKey])

  useEffect(() => {
    if (selectedNumber) {
      loadDetail(selectedNumber)
      setExceptionNotice('')
      setOrdersLoading(true)
      getTicketCustomerOrdersApi(selectedNumber)
        .then(orders => {
          setCustomerOrders(orders)
          const firstOrder = orders[0]
          const firstItem = firstOrder?.items?.[0]
          setSelectedOrderNumber(firstOrder?.orderNumber || '')
          setSelectedOrderItemId(firstItem ? String(firstItem.id) : '')
          setExceptionQty(firstItem?.quantity || 1)
          if (String(firstOrder?.paymentMethod || '').toUpperCase() === 'WALLET') {
            setRefundDestination('WALLET_ONLY')
          }
        })
        .catch(() => {
          setCustomerOrders([])
          setSelectedOrderNumber('')
          setSelectedOrderItemId('')
        })
        .finally(() => setOrdersLoading(false))
    }
  }, [selectedNumber, loadDetail])

  const selectedOrder = customerOrders.find(o => o.orderNumber === selectedOrderNumber) || null
  const selectedOrderItems = selectedOrder?.items || []
  const selectedOrderItem =
    selectedOrderItems.find(i => String(i.id) === String(selectedOrderItemId)) || null

  const handleExceptionAction = async actionType => {
    if (!ticket || !selectedOrderNumber || !selectedOrderItemId) return
    try {
      setExceptionBusy(true)
      setError('')
      setExceptionNotice('')
      const res = await executeTicketExceptionActionApi(ticket.ticketNumber, {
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
      await loadDetail(ticket.ticketNumber)
      await loadTickets()
      onDataChanged?.()
    } catch (err) {
      setError(err.message || 'Could not execute order exception action.')
    } finally {
      setExceptionBusy(false)
    }
  }

  const filtered = tickets.filter(item => {
    const q = search.trim().toLowerCase()
    if (!q) return true

    return [
      item.ticketNumber,
      item.title,
      item.subject,
      item.customerName,
      item.customerEmail,
      item.category,
      item.assignedAgentName,
    ].some(value => String(value ?? '').toLowerCase().includes(q))
  })

  const updateTicket = async action => {
    if (!ticket) return

    try {
      setBusy(true)
      setError('')
      await action()
      setNote('')
      await loadDetail(ticket.ticketNumber)
      await loadTickets()
      onDataChanged?.()
    } catch (err) {
      setError(err.message || 'Could not update ticket.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-gray-900">Support tickets</h2>
          <p className="mt-1 text-sm text-gray-500">
            Formal escalations that need tracking and resolution.
          </p>
        </div>
        <span className="rounded-full bg-gray-100 px-3 py-1.5 text-xs font-semibold text-gray-600">
          {filtered.length} tickets
        </span>
      </div>

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        <input
          value={search}
          onChange={event => setSearch(event.target.value)}
          placeholder="Search ticket or customer..."
          className="rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-primary"
        />

        <select
          value={status}
          onChange={event => setStatus(event.target.value)}
          className="rounded-xl border border-gray-200 bg-white px-3 py-3 text-sm outline-none focus:border-primary"
        >
          <option value="">All statuses</option>
          {statuses.map(item => (
            <option key={item} value={item}>
              {item.replaceAll('_', ' ')}
            </option>
          ))}
        </select>

        <select
          value={priority}
          onChange={event => setPriority(event.target.value)}
          className="rounded-xl border border-gray-200 bg-white px-3 py-3 text-sm outline-none focus:border-primary"
        >
          <option value="">All priorities</option>
          {priorities.map(item => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>

        <select
          value={agentId}
          onChange={event => setAgentId(event.target.value)}
          className="rounded-xl border border-gray-200 bg-white px-3 py-3 text-sm outline-none focus:border-primary"
        >
          <option value="">All agents</option>
          {agents.map(agent => (
            <option key={agent.id} value={agent.id}>
              {agent.name || agent.email}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <div className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
        {loading ? (
          <div className="p-12 text-center text-sm text-gray-500">
            Loading tickets...
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1000px] text-left">
              <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                <tr>
                  <th className="px-4 py-4 font-semibold">Ticket</th>
                  <th className="px-4 py-4 font-semibold">Customer</th>
                  <th className="px-4 py-4 font-semibold">Subject</th>
                  <th className="px-4 py-4 font-semibold">Priority</th>
                  <th className="px-4 py-4 font-semibold">Agent</th>
                  <th className="px-4 py-4 font-semibold">Status</th>
                  <th className="px-4 py-4 font-semibold">Created</th>
                  <th className="px-4 py-4 text-right font-semibold">Action</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100">
                {filtered.map(item => (
                  <tr key={item.ticketNumber} className="hover:bg-gray-50/70">
                    <td className="px-4 py-4">
                      <p className="font-mono text-xs font-semibold text-primary">
                        {item.ticketNumber}
                      </p>
                    </td>

                    <td className="px-4 py-4">
                      <p className="text-sm font-semibold text-gray-900">
                        {item.customerName || `Customer #${item.customerId}`}
                      </p>
                      <p className="mt-1 text-xs text-gray-500">
                        {item.customerEmail || '—'}
                      </p>
                    </td>

                    <td className="max-w-[220px] px-4 py-4">
                      <p className="truncate text-sm font-semibold text-gray-800">
                        {item.title}
                      </p>
                      <p className="mt-1 truncate text-xs text-gray-500">
                        {item.subject || item.category || '—'}
                      </p>
                    </td>

                    <td className="px-4 py-4">
                      <span className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${priorityStyle(item.priority)}`}>
                        {item.priority || 'NORMAL'}
                      </span>
                    </td>

                    <td className="px-4 py-4 text-sm text-gray-600">
                      {item.assignedAgentName || 'Unassigned'}
                    </td>

                    <td className="px-4 py-4">
                      <span className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${statusStyle(item.status)}`}>
                        {String(item.status || '').replaceAll('_', ' ')}
                      </span>
                    </td>

                    <td className="px-4 py-4 text-xs text-gray-500">
                      {dateText(item.createdAt)}
                    </td>

                    <td className="px-4 py-4 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          if (item.conversationId && onOpenConversation) {
                            onOpenConversation(item.conversationId)
                          } else {
                            setSelectedNumber(item.ticketNumber)
                          }
                        }}
                        className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-white hover:opacity-90 shadow-sm"
                      >
                        View
                      </button>
                    </td>
                  </tr>
                ))}

                {!filtered.length && (
                  <tr>
                    <td colSpan={8} className="px-4 py-14 text-center text-sm text-gray-500">
                      No tickets match your filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {selectedNumber && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
          <button
            type="button"
            aria-label="Close ticket details"
            onClick={() => {
              setSelectedNumber('')
              setTicket(null)
            }}
            className="absolute inset-0 cursor-default"
          />

          <aside className="relative z-10 flex h-full w-full max-w-2xl flex-col overflow-y-auto bg-white shadow-2xl">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-gray-100 bg-white px-5 py-4">
              <div>
                <p className="text-xs text-primary">{selectedNumber}</p>
                <h3 className="font-bold text-gray-900">Ticket details</h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedNumber('')
                  setTicket(null)
                }}
                className="rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-600 hover:bg-gray-50"
              >
                Close
              </button>
            </div>

            {detailLoading ? (
              <div className="p-10 text-center text-sm text-gray-500">
                Loading ticket...
              </div>
            ) : ticket ? (
              <div className="space-y-5 p-5">
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h4 className="text-xl font-bold text-gray-900">
                        {ticket.title}
                      </h4>
                      <p className="mt-1 text-sm text-gray-500">
                        {ticket.subject || ticket.category || 'Support request'}
                      </p>
                    </div>
                    {ticket.conversationId && onOpenConversation && (
                      <button
                        type="button"
                        onClick={() => {
                          const convId = ticket.conversationId
                          setSelectedNumber('')
                          setTicket(null)
                          onOpenConversation(convId)
                        }}
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-primary px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:opacity-90"
                      >
                        <span>Open Workspace & Chat</span>
                        <span>→</span>
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-gray-50 p-3">
                    <p className="text-xs text-gray-400">Customer</p>
                    <p className="mt-1 text-sm font-semibold text-gray-800">
                      {ticket.customerName || `Customer #${ticket.customerId}`}
                    </p>
                    <p className="mt-1 break-all text-xs text-gray-500">
                      {ticket.customerEmail}
                    </p>
                  </div>
                  <div className="rounded-xl bg-gray-50 p-3">
                    <p className="text-xs text-gray-400">Created</p>
                    <p className="mt-1 text-sm font-semibold text-gray-800">
                      {dateText(ticket.createdAt)}
                    </p>
                  </div>
                </div>

                <div className="space-y-3">
                  <label className="block text-xs font-semibold text-gray-600">
                    Status
                    <select
                      disabled={busy}
                      value={ticket.status || ''}
                      onChange={event =>
                        updateTicket(() =>
                          updateAdminSupportTicketStatusApi(
                            ticket.ticketNumber,
                            event.target.value,
                            note,
                          ),
                        )
                      }
                      className="mt-1.5 w-full rounded-xl border border-gray-200 bg-white px-3 py-3 text-sm font-normal outline-none focus:border-primary"
                    >
                      {statuses.map(item => (
                        <option key={item} value={item}>
                          {item.replaceAll('_', ' ')}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="block text-xs font-semibold text-gray-600">
                    Priority
                    <select
                      disabled={busy}
                      value={ticket.priority || 'NORMAL'}
                      onChange={event =>
                        updateTicket(() =>
                          updateAdminSupportTicketPriorityApi(
                            ticket.ticketNumber,
                            event.target.value,
                            note,
                          ),
                        )
                      }
                      className="mt-1.5 w-full rounded-xl border border-gray-200 bg-white px-3 py-3 text-sm font-normal outline-none focus:border-primary"
                    >
                      {priorities.map(item => (
                        <option key={item} value={item}>
                          {item}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="block text-xs font-semibold text-gray-600">
                    Assigned agent
                    <select
                      disabled={busy}
                      value={ticket.assignedAgentId || ''}
                      onChange={event =>
                        updateTicket(() =>
                          assignAdminSupportTicketApi(
                            ticket.ticketNumber,
                            event.target.value,
                          ),
                        )
                      }
                      className="mt-1.5 w-full rounded-xl border border-gray-200 bg-white px-3 py-3 text-sm font-normal outline-none focus:border-primary"
                    >
                      <option value="">Unassigned</option>
                      {agents.map(agent => (
                        <option key={agent.id} value={agent.id}>
                          {agent.name || agent.email}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="block text-xs font-semibold text-gray-600">
                    Update note (optional)
                    <textarea
                      rows={2}
                      value={note}
                      onChange={event => setNote(event.target.value)}
                      maxLength={1000}
                      placeholder="Add a note to the ticket activity..."
                      className="mt-1.5 w-full rounded-xl border border-gray-200 px-3 py-3 text-sm font-normal outline-none focus:border-primary"
                    />
                  </label>
                </div>

                {(() => {
                  const executedEvent = (ticket.ticketEvents || []).find(e =>
                    String(e.note || '').startsWith('Support exception '),
                  )
                  const executedException = exceptionNotice || executedEvent?.note || ''
                  const ticketClosed = ['RESOLVED', 'CLOSED'].includes(
                    String(ticket.status || '').toUpperCase(),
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
                        Order exception actions are closed because this ticket is {ticket.status}.
                      </p>
                    )
                  }
                  return null
                })()}
                {!(
                  exceptionNotice ||
                  (ticket.ticketEvents || []).some(e =>
                    String(e.note || '').startsWith('Support exception '),
                  ) ||
                  ['RESOLVED', 'CLOSED'].includes(String(ticket.status || '').toUpperCase())
                ) && (
                    <div className="rounded-2xl border border-amber-200 bg-amber-50/40 p-4 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="text-xs font-bold uppercase tracking-wide text-amber-900">
                            Order Exception Actions
                          </p>
                          <p className="text-xs text-gray-600">
                            Issue an exception Refund, Return, or Replacement even if policy or window restricts it.
                          </p>
                        </div>
                        <div className="flex gap-1.5">
                          {['REFUND', 'RETURN', 'REPLACEMENT'].map(mode => (
                            <button
                              key={mode}
                              type="button"
                              disabled={exceptionBusy}
                              onClick={() => setExceptionAction(mode)}
                              className={`rounded-lg px-2.5 py-1.5 text-xs font-bold transition ${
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
                                  const item = selectedOrderItems.find(i => String(i.id) === nextId)
                                  setExceptionQty(item?.quantity || 1)
                                }}
                                className="mt-1 w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-normal outline-none focus:border-primary"
                              >
                                {selectedOrderItems.map(item => (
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
                                max={selectedOrderItem?.quantity || 1}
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
                                    String(selectedOrder?.paymentMethod || '').toUpperCase() === 'WALLET'
                                      ? 'WALLET_ONLY'
                                      : refundDestination
                                  }
                                  onChange={event => setRefundDestination(event.target.value)}
                                  className="mt-1 w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-normal outline-none focus:border-primary"
                                >
                                  {String(selectedOrder?.paymentMethod || '').toUpperCase() !== 'WALLET' && (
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

                      {exceptionNotice && (
                        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
                          {exceptionNotice}
                        </div>
                      )}
                    </div>
                  )}

                <div className="rounded-2xl border border-gray-100">
                  <div className="border-b border-gray-100 p-4">
                    <h4 className="font-bold text-gray-900">
                      Linked conversation
                    </h4>
                    <p className="mt-1 text-xs text-gray-500">
                      Conversation #{ticket.conversationId}
                    </p>
                  </div>

                  <div className="max-h-80 space-y-3 overflow-y-auto bg-gray-50 p-3">
                    {(ticket.conversation?.messages || []).map(message => (
                      <div
                        key={message.id}
                        className={`flex ${String(message.senderType).toUpperCase() === 'AGENT'
                            ? 'justify-end'
                            : 'justify-start'
                          }`}
                      >
                        <div className={`max-w-[90%] rounded-xl px-3 py-2.5 ${message.internal
                            ? 'border border-amber-200 bg-amber-50 text-amber-950'
                            : String(message.senderType).toUpperCase() === 'AGENT'
                              ? 'bg-primary text-white'
                              : 'border border-gray-100 bg-white text-gray-800'
                          }`}>
                          <p className="text-[10px] font-semibold opacity-70">
                            {message.senderName || message.senderType}
                            {message.internal ? ' · Internal note' : ''}
                          </p>
                          <p className="mt-1 whitespace-pre-wrap break-words text-sm">
                            {message.body}
                          </p>
                          <p className="mt-1 text-right text-[10px] opacity-60">
                            {dateText(message.createdAt)}
                          </p>
                        </div>
                      </div>
                    ))}

                    {!ticket.conversation?.messages?.length && (
                      <p className="py-5 text-center text-xs text-gray-500">
                        No linked messages available.
                      </p>
                    )}
                  </div>
                </div>

                <div className="rounded-2xl border border-gray-100 p-4">
                  <h4 className="font-bold text-gray-900">Ticket activity</h4>
                  <div className="mt-3 space-y-3">
                    {(ticket.ticketEvents || []).map((event, index) => (
                      <div
                        key={event.id || index}
                        className="border-l-2 border-primary/20 pl-3"
                      >
                        <p className="text-xs font-semibold text-gray-700">
                          {String(event.eventType || event.event_type || 'Updated').replaceAll('_', ' ')}
                        </p>
                        <p className="mt-1 text-xs text-gray-500">
                          {event.note || event.newValue || event.new_value || ''}
                        </p>
                        <p className="mt-1 text-[10px] text-gray-400">
                          {dateText(event.createdAt || event.created_at)}
                        </p>
                      </div>
                    ))}
                    {!ticket.ticketEvents?.length && (
                      <p className="text-xs text-gray-500">
                        No ticket activity recorded.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <p className="p-6 text-sm text-gray-500">
                Ticket details unavailable.
              </p>
            )}
          </aside>
        </div>
      )}
    </div>
  )
}