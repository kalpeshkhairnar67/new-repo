
import { useCallback, useEffect, useMemo, useState } from 'react'
import { getAdminSupportConversationsApi } from '../../../services/adminSupportService'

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

const statusStyle = status => {
  const styles = {
    BOT_ACTIVE: 'bg-violet-50 text-violet-700',
    WAITING_FOR_AGENT: 'bg-amber-50 text-amber-700',
    HUMAN_ACTIVE: 'bg-blue-50 text-blue-700',
    WAITING_FOR_CUSTOMER: 'bg-orange-50 text-orange-700',
    RESOLVED: 'bg-emerald-50 text-emerald-700',
    CLOSED: 'bg-gray-100 text-gray-600',
  }

  return styles[status] || 'bg-gray-100 text-gray-600'
}

export default function AdminSupportConversations({ onView, refreshKey }) {
  const [items, setItems] = useState([])
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [agentId, setAgentId] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    try {
      setLoading(true)
      setError('')

      const data = await getAdminSupportConversationsApi({
        status,
        agentId,
      })

      setItems(data)
    } catch (err) {
      setError(err.message || 'Could not load conversations.')
    } finally {
      setLoading(false)
    }
  }, [status, agentId])

  useEffect(() => {
    load()
  }, [load, refreshKey])

  const agents = useMemo(() => {
    const map = new Map()

    items.forEach(item => {
      if (item.assignedAgentId) {
        map.set(String(item.assignedAgentId), {
          id: item.assignedAgentId,
          name: item.assignedAgentName || `Agent ${item.assignedAgentId}`,
        })
      }
    })

    return [...map.values()]
  }, [items])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return items

    return items.filter(item =>
      [
        item.id,
        item.title,
        item.subject,
        item.category,
        item.customerName,
        item.customerEmail,
        item.assignedAgentName,
        item.relatedType,
        item.relatedId,
      ].some(value => String(value ?? '').toLowerCase().includes(q)),
    )
  }, [items, search])

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-gray-900">
            Customer conversations
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            Select View to open the full customer workspace.
          </p>
        </div>
        <span className="rounded-full bg-gray-100 px-3 py-1.5 text-xs font-semibold text-gray-600">
          {filtered.length} conversations
        </span>
      </div>

      <div className="grid gap-3 md:grid-cols-[1fr_220px_220px]">
        <input
          value={search}
          onChange={event => setSearch(event.target.value)}
          placeholder="Search customer, title, category..."
          className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-primary"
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
          value={agentId}
          onChange={event => setAgentId(event.target.value)}
          className="rounded-xl border border-gray-200 bg-white px-3 py-3 text-sm outline-none focus:border-primary"
        >
          <option value="">All assigned agents</option>
          {agents.map(agent => (
            <option key={agent.id} value={agent.id}>
              {agent.name}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
        {loading ? (
          <div className="p-12 text-center text-sm text-gray-500">
            Loading conversations...
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1050px] text-left">
              <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                <tr>
                  <th className="px-4 py-4 font-semibold">Customer</th>
                  <th className="px-4 py-4 font-semibold">Conversation</th>
                  <th className="px-4 py-4 font-semibold">Related item</th>
                  <th className="px-4 py-4 font-semibold">Assigned agent</th>
                  <th className="px-4 py-4 font-semibold">Status</th>
                  <th className="px-4 py-4 font-semibold">Last activity</th>
                  <th className="px-4 py-4 text-right font-semibold">Action</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100">
                {filtered.map(item => (
                  <tr key={item.id} className="hover:bg-gray-50/70">
                    <td className="px-4 py-4">
                      <p className="font-semibold text-gray-900">
                        {item.customerName || `Customer #${item.customerId}`}
                      </p>
                      <p className="mt-1 text-xs text-gray-500">
                        {item.customerEmail || '—'}
                      </p>
                    </td>

                    <td className="max-w-[240px] px-4 py-4">
                      <p className="truncate text-sm font-semibold text-gray-800">
                        {item.title}
                      </p>
                      <p className="mt-1 truncate text-xs text-gray-500">
                        {item.subject || item.category || 'No subject'}
                      </p>
                    </td>

                    <td className="px-4 py-4 text-sm text-gray-600">
                      {item.relatedType
                        ? `${item.relatedType} #${item.relatedId || '—'}`
                        : '—'}
                    </td>

                    <td className="px-4 py-4 text-sm text-gray-600">
                      {item.assignedAgentName || 'Unassigned'}
                    </td>

                    <td className="px-4 py-4">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-semibold ${statusStyle(item.status)}`}>
                          {String(item.status || '').replaceAll('_', ' ')}
                        </span>
                        {item.ticketNumber && (
                          <span className="inline-flex rounded-full bg-purple-50 px-2.5 py-1 text-[10px] font-semibold text-purple-700 border border-purple-200">
                            Ticket · {item.ticketNumber}
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="px-4 py-4 text-xs text-gray-500">
                      {dateText(item.lastMessageAt || item.createdAt)}
                    </td>

                    <td className="px-4 py-4 text-right">
                      <button
                        type="button"
                        onClick={() => onView(item.id)}
                        className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-white hover:opacity-90"
                      >
                        {item.ticketNumber ? 'View Ticket' : 'View'}
                      </button>
                    </td>
                  </tr>
                ))}

                {!filtered.length && (
                  <tr>
                    <td colSpan={7} className="px-4 py-14 text-center text-sm text-gray-500">
                      No conversations match your filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
