
import { Client } from '@stomp/stompjs'
import { api, apiForm, apiBlob } from '../api'

// --------------------------------------------------
// Response normalizers
// --------------------------------------------------

const value = (item, camel, snake = camel) =>
  item?.[camel] ?? item?.[snake] ?? null

const normalizeMessage = item => ({
  id: value(item, 'id'),
  conversationId: value(item, 'conversationId', 'conversation_id'),
  senderId: value(item, 'senderId', 'sender_id'),
  senderType: value(item, 'senderType', 'sender_type'),
  messageType: value(item, 'messageType', 'message_type'),
  senderName: value(item, 'senderName', 'sender_name'),
  body: value(item, 'body') || '',
  internal: Boolean(value(item, 'internal', 'is_internal')),
  createdAt: value(item, 'createdAt', 'created_at'),
})

const normalizeAttachment = item => ({
  id: value(item, 'id'),
  conversationId: value(item, 'conversationId', 'conversation_id'),
  messageId: value(item, 'messageId', 'message_id'),
  originalFilename: value(item, 'originalFilename', 'original_filename'),
  contentType: value(item, 'contentType', 'content_type'),
  sizeBytes: value(item, 'sizeBytes', 'size_bytes'),
  createdAt: value(item, 'createdAt', 'created_at'),
})

const normalizeConversation = item => {
  if (!item) return null

  return {
    id: value(item, 'id'),
    customerId: value(item, 'customerId', 'customer_id'),
    title: value(item, 'title') || 'Support conversation',
    subject: value(item, 'subject'),
    category: value(item, 'category'),
    relatedType: value(item, 'relatedType', 'related_type'),
    relatedId: value(item, 'relatedId', 'related_id'),
    status: value(item, 'status') || 'BOT_ACTIVE',
    handlingMode: value(item, 'handlingMode', 'handling_mode'),
    assignedAgentId: value(item, 'assignedAgentId', 'assigned_agent_id'),
    assignedAgentName: value(item, 'assignedAgentName', 'assigned_agent_name'),
    assignedAgentOnline: Boolean(value(item, 'assignedAgentOnline', 'assigned_agent_online')),
    customerOnline: Boolean(value(item, 'customerOnline', 'customer_online')),
    lastMessageAt: value(item, 'lastMessageAt', 'last_message_at'),
    lastMessage: value(item, 'lastMessage', 'last_message'),
    lastSender: value(item, 'lastSender', 'last_sender'),
    createdAt: value(item, 'createdAt', 'created_at'),
    updatedAt: value(item, 'updatedAt', 'updated_at'),
    messages: Array.isArray(item.messages)
      ? item.messages.map(normalizeMessage)
      : [],
    attachments: Array.isArray(item.attachments)
      ? item.attachments.map(normalizeAttachment)
      : [],
    events: item.events || [],
    ticketEvents: item.ticketEvents || item.ticket_events || [],
    ticket: item.ticket
      ? {
          id: value(item.ticket, 'id'),
          ticketNumber: value(item.ticket, 'ticketNumber', 'ticket_number'),
          status: value(item.ticket, 'status'),
          priority: value(item.ticket, 'priority'),
          assignedAgentId: value(item.ticket, 'assignedAgentId', 'assigned_agent_id'),
          createdAt: value(item.ticket, 'createdAt', 'created_at'),
          updatedAt: value(item.ticket, 'updatedAt', 'updated_at'),
        }
      : null,
    ticketNumber:
      value(item, 'ticketNumber', 'ticket_number') ||
      value(item.ticket, 'ticketNumber', 'ticket_number'),
    ticketStatus: value(item, 'ticketStatus', 'ticket_status') || value(item.ticket, 'status'),
    ticketPriority: value(item, 'ticketPriority', 'ticket_priority') || value(item.ticket, 'priority'),
  }
}

const normalizeTicket = item => {
  if (!item) return null

  return {
    id: value(item, 'id'),
    ticketNumber: value(item, 'ticketNumber', 'ticket_number'),
    conversationId: value(item, 'conversationId', 'conversation_id'),
    customerId: value(item, 'customerId', 'customer_id'),
    title: value(item, 'title') || 'Support request',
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
    resolvedAt: value(item, 'resolvedAt', 'resolved_at'),
    closedAt: value(item, 'closedAt', 'closed_at'),
    conversation: item.conversation
      ? normalizeConversation(item.conversation)
      : null,
    ticketEvents: item.ticketEvents || item.ticket_events || [],
  }
}

// --------------------------------------------------
// Customer conversations
// --------------------------------------------------

export async function getMySupportConversationsApi() {
  const data = await api('/api/support/conversations')
  return Array.isArray(data) ? data.map(normalizeConversation) : []
}

