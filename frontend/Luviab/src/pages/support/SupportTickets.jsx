
import { useCallback, useEffect, useState } from 'react'
import { getMySupportTicketsApi } from '../../services/supportService'

const formatDate = value => {
  if (!value) return '—'

  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? '—'
    : date.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
}

const statusInfo = value => {
  const status = String(value || 'OPEN').toUpperCase()

  const statuses = {
    OPEN: ['Open', 'bg-pink-50 text-pink-700'],
    IN_PROGRESS: ['In progress', 'bg-blue-50 text-blue-700'],
    WAITING_FOR_CUSTOMER: ['Waiting for you', 'bg-amber-50 text-amber-700'],
    RESOLVED: ['Resolved', 'bg-emerald-50 text-emerald-700'],
    CLOSED: ['Closed', 'bg-gray-100 text-gray-600'],
  }

  return statuses[status] || [
    status.replaceAll('_', ' '),
    'bg-gray-100 text-gray-600',
  ]
}

export default function SupportTickets({
  onOpenTicket,
  onCreateTicket,
  refreshKey = 0,
}) {
  const [tickets, setTickets] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadTickets = useCallback(async () => {
    try {
      setError('')
      const data = await getMySupportTicketsApi()
      setTickets(data)
    } catch (err) {
      setError(err.message || 'Could not load your support tickets.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadTickets()
  }, [loadTickets, refreshKey])

  const activeCount = tickets.filter(item =>
    !['RESOLVED', 'CLOSED'].includes(String(item.status).toUpperCase())
  ).length

  return (
    <section className="overflow-hidden rounded-3xl border border-pink-100 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-100 px-5 py-5 sm:px-7">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">
            Formal support requests
          </p>
          <h2 className="mt-1 text-xl font-bold text-[#2a1245] sm:text-2xl">
            My Support Tickets
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            Track issues that have been escalated to our support team.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {onCreateTicket && (
            <button
              type="button"
              onClick={onCreateTicket}
              className="rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:opacity-90"
            >
              + Create Ticket
            </button>
          )}
          <span className="rounded-full bg-pink-50 px-3 py-1.5 text-xs font-semibold text-primary">
            {tickets.length} total
          </span>
          <span className="rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">
            {activeCount} active
          </span>
        </div>
      </div>

      {error && (
        <div className="m-5 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
          <button
            type="button"
            onClick={loadTickets}
            className="ml-2 font-semibold underline"
          >
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <div className="px-5 py-12 text-center text-sm text-gray-500">
          Loading your tickets...
        </div>
      ) : tickets.length === 0 ? (
        <div className="px-5 py-12 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-pink-50 text-primary">
            <svg
              viewBox="0 0 24 24"
              className="h-7 w-7"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
            >
              <path d="M2 9a3 3 0 0 0 0 6v4h20v-4a3 3 0 0 1 0-6V5H2v4Z" />
              <path d="M13 5v2M13 11v2M13 17v2" />
            </svg>
          </div>

          <h3 className="mt-4 font-semibold text-[#2a1245]">
            No support tickets yet
          </h3>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-gray-500">
            Track and manage your formal support requests. If you have an issue that needs investigation, create a ticket.
          </p>
          {onCreateTicket && (
            <button
              type="button"
              onClick={onCreateTicket}
              className="mt-5 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white transition hover:opacity-90"
            >
              Create a support ticket
            </button>
          )}
        </div>
      ) : (
        <div className="divide-y divide-gray-100">
          {tickets.map(item => {
            const [label, badgeClass] = statusInfo(item.status)

            return (
              <button
                key={item.ticketNumber || item.id}
                type="button"
                onClick={() => onOpenTicket?.(item.ticketNumber)}
                className="group flex w-full items-center justify-between gap-4 px-5 py-5 text-left transition hover:bg-pink-50/50 sm:px-7"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-primary">
                      {item.ticketNumber}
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

                  <p className="mt-2 text-[10px] text-gray-400">
                    Created {formatDate(item.createdAt)}
                    {item.updatedAt && ` · Updated ${formatDate(item.updatedAt)}`}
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
    </section>
  )
}
