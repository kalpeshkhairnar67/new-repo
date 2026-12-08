
import { useCallback, useEffect, useState } from 'react'
import { getMySupportConversationsApi } from '../../services/supportService'

const formatDate = value => {
  if (!value) return 'Recently'

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Recently'

  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

const statusInfo = value => {
  const status = String(value || 'BOT_ACTIVE').toUpperCase()

  const statuses = {
    BOT_ACTIVE: ['Assistant active', 'bg-violet-50 text-violet-700'],
    WAITING_FOR_AGENT: ['Waiting for agent', 'bg-amber-50 text-amber-700'],
    HUMAN_ACTIVE: ['Agent connected', 'bg-blue-50 text-blue-700'],
    WAITING_FOR_CUSTOMER: ['Your reply needed', 'bg-amber-50 text-amber-700'],
    RESOLVED: ['Resolved', 'bg-emerald-50 text-emerald-700'],
    CLOSED: ['Closed', 'bg-gray-100 text-gray-600'],
  }

  return statuses[status] || [
    status.replaceAll('_', ' '),
    'bg-gray-100 text-gray-600',
  ]
}

export default function SupportConversations({
  onOpenConversation,
  onStartConversation,
  refreshKey = 0,
  compact = false,
}) {
  const [conversations, setConversations] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadConversations = useCallback(async () => {
    try {
      setError('')
      const data = await getMySupportConversationsApi()
      setConversations(data)
    } catch (err) {
      setError(err.message || 'Could not load your conversations.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadConversations()
  }, [loadConversations, refreshKey])

  const activeCount = conversations.filter(item =>
    !['RESOLVED', 'CLOSED'].includes(String(item.status).toUpperCase())
  ).length

  return (
    <section className={compact ? '' : 'overflow-hidden rounded-3xl border border-pink-100 bg-white shadow-sm'}>
      {/* Header */}
      {compact ? (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-pink-100 px-4 py-3.5">
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-pink-50 px-2.5 py-1 text-[10px] font-semibold text-primary">
              {conversations.length} total
            </span>
            <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-semibold text-emerald-700">
              {activeCount} active
            </span>
          </div>
          <button
            type="button"
            onClick={onStartConversation}
            className="rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-white transition hover:opacity-90"
          >
            + New
          </button>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-100 px-5 py-5 sm:px-7">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">
              Your chat history
            </p>
            <h2 className="mt-1 text-xl font-bold text-[#2a1245] sm:text-2xl">
              My Conversations
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Resume a previous chat or start a separate conversation.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="rounded-full bg-pink-50 px-3 py-1.5 text-xs font-semibold text-primary">
              {conversations.length} total
            </span>
            <span className="rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">
              {activeCount} active
            </span>
          </div>
        </div>
      )}

      {error && (
        <div className="m-5 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
          <button
            type="button"
            onClick={loadConversations}
            className="ml-2 font-semibold underline"
          >
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <div className="px-5 py-12 text-center text-sm text-gray-500">
          Loading your conversations...
        </div>
      ) : conversations.length === 0 ? (
        <div className="px-5 py-12 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-pink-50 text-primary">
            <svg
              viewBox="0 0 24 24"
              className="h-7 w-7"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
            >
              <path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8v.5Z" />
            </svg>
          </div>

          <h3 className="mt-4 font-semibold text-[#2a1245]">
            No conversations yet
          </h3>
          <p className="mt-2 text-sm text-gray-500">
            Start a conversation with LuviaB customer care. Your chat history
            will appear here.
          </p>

          <button
            type="button"
            onClick={onStartConversation}
            className="mt-5 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white transition hover:opacity-90"
          >
            Start a conversation
          </button>
        </div>
      ) : (
        <div className="divide-y divide-gray-100">
          {conversations.map(item => {
            const [label, badgeClass] = statusInfo(item.status)

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onOpenConversation(item.id)}
                className="group flex w-full items-center justify-between gap-4 px-5 py-5 text-left transition hover:bg-pink-50/50 sm:px-7"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-primary">
                      Conversation #{item.id}
                    </span>
                    {item.category && (
                      <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[10px] text-gray-600">
                        {item.category}
                      </span>
                    )}
                  </div>

                  <h3 className="mt-2 truncate text-sm font-bold text-[#2a1245] group-hover:text-primary">
                    {item.title}
                  </h3>

                  {item.subject && (
                    <p className="mt-1 truncate text-xs text-gray-500">
                      {item.subject}
                    </p>
                  )}

                  <p className="mt-2 truncate text-xs text-gray-500">
                    {item.lastSender === 'CUSTOMER' ? 'You: ' : ''}
                    {item.lastMessage || 'No messages'}
                  </p>

                  <p className="mt-2 text-[10px] text-gray-400">
                    Updated {formatDate(item.lastMessageAt || item.updatedAt || item.createdAt)}
                  </p>
                </div>

                <div className="flex shrink-0 flex-col items-end gap-3">
                  <span className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${badgeClass}`}>
                    {label}
                  </span>
                  <span className="text-sm text-gray-300 transition group-hover:translate-x-1 group-hover:text-primary">
                    →
                  </span>
                </div>
              </button>
            )
          })}
        </div>
      )}

      {conversations.length > 0 && (
        <div className="border-t border-gray-100 bg-gray-50/70 px-5 py-4 text-center sm:px-7">
          <button
            type="button"
            onClick={onStartConversation}
            className="text-sm font-semibold text-primary hover:underline"
          >
            + Start a separate conversation
          </button>
        </div>
      )}
    </section>
  )
}
