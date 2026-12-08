
import { api, apiForm, apiBlob } from '../api'

// Change this import path if your admin api.js is not at src/api.js.

const value = (item, camel, snake = camel) =>
  item?.[camel] ?? item?.[snake] ?? null

export const normalizeAdminMessage = item => ({
  id: value(item, 'id'),
  conversationId: value(item, 'conversationId', 'conversation_id'),
  senderId: value(item, 'senderId', 'sender_id'),
  senderType: value(item, 'senderType', 'sender_type'),
  senderName: value(item, 'senderName', 'sender_name'),
  messageType: value(item, 'messageType', 'message_type'),
  body: value(item, 'body') || '',
  internal: Boolean(value(item, 'internal', 'is_internal')),
  createdAt: value(item, 'createdAt', 'created_at'),
})

export const normalizeAdminConversation = item => {
  if (!item) return null

  return {
    id: value(item, 'id'),
    customerId: value(item, 'customerId', 'customer_id'),
    customerName: value(item, 'customerName', 'customer_name'),
    customerEmail: value(item, 'customerEmail', 'customer_email'),
    title: value(item, 'title') || 'Support conversation',
    subject: value(item, 'subject'),
    category: value(item, 'category'),
    relatedType: value(item, 'relatedType', 'related_type'),
    relatedId: value(item, 'relatedId', 'related_id'),
    status: value(item, 'status'),
    handlingMode: value(item, 'handlingMode', 'handling_mode'),
    assignedAgentId: value(item, 'assignedAgentId', 'assigned_agent_id'),
    assignedAgentName: value(item, 'assignedAgentName', 'assigned_agent_name'),
    assignedAgentOnline: Boolean(value(item, 'assignedAgentOnline', 'assigned_agent_online')),
    customerOnline: Boolean(value(item, 'customerOnline', 'customer_online')),
    lastMessage: value(item, 'lastMessage', 'last_message'),
    lastMessageAt: value(item, 'lastMessageAt', 'last_message_at'),
    createdAt: value(item, 'createdAt', 'created_at'),
    updatedAt: value(item, 'updatedAt', 'updated_at'),
    messages: Array.isArray(item.messages)
      ? item.messages.map(normalizeAdminMessage)
      : [],
    attachments: item.attachments || [],
    events: item.events || [],
    ticket: item.ticket || null,
    ticketNumber: value(item, 'ticketNumber', 'ticket_number') || item.ticket?.ticketNumber || item.ticket?.ticket_number || null,
    ticketStatus: value(item, 'ticketStatus', 'ticket_status') || item.ticket?.status || null,
    ticketPriority: value(item, 'ticketPriority', 'ticket_priority') || item.ticket?.priority || null,
  }
}

export const normalizeAdminTicket = item => {
  if (!item) return null

  return {
    id: value(item, 'id'),
    ticketNumber: value(item, 'ticketNumber', 'ticket_number'),
    conversationId: value(item, 'conversationId', 'conversation_id'),
    customerId: value(item, 'customerId', 'customer_id'),
    customerName: value(item, 'customerName', 'customer_name'),
    customerEmail: value(item, 'customerEmail', 'customer_email'),
    title: value(item, 'title') || 'Support ticket',
    subject: value(item, 'subject'),
    category: value(item, 'category'),
    priority: value(item, 'priority'),
    status: value(item, 'status'),
    assignedAgentId: value(item, 'assignedAgentId', 'assigned_agent_id'),
    assignedAgentName: value(item, 'assignedAgentName', 'assigned_agent_name'),
    assignedAgentOnline: Boolean(value(item, 'assignedAgentOnline', 'assigned_agent_online')),
    customerOnline: Boolean(value(item, 'customerOnline', 'customer_online')),
    createdAt: value(item, 'createdAt', 'created_at'),
    updatedAt: value(item, 'updatedAt', 'updated_at'),
    conversation: item.conversation
      ? normalizeAdminConversation(item.conversation)
      : null,
    ticketEvents: item.ticketEvents || item.ticket_events || [],
  }
}

const queryString = params => {
  const query = new URLSearchParams()

  Object.entries(params || {}).forEach(([key, val]) => {
    if (val !== undefined && val !== null && val !== '') {
      query.set(key, String(val))
    }
  })

  const text = query.toString()
  return text ? `?${text}` : ''
}

// Dashboard
export async function getAdminSupportDashboardApi() {
  return api('/api/admin/support/dashboard')
}

