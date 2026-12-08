import { useCallback, useEffect, useRef, useState } from 'react'
import { Client } from '@stomp/stompjs'
import { getToken } from '../../../api'
import {
  sendAdminSupportMessageApi,
  uploadAdminSupportAttachmentApi,
  openAdminSupportAttachmentApi,
} from '../../../services/adminSupportService'

function getWebSocketUrl() {
  const configured = import.meta.env.VITE_SUPPORT_WS_URL
  if (configured) return configured

  const apiBase = import.meta.env.VITE_API_URL || window.location.origin
  const base = new URL(apiBase, window.location.origin)
  return `${base.protocol === 'https:' ? 'wss:' : 'ws:'}//${base.host}/ws/support`
}

const timeText = value => {
  if (!value) return ''
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? ''
    : date.toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
}

const fileAllowed = file =>
  ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'].includes(file.type) &&
  file.size <= 5 * 1024 * 1024

const senderTypeOf = item =>
  String(item.senderType || item.sender_type || '').toUpperCase()

const isAgentMessage = item =>
  ['AGENT', 'SUPPORT_AGENT', 'ADMIN', 'SUPER_ADMIN'].includes(senderTypeOf(item))

const isInternal = item => Boolean(item.internal ?? item.isInternal ?? item.is_internal)

