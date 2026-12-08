import { useCallback, useEffect, useRef, useState } from 'react'
import { getToken, resolveUploadUrl } from '../../api'
import { getMyOrdersApi } from '../../services/orderService'
import { getMyServiceBookingsApi } from '../../services/serviceRegistrationService'
import { getMyRegistrationsApi } from '../../services/competitionService'
import { getMyEventRegistrationsApi } from '../../services/eventRegistrationService'

import {
  createSupportConversationApi,
  createSupportTicketApi,
  getSupportConversationApi,
  getSupportTicketApi,
  sendSupportMessageApi,
  escalateSupportConversationApi,
  uploadSupportAttachmentApi,
  openSupportAttachmentApi,
  connectSupportSocket,
} from '../../services/supportService'

const CATEGORIES = [
  { value: 'order', label: 'Order / Delivery' },
  { value: 'service', label: 'Service Booking' },
  { value: 'competition', label: 'Competition Registration' },
  { value: 'event', label: 'Event / Awareness Registration' },
  { value: 'payment', label: 'Payment & Billing' },
  { value: 'product', label: 'Product Inquiry' },
  { value: 'return', label: 'Returns & Refunds' },
  { value: 'account', label: 'Account & Profile' },
  { value: 'wallet', label: 'Wallet & Credits' },
  { value: 'other', label: 'Other' },
]

const inputClass =
  'w-full rounded-xl border border-gray-200 bg-white px-3.5 py-3 text-sm text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-primary focus:ring-2 focus:ring-pink-100'

const emptyForm = {
  title: '',
  subject: '',
  category: '',
  relatedType: '',
  relatedId: '',
  firstMessage: '',
}

const formatTime = value => {
  if (!value) return ''
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? ''
    : date.toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
    })
}

const orderNumber = order =>
  order.orderNumber || order.order_number || `Order #${order.id}`

const orderDate = order =>
  order.createdAt || order.created_at || order.orderDate || order.order_date

const orderTotal = order =>
  order.totalAmount ??
  order.total_amount ??
  order.total ??
  order.grandTotal ??
  null

const isOrderCategory = category =>
  ['order', 'delivery', 'return', 'payment'].includes(
    String(category || '').trim().toLowerCase(),
  )

const conversationClosed = conversation =>
  ['RESOLVED', 'CLOSED'].includes(
    String(conversation?.status || '').toUpperCase(),
  )

const attachmentAllowed = file => {
  const allowedTypes = [
    'image/jpeg',
    'image/png',
    'image/webp',
    'application/pdf',
  ]
  return allowedTypes.includes(file.type) && file.size <= 5 * 1024 * 1024
}

const eventTypeOf = event =>
  String(event?.type || event?.eventType || event?.event_type || '').toUpperCase()

const eventConversationId = event =>
  event?.conversationId ?? event?.conversation_id

const normalizeTicketNumber = ticket =>
  ticket?.ticketNumber || ticket?.ticket_number || ''