export async function createSupportConversationApi(request) {
  const data = await api('/api/support/conversations', {
    method: 'POST',
    body: request,
  })

  return normalizeConversation(data)
}

export async function getSupportConversationApi(conversationId) {
  const data = await api(`/api/support/conversations/${conversationId}`)
  return normalizeConversation(data)
}

export async function getSupportConversationMessagesApi(conversationId) {
  const data = await api(`/api/support/conversations/${conversationId}/messages`)
  return Array.isArray(data) ? data.map(normalizeMessage) : []
}

export async function sendSupportMessageApi(conversationId, request) {
  const data = await api(`/api/support/conversations/${conversationId}/messages`, {
    method: 'POST',
    body: request,
  })

  return normalizeConversation(data)
}

export async function escalateSupportConversationApi(conversationId) {
  const data = await api(`/api/support/conversations/${conversationId}/escalate`, {
    method: 'POST',
  })

  return normalizeTicket(data)
}

// --------------------------------------------------
// Customer tickets
// --------------------------------------------------

export async function createSupportTicketApi(request) {
  const data = await api('/api/support/tickets', {
    method: 'POST',
    body: request,
  })

  return normalizeTicket(data)
}

export async function getMySupportTicketsApi() {
  const data = await api('/api/support/tickets')
  return Array.isArray(data) ? data.map(normalizeTicket) : []
}

export async function getSupportTicketApi(ticketNumber) {
  const data = await api(
    `/api/support/tickets/${encodeURIComponent(ticketNumber)}`
  )

  return normalizeTicket(data)
}

// --------------------------------------------------
// Attachments
// --------------------------------------------------

export async function uploadSupportAttachmentApi(conversationId, file) {
  const formData = new FormData()
  formData.append('file', file)

  const data = await apiForm(
    `/api/support/conversations/${conversationId}/attachments`,
    formData,
  )

  return normalizeAttachment(data)
}

/**
 * Open an attachment: images/PDFs preview in a new tab; other types download.
 */
export async function openSupportAttachmentApi(attachmentId) {
  const { blob, filename, contentType } = await apiBlob(
    `/api/support/attachments/${attachmentId}`,
  )
  const url = URL.createObjectURL(blob)
  const isPreviewable =
    contentType.startsWith('image/') || contentType === 'application/pdf'

  if (isPreviewable) {
    window.open(url, '_blank', 'noopener')
    // Revoke after a short delay so the browser has time to open the blob URL.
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

// --------------------------------------------------
// WebSocket / STOMP
// --------------------------------------------------

function getSupportWebSocketUrl() {
  const configuredUrl = import.meta.env.VITE_SUPPORT_WS_URL
  if (configuredUrl) return configuredUrl

  const apiBase = import.meta.env.VITE_API_URL || window.location.origin
  const baseUrl = new URL(apiBase, window.location.origin)
  const protocol = baseUrl.protocol === 'https:' ? 'wss:' : 'ws:'

  return `${protocol}//${baseUrl.host}/ws/support`
}

/**
 * Call this only while a customer conversation is open.
 * The caller owns the lifecycle and must call disconnect on unmount.
 */
export function connectSupportSocket({
  token,
  onEvent,
  onConnected,
  onDisconnected,
  onError,
}) {
  if (!token) {
    return {
      get connected() {
        return false
      },
      publishTyping: () => {},
      disconnect: () => {},
    }
  }

  const client = new Client({
    brokerURL: getSupportWebSocketUrl(),

    connectHeaders: {
      Authorization: `Bearer ${token}`,
    },

    reconnectDelay: 5000,
    heartbeatIncoming: 10000,
    heartbeatOutgoing: 10000,

    onConnect: () => {
      client.subscribe('/user/queue/support', frame => {
        try {
          onEvent?.(JSON.parse(frame.body))
        } catch {
          // Ignore malformed event payloads.
        }
      })

      onConnected?.()
    },

    onDisconnect: () => onDisconnected?.(),
    onWebSocketClose: () => onDisconnected?.(),

    onStompError: frame => {
      onError?.(frame.headers?.message || 'Support connection error')
    },

    onWebSocketError: () => {
      onError?.('Could not connect to live support.')
    },
  })

  client.activate()

  return {
    get connected() {
      return client.connected
    },

    publishTyping(conversationId, typing) {
      if (!client.connected || !conversationId) return

      client.publish({
        destination: `/app/support/conversations/${conversationId}/typing`,
        body: JSON.stringify({ typing }),
      })
    },

    disconnect() {
      if (client.active) client.deactivate()
    },
  }
}