// Agents
export async function getAdminSupportAgentsApi() {
  const data = await api('/api/admin/support/agents')
  return Array.isArray(data) ? data : []
}

// Conversations
export async function getAdminSupportConversationsApi(params = {}) {
  const data = await api(
    `/api/admin/support/conversations${queryString({
      status: params.status,
      agentId: params.agentId,
    })}`,
  )

  return Array.isArray(data)
    ? data.map(normalizeAdminConversation)
    : []
}

export async function getAdminSupportConversationApi(id) {
  const data = await api(`/api/admin/support/conversations/${id}`)
  return normalizeAdminConversation(data)
}

export async function getAdminSupportMessagesApi(id) {
  const data = await api(`/api/admin/support/conversations/${id}/messages`)
  return Array.isArray(data) ? data.map(normalizeAdminMessage) : []
}

export async function sendAdminSupportMessageApi(id, request) {
  const data = await api(`/api/admin/support/conversations/${id}/messages`, {
    method: 'POST',
    body: request,
  })

  return data
}

export async function assignAdminSupportConversationApi(id, agentId) {
  return api(`/api/admin/support/conversations/${id}/assignment`, {
    method: 'PATCH',
    body: { agentId: agentId ? Number(agentId) : null },
  })
}

export async function updateAdminSupportConversationStatusApi(
  id,
  status,
  note = '',
) {
  return api(`/api/admin/support/conversations/${id}/status`, {
    method: 'PATCH',
    body: { status, note },
  })
}

// Conversation attachments
export async function uploadAdminSupportAttachmentApi(id, file) {
  const formData = new FormData()
  formData.append('file', file)

  return apiForm(
    `/api/admin/support/conversations/${id}/attachments`,
    formData,
  )
}

export async function downloadAdminSupportAttachmentApi(id) {
  return apiBlob(`/api/admin/support/attachments/${id}`)
}

/**
 * Open an admin attachment: images/PDFs preview in a new tab; others download.
 */
export async function openAdminSupportAttachmentApi(attachmentId, filename = 'attachment', contentType = '') {
  const blob = await apiBlob(`/api/admin/support/attachments/${attachmentId}`)
  const resolvedContentType = blob.type || contentType
  const url = URL.createObjectURL(blob)
  const isPreviewable =
    resolvedContentType.startsWith('image/') || resolvedContentType === 'application/pdf'

  if (isPreviewable) {
    window.open(url, '_blank', 'noopener')
    setTimeout(() => URL.revokeObjectURL(url), 30_000)
  } else {
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    setTimeout(() => URL.revokeObjectURL(url), 5_000)
  }
}

// Tickets
export async function getAdminSupportTicketsApi(params = {}) {
  const data = await api(
    `/api/admin/support/tickets${queryString({
      status: params.status,
      priority: params.priority,
      agentId: params.agentId,
    })}`,
  )

  return Array.isArray(data) ? data.map(normalizeAdminTicket) : []
}

export async function getAdminSupportTicketApi(ticketNumber) {
  const data = await api(
    `/api/admin/support/tickets/${encodeURIComponent(ticketNumber)}`,
  )

  return normalizeAdminTicket(data)
}

export async function updateAdminSupportTicketStatusApi(
  ticketNumber,
  status,
  note = '',
) {
  return api(
    `/api/admin/support/tickets/${encodeURIComponent(ticketNumber)}/status`,
    {
      method: 'PATCH',
      body: { status, note },
    },
  )
}

export async function updateAdminSupportTicketPriorityApi(
  ticketNumber,
  priority,
  note = '',
) {
  return api(
    `/api/admin/support/tickets/${encodeURIComponent(ticketNumber)}/priority`,
    {
      method: 'PATCH',
      body: { priority, note },
    },
  )
}

export async function assignAdminSupportTicketApi(ticketNumber, agentId) {
  return api(
    `/api/admin/support/tickets/${encodeURIComponent(ticketNumber)}/assignment`,
    {
      method: 'PATCH',
      body: { agentId: agentId ? Number(agentId) : null },
    },
  )
}

export async function getTicketCustomerOrdersApi(ticketNumber) {
  const data = await api(
    `/api/admin/support/tickets/${encodeURIComponent(ticketNumber)}/customer-orders`,
  )
  return Array.isArray(data) ? data : []
}

export async function executeTicketExceptionActionApi(ticketNumber, payload) {
  return api(
    `/api/admin/support/tickets/${encodeURIComponent(ticketNumber)}/exception-action`,
    {
      method: 'POST',
      body: payload,
    },
  )
}