export default function SupportChat({
  initialMode = 'new',
  initialConversationId = null,
  initialTicketNumber = '',
  accessToken = '',
  orders = [],
  onDataChanged,
  onViewTickets,
}) {
  const [mode, setMode] = useState(initialMode)
  const [conversation, setConversation] = useState(null)
  const [ticket, setTicket] = useState(null)

  const [loading, setLoading] = useState(initialMode !== 'new')
  const [sending, setSending] = useState(false)
  const [escalating, setEscalating] = useState(false)

  const [message, setMessage] = useState('')
  const [selectedFiles, setSelectedFiles] = useState([])
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [agentTyping, setAgentTyping] = useState(false)
  const [liveConnected, setLiveConnected] = useState(false)

  const [form, setForm] = useState(emptyForm)

  const [customerOrders, setCustomerOrders] = useState(orders || [])
  const [orderMenuOpen, setOrderMenuOpen] = useState(false)
  const [customerServices, setCustomerServices] = useState([])
  const [customerCompetitions, setCustomerCompetitions] = useState([])
  const [customerEvents, setCustomerEvents] = useState([])
  const [loadingItems, setLoadingItems] = useState(false)

  useEffect(() => {
    let active = true
    setLoadingItems(true)
    Promise.allSettled([
      getMyOrdersApi(),
      getMyServiceBookingsApi(),
      getMyRegistrationsApi(),
      getMyEventRegistrationsApi(),
    ]).then(([ordersRes, servicesRes, compsRes, eventsRes]) => {
      if (!active) return
      if (ordersRes.status === 'fulfilled' && Array.isArray(ordersRes.value)) {
        setCustomerOrders(ordersRes.value)
      }
      if (servicesRes.status === 'fulfilled' && Array.isArray(servicesRes.value)) {
        setCustomerServices(servicesRes.value)
      }
      if (compsRes.status === 'fulfilled' && Array.isArray(compsRes.value)) {
        setCustomerCompetitions(compsRes.value)
      }
      if (eventsRes.status === 'fulfilled' && Array.isArray(eventsRes.value)) {
        setCustomerEvents(eventsRes.value)
      }
      setLoadingItems(false)
    })
    return () => {
      active = false
    }
  }, [])

  const socketRef = useRef(null)
  const typingTimerRef = useRef(null)
  const fileInputRef = useRef(null)
  const refreshRef = useRef(null)
  const dataChangedRef = useRef(onDataChanged)
  const conversationIdRef = useRef(null)

  const conversationId = conversation?.id ?? conversation?.conversationId
  const linkedTicket = ticket || conversation?.ticket || null
  const ticketNumber = normalizeTicketNumber(linkedTicket)
  const uploadsEnabled = Boolean(ticketNumber || mode === 'ticket')
  const closed =
    mode === 'ticket'
      ? ['RESOLVED', 'CLOSED'].includes(String(linkedTicket?.status || '').toUpperCase())
      : conversationClosed(conversation)
  const messages = (conversation?.messages || [])
    .filter(item => !item.internal && !item.isInternal && !item.is_internal)
    .slice()
    .sort((a, b) => {
      const aTime = new Date(a.createdAt || a.created_at || 0).getTime()
      const bTime = new Date(b.createdAt || b.created_at || 0).getTime()
      return aTime - bTime
    })
  const attachments = conversation?.attachments || []

  useEffect(() => {
    dataChangedRef.current = onDataChanged
  }, [onDataChanged])

  useEffect(() => {
    conversationIdRef.current = conversationId || null
  }, [conversationId])

  const refreshConversation = useCallback(async () => {
    const id = conversationIdRef.current
    if (!id) return

    try {
      const knownTicketNumber = normalizeTicketNumber(ticket) || initialTicketNumber
      if (mode === 'ticket' && knownTicketNumber) {
        const updatedTicket = await getSupportTicketApi(knownTicketNumber)
        if (Number(conversationIdRef.current) !== Number(id)) return
        setTicket(updatedTicket)
        if (updatedTicket?.conversation) {
          setConversation(updatedTicket.conversation)
        }
        return
      }

      const updated = await getSupportConversationApi(id)
      // Ignore a late response if the customer has moved to another chat.
      if (Number(conversationIdRef.current) !== Number(id)) return
      setConversation(updated)

      const currentTicketNumber = normalizeTicketNumber(ticket || updated?.ticket)
      if (currentTicketNumber) {
        const updatedTicket = await getSupportTicketApi(currentTicketNumber)
        if (Number(conversationIdRef.current) === Number(id)) {
          setTicket(updatedTicket)
          if (mode === 'ticket' && updatedTicket?.conversation) {
            setConversation(updatedTicket.conversation)
          }
        }
      }
    } catch (err) {
      setError(err.message || 'Could not refresh the conversation.')
    }
  }, [ticket, mode, initialTicketNumber])

  useEffect(() => {
    refreshRef.current = refreshConversation
  }, [refreshConversation])

  // Load a conversation or a ticket when the support drawer is opened.
  useEffect(() => {
    let cancelled = false

    const load = async () => {
      setError('')
      setNotice('')
      setConversation(null)
      setTicket(null)
      setMessage('')
      setSelectedFiles([])
      setAgentTyping(false)
      setMode(initialMode)

      if (initialMode === 'new' || initialMode === 'new_ticket') {
        setLoading(false)
        return
      }

      setLoading(true)
      try {
        if (initialMode === 'ticket' && initialTicketNumber) {
          const loadedTicket = await getSupportTicketApi(initialTicketNumber)
          if (!cancelled) {
            setTicket(loadedTicket)
            setConversation(loadedTicket?.conversation || null)
          }
        } else if (initialConversationId) {
          const loadedConversation =
            await getSupportConversationApi(initialConversationId)
          if (!cancelled) setConversation(loadedConversation)
        } else {
          throw new Error('No conversation was selected.')
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || 'Could not load this conversation.')
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    load()
    return () => {
      cancelled = true
    }
  }, [initialMode, initialConversationId, initialTicketNumber])

  // Keep one private-queue connection for the currently open conversation.
  // Callback refs prevent reconnecting whenever a render or parent callback changes.
  useEffect(() => {
    const token = accessToken || getToken()
    if (!conversationId || !token) {
      setLiveConnected(false)
      return undefined
    }

    const socket = connectSupportSocket({
      token,
      onConnected: () => {
        setLiveConnected(true)
        refreshRef.current?.()
      },
      onDisconnected: () => setLiveConnected(false),
      onError: () => setLiveConnected(false),
      onEvent: event => {
        const eventId = eventConversationId(event)
        const activeId = conversationIdRef.current

        if (
          eventId != null &&
          activeId != null &&
          Number(eventId) !== Number(activeId)
        ) {
          return
        }

        const type = eventTypeOf(event)
        if (type === 'TYPING') {
          setAgentTyping(Boolean(event.typing))
          return
        }

        if (
          type === 'MESSAGE' ||
          type === 'CONVERSATION_UPDATED' ||
          type === 'TICKET_UPDATED' ||
          type === 'CONVERSATION_ASSIGNED'
        ) {
          refreshRef.current?.()
          dataChangedRef.current?.()
        }
      },
    })

    socketRef.current = socket

    return () => {
      socket.disconnect()
      if (socketRef.current === socket) socketRef.current = null
      setLiveConnected(false)
    }
  }, [conversationId, accessToken])

  useEffect(
    () => () => {
      if (typingTimerRef.current) clearTimeout(typingTimerRef.current)
      socketRef.current?.publishTyping?.(conversationIdRef.current, false)
    },
    [],
  )

  const updateForm = (name, value) => {
    setForm(previous => ({ ...previous, [name]: value }))
  }

  const startConversation = async event => {
    event.preventDefault()
    if (
      !form.title.trim() ||
      !form.subject.trim() ||
      !form.firstMessage.trim()
    ) {
      return
    }

    try {
      setSending(true)
      setError('')
      setNotice('')

      const relatedType = form.relatedType ? form.relatedType.toUpperCase() : null
      const relatedId = form.relatedId ? Number(form.relatedId) : null

      if (mode === 'new_ticket') {
        const createdTicket = await createSupportTicketApi({
          title: form.title.trim(),
          subject: form.subject.trim(),
          category: form.category.trim() || null,
          relatedType,
          relatedId,
          firstMessage: form.firstMessage.trim(),
          priority: 'NORMAL',
        })

        setTicket(createdTicket)
        setConversation(createdTicket.conversation || null)
        setMode('ticket')
        setNotice(`Support ticket ${createdTicket.ticketNumber || ''} created successfully.`)
        setForm(emptyForm)
        dataChangedRef.current?.()
      } else {
        const created = await createSupportConversationApi({
          title: form.title.trim(),
          subject: form.subject.trim(),
          category: form.category.trim() || null,
          relatedType,
          relatedId,
          firstMessage: form.firstMessage.trim(),
        })

        setConversation(created)
        setTicket(null)
        setMode('conversation')
        setForm(emptyForm)
        dataChangedRef.current?.()
      }
    } catch (err) {
      setError(err.message || (mode === 'new_ticket' ? 'Could not create your ticket.' : 'Could not start your conversation.'))
    } finally {
      setSending(false)
    }
  }

  const addFiles = event => {
    const incoming = Array.from(event.target.files || [])
    const valid = incoming.filter(attachmentAllowed)
    const rejected = incoming.length - valid.length

    if (rejected > 0) {
      setError('Use JPG, PNG, WEBP or PDF files up to 5 MB each.')
    } else {
      setError('')
    }

    setSelectedFiles(previous => [...previous, ...valid].slice(0, 5))
    event.target.value = ''
  }

  const sendMessage = async event => {
    event.preventDefault()
    if (!conversationId || (!message.trim() && selectedFiles.length === 0)) {
      return
    }

    try {
      setSending(true)
      setError('')

      const uploadedAttachments = []
      for (const file of selectedFiles) {
        const uploaded = await uploadSupportAttachmentApi(conversationId, file)
        uploadedAttachments.push(uploaded)
      }

      await sendSupportMessageApi(conversationId, {
        body: message.trim() || 'Shared an attachment.',
        attachmentIds: uploadedAttachments.map(item => item.id),
        internal: false,
      })

      setMessage('')
      setSelectedFiles([])
      setAgentTyping(false)
      if (typingTimerRef.current) clearTimeout(typingTimerRef.current)
      socketRef.current?.publishTyping?.(conversationId, false)

      // Reload from REST using the active mode (ticket vs conversation) so post-escalation messages stay visible.
      if (refreshRef.current) {
        await refreshRef.current()
      } else {
        await refreshConversation()
      }
      dataChangedRef.current?.()
    } catch (err) {
      setError(err.message || 'Could not send your message.')
    } finally {
      setSending(false)
    }
  }

  const escalateConversation = async () => {
    if (!conversationId || ticketNumber) return

    try {
      setEscalating(true)
      setError('')
      setNotice('')

      const createdTicket =
        await escalateSupportConversationApi(conversationId)

      setTicket(createdTicket)
      if (createdTicket?.conversation) {
        setConversation(createdTicket.conversation)
      } else {
        await refreshRef.current?.()
      }

      const createdNumber = normalizeTicketNumber(createdTicket)
      setNotice(
        createdNumber
          ? `Your conversation has been escalated. Ticket ${createdNumber} has been created.`
          : 'Your conversation has been escalated and a support ticket has been created.',
      )
      dataChangedRef.current?.()
    } catch (err) {
      setError(err.message || 'Could not escalate this conversation.')
    } finally {
      setEscalating(false)
    }
  }

  const handleMessageChange = event => {
    const nextMessage = event.target.value
    setMessage(nextMessage)
    if (!conversationId) return

    socketRef.current?.publishTyping?.(conversationId, true)
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current)

    typingTimerRef.current = setTimeout(() => {
      socketRef.current?.publishTyping?.(conversationId, false)
    }, 1200)
  }

  const startNewConversation = () => {
    setConversation(null)
    setTicket(null)
    setMode('new')
    setError('')
    setNotice('')
    setMessage('')
    setSelectedFiles([])
    setAgentTyping(false)
  }

  if (mode === 'new' || mode === 'new_ticket') {
    return (
      <div className="flex h-full min-h-0 flex-col overflow-y-auto bg-[#fffafd]">
        <form onSubmit={startConversation} className="space-y-5 p-5 sm:p-6">
          <div>
            <label className="mb-2 block text-sm font-semibold text-gray-800">
              Title <span className="text-red-500">*</span>
            </label>
            <input
              className={inputClass}
              value={form.title}
              maxLength={160}
              onChange={event => updateForm('title', event.target.value)}
              placeholder="A short title for this conversation"
              required
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-gray-800">
              Subject <span className="text-red-500">*</span>
            </label>
            <input
              className={inputClass}
              value={form.subject}
              maxLength={255}
              onChange={event => updateForm('subject', event.target.value)}
              placeholder="What specifically do you need help with?"
              required
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-gray-800">
              Category
            </label>
            <select
              className={inputClass}
              value={form.category}
              onChange={event => {
                const cat = event.target.value
                updateForm('category', cat)
                if (isOrderCategory(cat)) {
                  updateForm('relatedType', 'ORDER')
                } else if (cat === 'service') {
                  updateForm('relatedType', 'SERVICE')
                } else if (cat === 'competition') {
                  updateForm('relatedType', 'COMPETITION')
                } else if (cat === 'event') {
                  updateForm('relatedType', 'EVENT')
                } else {
                  updateForm('relatedType', '')
                }
                updateForm('relatedId', '')
              }}
            >
              <option value="">Select a category...</option>
              {CATEGORIES.map(cat => (
                <option key={cat.value} value={cat.value}>
                  {cat.label}
                </option>
              ))}
            </select>
          </div>

          {form.relatedType === 'ORDER' && (
            <div className="rounded-xl border border-pink-100 bg-pink-50/40 p-4">
              <label className="mb-2 block text-sm font-semibold text-gray-800">
                Related order
              </label>
              {(() => {
                const selectedOrder = customerOrders.find(
                  o => String(o.id) === String(form.relatedId),
                )
                const selectedFirst = Array.isArray(selectedOrder?.items)
                  ? selectedOrder.items[0]
                  : null
                const selectedExtra = Math.max(
                  0,
                  (Array.isArray(selectedOrder?.items) ? selectedOrder.items.length : 0) - 1,
                )
                const selectedLabel = selectedOrder
                  ? selectedFirst?.productName
                    ? `${selectedFirst.productName}${selectedExtra > 0 ? ` + ${selectedExtra} more` : ''}`
                    : orderNumber(selectedOrder)
                  : 'Select an order (optional)'

                return (
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setOrderMenuOpen(open => !open)}
                      className={`${inputClass} flex items-center justify-between gap-2 text-left`}
                    >
                      <span className="flex min-w-0 flex-1 items-center gap-2.5">
                        {selectedOrder ? (
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center overflow-hidden rounded-md bg-pink-50 text-primary">
                            {selectedFirst?.imageUrl ? (
                              <img
                                src={resolveUploadUrl(selectedFirst.imageUrl)}
                                alt={selectedFirst.productName || 'Order item'}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.7">
                                <path d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                              </svg>
                            )}
                          </span>
                        ) : null}
                        <span className={`truncate ${selectedOrder ? 'text-gray-900 font-medium' : 'text-gray-400'}`}>
                          {selectedLabel}
                        </span>
                      </span>
                      <svg
                        viewBox="0 0 24 24"
                        className={`h-4 w-4 shrink-0 text-gray-400 transition-transform ${orderMenuOpen ? 'rotate-180' : ''}`}
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                      >
                        <path d="m6 9 6 6 6-6" />
                      </svg>
                    </button>

                    {orderMenuOpen && (
                      <div className="absolute z-20 mt-1.5 max-h-60 w-full overflow-y-auto rounded-xl border border-gray-200 bg-white py-1 shadow-lg">
                        <button
                          type="button"
                          onClick={() => {
                            updateForm('relatedId', '')
                            setOrderMenuOpen(false)
                          }}
                          className={`flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm hover:bg-pink-50/60 ${!form.relatedId ? 'bg-pink-50 font-semibold text-primary' : 'text-gray-500'
                            }`}
                        >
                          Select an order (optional)
                        </button>
                        {customerOrders.map(order => {
                          const items = Array.isArray(order.items) ? order.items : []
                          const first = items[0]
                          const extra = Math.max(0, items.length - 1)
                          const nameLabel = first?.productName
                            ? `${first.productName}${extra > 0 ? ` + ${extra} more` : ''}`
                            : orderNumber(order)
                          const isSelected = String(order.id) === String(form.relatedId)

                          return (
                            <button
                              key={order.id}
                              type="button"
                              onClick={() => {
                                updateForm('relatedId', String(order.id))
                                setOrderMenuOpen(false)
                              }}
                              className={`flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm hover:bg-pink-50/60 ${isSelected ? 'bg-pink-50 font-semibold text-primary' : 'text-gray-800'
                                }`}
                            >
                              <span className="flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-md border border-gray-100 bg-pink-50 text-primary">
                                {first?.imageUrl ? (
                                  <img
                                    src={resolveUploadUrl(first.imageUrl)}
                                    alt={first.productName || 'Order item'}
                                    className="h-full w-full object-cover"
                                  />
                                ) : (
                                  <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.7">
                                    <path d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                                  </svg>
                                )}
                              </span>
                              <span className="min-w-0 flex-1 truncate">{nameLabel}</span>
                            </button>
                          )
                        })}
                      </div>
                    )}
                  </div>
                )
              })()}
              {customerOrders.length === 0 && !loadingItems && (
                <p className="mt-2 text-xs text-amber-700">
                  No orders found on your account.
                </p>
              )}

              {/* Order Preview Card */}
              {(() => {
                const selected = customerOrders.find(o => String(o.id) === String(form.relatedId))
                if (!selected) return null
                const items = Array.isArray(selected.items) ? selected.items : []
                const first = items[0]
                const extra = Math.max(0, items.length - 1)
                return (
                  <div className="mt-3 flex items-start gap-3 rounded-xl border border-pink-200 bg-white p-3 shadow-sm">
                    <div className="relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-pink-50 text-primary">
                      {first?.imageUrl ? (
                        <img
                          src={resolveUploadUrl(first.imageUrl)}
                          alt={first.productName || 'Order item'}
                          className="h-full w-full object-cover"
                          onError={e => {
                            e.currentTarget.style.display = 'none'
                            e.currentTarget.nextElementSibling?.classList.remove('hidden')
                          }}
                        />
                      ) : null}
                      <svg
                        viewBox="0 0 24 24"
                        className={`h-7 w-7 ${first?.imageUrl ? 'hidden' : ''}`}
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.5"
                      >
                        <path d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                      </svg>
                      {extra > 0 && (
                        <div className="absolute inset-0 flex items-center justify-center bg-black/40 text-[10px] font-bold text-white">
                          +{extra}
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-xs text-gray-900">{orderNumber(selected)}</span>
                        <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 border border-emerald-200">
                          {selected.orderStatus || 'PLACED'}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs font-medium text-gray-700 truncate">
                        {first?.productName || 'Order Items'}
                        {extra > 0 && ` + ${extra} other item${extra > 1 ? 's' : ''}`}
                      </p>
                      <div className="mt-1 flex items-center gap-3 text-[11px] text-gray-500">
                        <span>Total: ₹{Number(orderTotal(selected) || 0).toLocaleString('en-IN')}</span>
                        <span>·</span>
                        <span>{selected.paymentMethod || 'Online'} ({selected.paymentStatus || 'Pending'})</span>
                      </div>
                    </div>
                  </div>
                )
              })()}
            </div>
          )}

          {form.relatedType === 'SERVICE' && (
            <div className="rounded-xl border border-pink-100 bg-pink-50/40 p-4">
              <label className="mb-2 block text-sm font-semibold text-gray-800">
                Related service booking
              </label>
              <select
                className={inputClass}
                value={form.relatedId}
                onChange={event => updateForm('relatedId', event.target.value)}
              >
                <option value="">Select a service booking (optional)</option>
                {customerServices.map(srv => (
                  <option key={srv.id} value={srv.id}>
                    {srv.registrationNo || `Booking #${srv.id}`} - {srv.serviceName || srv.serviceTitle || 'Service'} ({srv.status || 'BOOKED'})
                  </option>
                ))}
              </select>
              {customerServices.length === 0 && !loadingItems && (
                <p className="mt-2 text-xs text-amber-700">
                  No service bookings found on your account.
                </p>
              )}

              {/* Service Preview Card */}
              {(() => {
                const selected = customerServices.find(s => String(s.id) === String(form.relatedId))
                if (!selected) return null
                return (
                  <div className="mt-3 flex items-start gap-3 rounded-xl border border-pink-200 bg-white p-3 shadow-sm">
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-pink-50 text-primary">
                      <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="1.5">
                        <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
                        <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
                        <line x1="12" y1="22.08" x2="12" y2="12" />
                      </svg>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-xs text-gray-900">{selected.registrationNo || `Service #${selected.id}`}</span>
                        <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700 border border-blue-200">
                          {selected.status || 'BOOKED'}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs font-medium text-gray-700 truncate">
                        {selected.serviceName || selected.serviceTitle || 'Booked Service'}
                      </p>
                      <div className="mt-1 flex items-center gap-3 text-[11px] text-gray-500">
                        {selected.bookingDate && <span>Date: {new Date(selected.bookingDate).toLocaleDateString('en-IN')}</span>}
                        {selected.amount && <span>· Amount: ₹{Number(selected.amount).toLocaleString('en-IN')}</span>}
                      </div>
                    </div>
                  </div>
                )
              })()}
            </div>
          )}

          {form.relatedType === 'COMPETITION' && (
            <div className="rounded-xl border border-pink-100 bg-pink-50/40 p-4">
              <label className="mb-2 block text-sm font-semibold text-gray-800">
                Related competition registration
              </label>
              <select
                className={inputClass}
                value={form.relatedId}
                onChange={event => updateForm('relatedId', event.target.value)}
              >
                <option value="">Select a competition registration (optional)</option>
                {customerCompetitions.map(comp => (
                  <option key={comp.id || comp.registrationNo} value={comp.id || comp.competitionId || comp.registrationNo}>
                    {comp.registrationNo || `Comp #${comp.id}`} - {comp.competitionName || 'Competition'} ({comp.status || 'REGISTERED'})
                  </option>
                ))}
              </select>
              {customerCompetitions.length === 0 && !loadingItems && (
                <p className="mt-2 text-xs text-amber-700">
                  No competition registrations found on your account.
                </p>
              )}

              {/* Competition Preview Card */}
              {(() => {
                const selected = customerCompetitions.find(c => String(c.id || c.competitionId || c.registrationNo) === String(form.relatedId))
                if (!selected) return null
                return (
                  <div className="mt-3 flex items-start gap-3 rounded-xl border border-pink-200 bg-white p-3 shadow-sm">
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-pink-50 text-primary">
                      <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="1.5">
                        <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
                        <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
                        <path d="M4 22h16" />
                        <path d="M10 14.66V17c0 .55-.45 1-1 1H7" />
                        <path d="M14 14.66V17c0 .55.45 1 1 1h2" />
                        <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
                      </svg>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-xs text-gray-900">{selected.registrationNo || `Registration #${selected.id}`}</span>
                        <span className="rounded-full bg-purple-50 px-2 py-0.5 text-[10px] font-bold text-purple-700 border border-purple-200">
                          {selected.status || 'REGISTERED'}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs font-medium text-gray-700 truncate">
                        {selected.competitionName || 'Competition'}
                      </p>
                      <div className="mt-1 flex items-center gap-3 text-[11px] text-gray-500">
                        {selected.applicantName && <span>Applicant: {selected.applicantName}</span>}
                        {selected.amount && <span>· Fee: ₹{Number(selected.amount).toLocaleString('en-IN')}</span>}
                      </div>
                    </div>
                  </div>
                )
              })()}
            </div>
          )}

          {form.relatedType === 'EVENT' && (
            <div className="rounded-xl border border-pink-100 bg-pink-50/40 p-4">
              <label className="mb-2 block text-sm font-semibold text-gray-800">
                Related event registration
              </label>
              <select
                className={inputClass}
                value={form.relatedId}
                onChange={event => updateForm('relatedId', event.target.value)}
              >
                <option value="">Select an event registration (optional)</option>
                {customerEvents.map(evt => (
                  <option key={evt.id || evt.registrationNo} value={evt.id || evt.eventId || evt.registrationNo}>
                    {evt.registrationNo || `Event #${evt.id}`} - {evt.eventTitle || evt.eventName || 'Event'} ({evt.status || 'REGISTERED'})
                  </option>
                ))}
              </select>
              {customerEvents.length === 0 && !loadingItems && (
                <p className="mt-2 text-xs text-amber-700">
                  No event registrations found on your account.
                </p>
              )}

              {/* Event Preview Card */}
              {(() => {
                const selected = customerEvents.find(e => String(e.id || e.eventId || e.registrationNo) === String(form.relatedId))
                if (!selected) return null
                return (
                  <div className="mt-3 flex items-start gap-3 rounded-xl border border-pink-200 bg-white p-3 shadow-sm">
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-pink-50 text-primary">
                      <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="1.5">
                        <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                        <line x1="16" y1="2" x2="16" y2="6" />
                        <line x1="8" y1="2" x2="8" y2="6" />
                        <line x1="3" y1="10" x2="21" y2="10" />
                      </svg>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-xs text-gray-900">{selected.registrationNo || `Event #${selected.id}`}</span>
                        <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 border border-emerald-200">
                          {selected.status || 'REGISTERED'}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs font-medium text-gray-700 truncate">
                        {selected.eventTitle || selected.eventName || 'Awareness Event'}
                      </p>
                      <div className="mt-1 flex items-center gap-3 text-[11px] text-gray-500">
                        {selected.applicantName && <span>Attendee: {selected.applicantName}</span>}
                        {selected.amount && <span>· Fee: ₹{Number(selected.amount).toLocaleString('en-IN')}</span>}
                      </div>
                    </div>
                  </div>
                )
              })()}
            </div>
          )}

          <div>
            <label className="mb-2 block text-sm font-semibold text-gray-800">
              How can we help? <span className="text-red-500">*</span>
            </label>
            <textarea
              className={`${inputClass} min-h-36 resize-y`}
              rows={5}
              maxLength={10000}
              value={form.firstMessage}
              onChange={event =>
                updateForm('firstMessage', event.target.value)
              }
              placeholder="Describe your question or issue..."
              required
            />
            <p className="mt-1 text-right text-[11px] text-gray-400">
              {form.firstMessage.length}/10000
            </p>
          </div>

          {error && (
            <div className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <div className="rounded-xl border border-gray-100 bg-gray-50 p-4">
            <p className="text-xs leading-5 text-gray-600">
              {mode === 'new_ticket'
                ? 'Submitting this form immediately registers an official ticket with our support agents.'
                : 'Starting a conversation does not create a support ticket. You can request formal escalation later from inside the chat.'}
            </p>
          </div>

          <button
            type="submit"
            disabled={
              sending ||
              !form.title.trim() ||
              !form.subject.trim() ||
              !form.firstMessage.trim()
            }
            className="w-full rounded-xl bg-primary px-5 py-3.5 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {sending
              ? mode === 'new_ticket'
                ? 'Creating ticket...'
                : 'Starting conversation...'
              : mode === 'new_ticket'
                ? 'Create support ticket'
                : 'Start conversation'}
          </button>
        </form>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center bg-[#fffafd] text-sm text-gray-500">
        Loading your conversation...
      </div>
    )
  }

  if (!conversation) {
    return (
      <div className="flex h-full flex-col items-center justify-center bg-[#fffafd] p-6 text-center">
        <p className="text-sm text-red-600">
          {error || 'This conversation could not be loaded.'}
        </p>
        <button
          type="button"
          onClick={startNewConversation}
          className="mt-3 text-sm font-semibold text-primary hover:underline"
        >
          Start a new conversation
        </button>
      </div>
    )
  }

  return (
    <div className="flex h-full min-h-0 min-w-0 flex-col overflow-hidden bg-[#fffafd]">
      <div className="shrink-0 border-b border-pink-100 bg-white px-5 py-3">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="truncate text-sm font-bold text-[#2a1245]">
              {conversation.title || 'Customer support'}
            </h2>
            {conversation.subject && (
              <p className="truncate text-xs text-gray-500">
                {conversation.subject}
              </p>
            )}
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-pink-50 px-2 py-0.5 text-[10px] font-semibold text-primary">
                {String((mode === 'ticket' ? linkedTicket?.status : conversation.status) || 'OPEN').replaceAll('_', ' ')}
              </span>
              {ticketNumber && (
                <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                  Ticket created
                </span>
              )}
              <span className="flex items-center gap-1 text-[10px] text-gray-400">
                <span
                  className={`h-1.5 w-1.5 rounded-full ${liveConnected ? 'bg-emerald-500' : 'bg-gray-300'
                    }`}
                />
                {liveConnected ? 'Live' : 'Saved'}
              </span>
              {conversation.assignedAgentName && (
                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${conversation.assignedAgentOnline
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                    : 'border-gray-200 bg-gray-50 text-gray-500'
                    }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${conversation.assignedAgentOnline ? 'bg-emerald-500' : 'bg-gray-400'
                      }`}
                  />
                  {conversation.assignedAgentName} · {conversation.assignedAgentOnline ? 'Online' : 'Offline'}
                </span>
              )}
              {conversation.relatedType && conversation.relatedId && (
                <span className="inline-flex items-center gap-1 rounded-full bg-purple-50 px-2 py-0.5 text-[10px] font-semibold text-purple-700 border border-purple-200">
                  <span>Linked:</span>
                  <span>{conversation.relatedType} #{conversation.relatedId}</span>
                </span>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onViewTickets}
            className="shrink-0 rounded-lg border border-pink-100 px-2.5 py-1.5 text-xs font-semibold text-primary hover:bg-pink-50"
          >
            My tickets
          </button>
        </div>
      </div>

      <div className="min-h-0 min-w-0 flex-1 space-y-4 overflow-y-auto overflow-x-hidden px-4 py-5 sm:px-6">
        {messages.length === 0 ? (
          <div className="rounded-2xl border border-pink-100 bg-white p-4 text-sm text-gray-500">
            No messages are available yet.
          </div>
        ) : (
          messages.map(item => {
            const senderType = String(
              item.senderType || item.sender_type || '',
            ).toUpperCase()
            const messageType = String(
              item.messageType || item.message_type || '',
            ).toUpperCase()
            if (senderType === 'SYSTEM' || messageType === 'SYSTEM') {
              return (
                <div key={item.id} className="flex justify-center py-1">
                  <span className="rounded-full bg-gray-100 px-3.5 py-1 text-[11px] font-medium text-gray-500">
                    {item.body}
                  </span>
                </div>
              )
            }
            const own = senderType === 'CUSTOMER'
            const senderLabel = own
              ? 'You'
              : senderType === 'BOT'
                ? 'LuviaB Assistant'
                : item.senderName || item.sender_name || 'LuviaB Customer Care'

            const messageAttachments = attachments.filter(
              attachment =>
                Number(attachment.messageId ?? attachment.message_id) ===
                Number(item.id),
            )

            return (
              <div
                key={item.id}
                className={`flex w-full ${own ? 'justify-end' : 'justify-start'
                  }`}
              >
                <div
                  className={`w-fit min-w-[80px] max-w-[88%] [overflow-wrap:anywhere] rounded-2xl px-3.5 py-2.5 shadow-sm sm:max-w-[82%] ${own
                    ? 'rounded-br-md bg-primary text-white'
                    : 'rounded-bl-md border border-pink-100 bg-white text-gray-800'
                    }`}
                >
                  <p
                    className={`text-[10px] font-semibold ${own ? 'text-white/70' : 'text-primary'
                      }`}
                  >
                    {senderLabel}
                  </p>
                  <p className="mt-1 whitespace-pre-wrap text-sm leading-6">
                    {item.body}
                  </p>

                  {messageAttachments.length > 0 && (
                    <div className="mt-3 space-y-2">
                      {messageAttachments.map(attachment => {
                        const isImage = String(
                          attachment.contentType || '',
                        ).startsWith('image/')
                        return (
                          <button
                            key={attachment.id}
                            type="button"
                            onClick={async () => {
                              try {
                                await openSupportAttachmentApi(attachment.id)
                              } catch {
                                /* ignore */
                              }
                            }}
                            className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs text-left transition ${own
                              ? 'bg-white/15 hover:bg-white/25'
                              : 'bg-pink-50 hover:bg-pink-100'
                              }`}
                            title="Click to view attachment"
                          >
                            <span className="shrink-0 text-base">
                              {isImage ? '🖼️' : '📄'}
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block truncate font-semibold">
                                {attachment.originalFilename ||
                                  attachment.original_filename ||
                                  'Attachment'}
                              </span>
                              <span
                                className={
                                  own ? 'text-white/70' : 'text-gray-500'
                                }
                              >
                                {Math.max(
                                  1,
                                  Math.round(
                                    Number(
                                      attachment.sizeBytes ??
                                      attachment.size_bytes ??
                                      0,
                                    ) / 1024,
                                  ),
                                )}{' '}
                                KB · {isImage ? 'Preview' : 'View / Download'}
                              </span>
                            </span>
                            <svg
                              viewBox="0 0 24 24"
                              className="h-3.5 w-3.5 shrink-0 opacity-70"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2"
                            >
                              <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14 21 3" />
                            </svg>
                          </button>
                        )
                      })}
                    </div>
                  )}

                  <p
                    className={`mt-2 text-right text-[10px] ${own ? 'text-white/60' : 'text-gray-400'
                      }`}
                  >
                    {formatTime(item.createdAt || item.created_at)}
                  </p>
                </div>
              </div>
            )
          })
        )}

        {agentTyping && (
          <div className="w-fit rounded-2xl rounded-bl-md border border-pink-100 bg-white px-4 py-3 text-xs text-gray-500">
            Customer care is typing...
          </div>
        )}
      </div>

      {(error || notice) && (
        <div
          className={`shrink-0 border-t px-4 py-2 text-xs ${error
            ? 'border-red-100 bg-red-50 text-red-700'
            : 'border-emerald-100 bg-emerald-50 text-emerald-700'
            }`}
        >
          {error || notice}
        </div>
      )}

      {!ticketNumber && !closed && (
        <div className="shrink-0 border-t border-pink-100 bg-white px-4 py-3 sm:px-5">
          <button
            type="button"
            disabled={escalating}
            onClick={escalateConversation}
            className="text-xs font-semibold text-primary hover:underline disabled:opacity-50"
          >
            {escalating
              ? 'Creating ticket...'
              : 'Need formal support? Escalate this conversation'}
          </button>
        </div>
      )}

      {closed ? (
        <div className="shrink-0 border-t border-gray-100 bg-white p-4 text-center">
          {ticketNumber && mode !== 'ticket' ? (
            <>
              <p className="text-sm text-gray-600">
                This conversation was escalated to Ticket{' '}
                <span className="font-semibold text-gray-900">{ticketNumber}</span>{' '}
                and closed.
              </p>
              <div className="mt-2.5 flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      const fullTicket = await getSupportTicketApi(ticketNumber)
                      setTicket(fullTicket)
                      if (fullTicket?.conversation) {
                        setConversation(fullTicket.conversation)
                      }
                    } catch {
                      setTicket(linkedTicket)
                    }
                    setMode('ticket')
                  }}
                  className="rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-white hover:opacity-90"
                >
                  Open Ticket {ticketNumber}
                </button>
                <button
                  type="button"
                  onClick={onViewTickets}
                  className="rounded-xl border border-pink-200 px-4 py-2 text-xs font-semibold text-primary hover:bg-pink-50"
                >
                  My tickets
                </button>
              </div>
            </>
          ) : (
            <>
              <p className="text-sm text-gray-500">
                This {mode === 'ticket' ? 'ticket' : 'conversation'} is{' '}
                {String(
                  mode === 'ticket' ? linkedTicket?.status : conversation.status,
                ).toLowerCase()}
                .
              </p>
              <button
                type="button"
                onClick={startNewConversation}
                className="mt-2 text-sm font-semibold text-primary hover:underline"
              >
                Start a new conversation
              </button>
            </>
          )}
        </div>
      ) : (
        <form
          onSubmit={sendMessage}
          className="shrink-0 border-t border-gray-100 bg-white p-4 sm:p-5"
        >
          {selectedFiles.length > 0 && (
            <div className="mb-3 space-y-2">
              {selectedFiles.map((file, index) => (
                <div
                  key={`${file.name}-${index}`}
                  className="flex items-center justify-between gap-3 rounded-lg border border-gray-100 bg-gray-50 px-3 py-2"
                >
                  <span className="min-w-0 truncate text-xs text-gray-600">
                    {file.name}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedFiles(previous =>
                        previous.filter((_, fileIndex) => fileIndex !== index),
                      )
                    }
                    className="shrink-0 text-xs font-semibold text-red-600"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="flex min-w-0 items-end gap-2">
            {uploadsEnabled && (
              <>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  aria-label="Attach files"
                  className="flex h-[48px] w-[48px] shrink-0 items-center justify-center rounded-xl border border-pink-100 text-primary transition hover:bg-pink-50"
                >
                  <svg
                    viewBox="0 0 24 24"
                    className="h-5 w-5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                  >
                    <path d="M12 16V4m-4 4 4-4 4 4M4 16v4h16v-4" />
                  </svg>
                </button>

                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept=".jpg,.jpeg,.png,.webp,.pdf"
                  className="hidden"
                  onChange={addFiles}
                />
              </>
            )}

            <textarea
              className={`${inputClass} h-[48px] min-h-[48px] min-w-0 max-h-36 flex-1 resize-y py-3 leading-5`}
              rows={1}
              maxLength={10000}
              placeholder="Write your message..."
              value={message}
              onChange={handleMessageChange}
            />

            <button
              type="submit"
              disabled={
                sending || (!message.trim() && selectedFiles.length === 0)
              }
              className="flex h-[48px] shrink-0 items-center justify-center rounded-xl bg-primary px-5 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-50"
            >
              {sending ? 'Sending...' : 'Send'}
            </button>
          </div>

          <p className="mt-2 text-[10px] text-gray-400">
            {uploadsEnabled
              ? 'JPG, PNG, WEBP or PDF · Up to 5 files · 5 MB each'
              : 'File uploads are enabled once this conversation is escalated to a support ticket'}
          </p>
        </form>
      )}
    </div>
  )
}