export default function AdminSupportLiveChat({
  conversationId,
  messages = [],
  attachments = [],
  closed = false,
  onRefresh,
  onDataChanged,
}) {
  const [text, setText] = useState('')
  const [internal, setInternal] = useState(false)
  const [files, setFiles] = useState([])
  const [sending, setSending] = useState(false)
  const [connected, setConnected] = useState(false)
  const [typing, setTyping] = useState(false)
  const [error, setError] = useState('')
  const [showOlder, setShowOlder] = useState(false)

  const clientRef = useRef(null)
  const typingTimerRef = useRef(null)
  const endRef = useRef(null)
  const currentRef = useRef({ conversationId, onRefresh, onDataChanged })

  currentRef.current = { conversationId, onRefresh, onDataChanged }

  const handleEvent = useCallback(event => {
    const current = currentRef.current
    const eventConversationId = event.conversationId ?? event.conversation_id
    const eventType = event.type ?? event.eventType ?? event.event_type

    if (
      eventConversationId != null &&
      Number(eventConversationId) !== Number(current.conversationId)
    ) return

    if (eventType === 'TYPING') {
      setTyping(Boolean(event.typing))
      return
    }

    if (
      ['MESSAGE', 'CONVERSATION_UPDATED', 'TICKET_UPDATED', 'CONVERSATION_ASSIGNED'].includes(eventType)
    ) {
      current.onRefresh?.()
      current.onDataChanged?.()
    }
  }, [])

  // Keep one STOMP connection for the lifetime of this open workspace.
  // Switching the selected conversation only changes currentRef.
  useEffect(() => {
    const token = getToken()
    if (!token) {
      setError('Your login session is unavailable. Please sign in again.')
      return undefined
    }

    const client = new Client({
      brokerURL: getWebSocketUrl(),
      connectHeaders: { Authorization: `Bearer ${token}` },
      reconnectDelay: 5000,
      heartbeatIncoming: 10000,
      heartbeatOutgoing: 10000,
      onConnect: () => {
        setConnected(true)
        setError('')
        client.subscribe('/user/queue/support', frame => {
          try {
            handleEvent(JSON.parse(frame.body))
          } catch {
            // Ignore malformed socket messages; REST refresh remains authoritative.
          }
        })
        currentRef.current.onRefresh?.()
      },
      onDisconnect: () => setConnected(false),
      onWebSocketClose: () => setConnected(false),
      onStompError: frame => {
        setConnected(false)
        setError(frame.headers?.message || 'Live connection error.')
      },
      onWebSocketError: () => {
        setConnected(false)
        setError('Live connection unavailable. Reconnecting...')
      },
    })

    clientRef.current = client
    client.activate()

    return () => {
      setConnected(false)
      clientRef.current = null
      if (typingTimerRef.current) clearTimeout(typingTimerRef.current)
      if (client.active) client.deactivate()
    }
  }, [handleEvent])

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messages, typing])

  const publishTyping = value => {
    const client = clientRef.current
    if (!client?.connected || !conversationId) return
    client.publish({
      destination: `/app/support/conversations/${conversationId}/typing`,
      body: JSON.stringify({ typing: value }),
    })
  }

  const handleTextChange = event => {
    setText(event.target.value)
    publishTyping(true)
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current)
    typingTimerRef.current = setTimeout(() => publishTyping(false), 1200)
  }

  const addFiles = event => {
    const incoming = Array.from(event.target.files || [])
    const valid = incoming.filter(fileAllowed)
    if (valid.length !== incoming.length) {
      setError('Only JPG, PNG, WEBP and PDF files up to 5 MB are allowed.')
    } else {
      setError('')
    }
    setFiles(previous => [...previous, ...valid].slice(0, 5))
    event.target.value = ''
  }

  const send = async event => {
    event.preventDefault()
    if (!conversationId || (!text.trim() && files.length === 0)) return

    try {
      setSending(true)
      setError('')
      const uploaded = []
      for (const file of files) {
        uploaded.push(await uploadAdminSupportAttachmentApi(conversationId, file))
      }

      await sendAdminSupportMessageApi(conversationId, {
        body: text.trim() || 'Shared an attachment.',
        attachmentIds: uploaded.map(item => item.id),
        internal,
      })

      setText('')
      setFiles([])
      setInternal(false)
      setTyping(false)
      publishTyping(false)
      await onRefresh?.()
      onDataChanged?.()
    } catch (err) {
      setError(err.message || 'Could not send message.')
    } finally {
      setSending(false)
    }
  }

  const visibleMessages = showOlder ? messages : messages.slice(-80)

  return (
    <>
      <header className="flex shrink-0 items-center justify-between gap-3 border-b border-gray-100 px-4 py-3.5">
        <div className="min-w-0">
          <h2 className="text-sm font-bold text-gray-900">Live conversation</h2>
          <p className="mt-0.5 text-[10px] text-gray-400">Conversation #{conversationId}</p>
        </div>
        <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[10px] font-bold ${
          connected ? 'bg-emerald-50 text-emerald-700' : 'bg-gray-100 text-gray-500'
        }`}>
          <span className={`h-1.5 w-1.5 rounded-full ${connected ? 'bg-emerald-500' : 'bg-gray-400'}`} />
          {connected ? 'Connected' : 'Reconnecting'}
        </span>
      </header>

      {error && (
        <div className="shrink-0 border-b border-red-100 bg-red-50 px-3 py-2 text-xs text-red-700">{error}</div>
      )}

      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto bg-slate-50/80 px-3 py-4">
        {messages.length > 80 && !showOlder && (
          <button type="button" onClick={() => setShowOlder(true)} className="mb-3 self-center rounded-full border border-gray-200 bg-white px-3 py-1.5 text-[10px] font-semibold text-gray-600 hover:bg-gray-50">
            Load earlier messages ({messages.length - 80})
          </button>
        )}

        {visibleMessages.length === 0 ? (
          <div className="m-auto max-w-[220px] py-10 text-center">
            <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-2xl bg-white text-gray-400 shadow-sm">···</div>
            <p className="mt-3 text-xs font-semibold text-gray-700">No messages yet</p>
            <p className="mt-1 text-[10px] leading-5 text-gray-400">Messages from the customer will appear here.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {visibleMessages.map((item, index) => {
              const sType = senderTypeOf(item)
              const mType = String(item.messageType || item.message_type || '').toUpperCase()
              if (sType === 'SYSTEM' || mType === 'SYSTEM') {
                return (
                  <div key={item.id || `${item.createdAt || item.created_at}-${index}`} className="flex justify-center py-1">
                    <span className="rounded-full bg-gray-100 px-3 py-1 text-[10px] font-medium text-gray-500">
                      {item.body || item.message || ''}
                    </span>
                  </div>
                )
              }
              const agentMessage = isAgentMessage(item)
              const botMessage = sType === 'BOT'
              const internalMessage = isInternal(item)
              const msgAttachments = attachments.filter(
                a => Number(a.messageId ?? a.message_id) === Number(item.id),
              )
              return (
                <div key={item.id || `${item.createdAt || item.created_at}-${index}`} className={`flex ${agentMessage || botMessage || internalMessage ? 'justify-end' : 'justify-start'}`}>
                  <article className={`max-w-[94%] rounded-2xl px-3 py-2.5 shadow-sm ${
                    internalMessage
                      ? 'border border-amber-200 bg-amber-50 text-amber-950'
                      : agentMessage
                        ? 'rounded-br-md bg-primary text-white'
                        : botMessage
                          ? 'rounded-br-md border border-violet-200 bg-violet-50 text-violet-950'
                          : 'rounded-bl-md border border-gray-100 bg-white text-gray-800'
                  }`}>
                    <div className="flex flex-wrap items-center gap-2 text-[10px] font-semibold opacity-75">
                      <span>{item.senderName || item.sender_name || (agentMessage ? 'Support agent' : botMessage ? 'LuviaB Assistant' : 'Customer')}</span>
                      {botMessage && <span className="rounded-full bg-violet-200 px-2 py-0.5 text-violet-900">Chatbot</span>}
                      {internalMessage && <span className="rounded-full bg-amber-200 px-2 py-0.5 text-amber-900">Internal note</span>}
                    </div>
                    <p className="mt-1 whitespace-pre-wrap break-words text-xs leading-5">{item.body || item.message || ''}</p>

                    {msgAttachments.length > 0 && (
                      <div className="mt-2 space-y-1.5">
                        {msgAttachments.map(att => {
                          const isImage = String(att.contentType || att.content_type || '').startsWith('image/')
                          return (
                            <button
                              key={att.id}
                              type="button"
                              onClick={() => openAdminSupportAttachmentApi(
                                att.id,
                                att.originalFilename || att.original_filename || 'attachment',
                                att.contentType || att.content_type || '',
                              ).catch(() => {})}
                              className={`flex w-full items-center gap-1.5 rounded-lg px-2.5 py-2 text-left text-[10px] transition ${
                                agentMessage
                                  ? 'bg-white/15 hover:bg-white/25'
                                  : internalMessage
                                    ? 'bg-amber-100 hover:bg-amber-200'
                                    : 'bg-gray-50 hover:bg-gray-100'
                              }`}
                              title="Click to view"
                            >
                              <span className="shrink-0">{isImage ? '🖼️' : '📄'}</span>
                              <span className="min-w-0 flex-1 truncate font-semibold">
                                {att.originalFilename || att.original_filename || 'Attachment'}
                              </span>
                              <svg viewBox="0 0 24 24" className="h-3 w-3 shrink-0 opacity-60" fill="none" stroke="currentColor" strokeWidth="2">
                                <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14 21 3" />
                              </svg>
                            </button>
                          )
                        })}
                      </div>
                    )}

                    <p className="mt-1 text-right text-[9px] opacity-60">{timeText(item.createdAt || item.created_at)}</p>
                  </article>
                </div>
              )
            })}
          </div>
        )}

        {typing && (
          <div className="mt-3 flex items-center gap-2 self-start rounded-full border border-gray-100 bg-white px-3 py-2 text-[10px] text-gray-500 shadow-sm">
            <span className="flex gap-0.5"><i className="h-1 w-1 animate-bounce rounded-full bg-gray-400" /><i className="h-1 w-1 animate-bounce rounded-full bg-gray-400 [animation-delay:120ms]" /><i className="h-1 w-1 animate-bounce rounded-full bg-gray-400 [animation-delay:240ms]" /></span>
            Customer is typing
          </div>
        )}
        <div ref={endRef} />
      </div>

      {closed ? (
        <div className="shrink-0 border-t border-gray-100 bg-gray-50 p-4 text-center text-xs font-medium text-gray-500">
          This ticket/conversation is closed. Replies are disabled.
        </div>
      ) : (
        <form onSubmit={send} className="shrink-0 space-y-2.5 border-t border-gray-100 bg-white p-3">
          <label className="flex cursor-pointer items-center gap-2 text-[11px] font-medium text-gray-600">
            <input
              type="checkbox"
              checked={internal}
              onChange={event => setInternal(event.target.checked)}
              className="rounded border-gray-300 text-primary focus:ring-primary"
            />
            Add internal note (staff only)
          </label>

          {files.length > 0 && (
            <div className="space-y-1">
              {files.map((file, index) => (
                <div key={`${file.name}-${index}`} className="flex items-center justify-between gap-2 rounded-lg bg-gray-50 px-3 py-2 text-[10px]">
                  <span className="truncate text-gray-600">{file.name}</span>
                  <button type="button" onClick={() => setFiles(previous => previous.filter((_, i) => i !== index))} className="shrink-0 font-semibold text-red-600">Remove</button>
                </div>
              ))}
            </div>
          )}

          <div className="flex items-end gap-2">
            <label className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-gray-200 text-lg text-gray-600 transition hover:bg-gray-50" title="Attach file">
              +
              <input type="file" multiple accept=".jpg,.jpeg,.png,.webp,.pdf" className="hidden" onChange={addFiles} />
            </label>
            <textarea
              value={text}
              onChange={handleTextChange}
              rows={2}
              maxLength={10000}
              placeholder={internal ? 'Write a private staff note...' : 'Reply to the customer...'}
              className="min-h-10 min-w-0 flex-1 resize-y rounded-xl border border-gray-200 px-3 py-2.5 text-xs outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/10"
            />
            <button
              type="submit"
              disabled={sending || (!text.trim() && files.length === 0)}
              className={`shrink-0 rounded-xl px-3 py-2.5 text-xs font-bold text-white transition disabled:cursor-not-allowed disabled:opacity-50 ${internal ? 'bg-amber-600 hover:bg-amber-700' : 'bg-primary hover:opacity-90'}`}
            >
              {sending ? 'Sending…' : 'Send'}
            </button>
          </div>
          <p className="text-[9px] text-gray-400">JPG, PNG, WEBP or PDF · Up to 5 files · 5 MB each</p>
        </form>
      )}
    </>
  )
}
