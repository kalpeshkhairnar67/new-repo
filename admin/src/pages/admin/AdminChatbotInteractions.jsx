import { useCallback, useEffect, useState } from 'react'
import { api } from '../../api'
import { Badge, Card } from '../../components/ui'
import { ATable as Table, Pagination, SearchBox } from '../../components/admin'

const formatDate = value => {
  if (!value) return '-'
  const d = new Date(value)
  return Number.isNaN(d.getTime()) ? '-' : d.toLocaleString('en-IN')
}

export default function AdminChatbotInteractions() {
  const [items, setItems] = useState([])
  const [page, setPage] = useState(0)
  const [paging, setPaging] = useState({ total: 0, totalPages: 0, size: 10 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const response = await api(`/api/admin/chatbot/interactions?page=${page}&size=10`)
      const result = response?.data ?? response ?? {}
      setItems(Array.isArray(result.items) ? result.items : [])
      setPaging({
        total: Number(result.total ?? 0),
        totalPages: Number(result.totalPages ?? 0),
        size: Number(result.size ?? 10),
      })
    } catch (err) {
      setError(err?.message || 'Could not load chatbot interactions.')
      setItems([])
    } finally {
      setLoading(false)
    }
  }, [page])

  useEffect(() => {
    load()
  }, [load])

  const filtered = items.filter(item => {
    const q = search.trim().toLowerCase()
    if (!q) return true
    return [
      item.question,
      item.answer,
      item.detected_intent,
      item.action,
      item.response_route,
    ].some(v => String(v || '').toLowerCase().includes(q))
  })

  return (
    <div className="space-y-4">
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <SearchBox
          className="max-w-xl flex-1"
          value={search}
          onChange={setSearch}
          placeholder="Search question, intent, action or route..."
        />
        <button
          type="button"
          onClick={load}
          disabled={loading}
          className="rounded-lg border px-4 py-2 text-sm font-medium hover:bg-gray-50 disabled:opacity-50"
        >
          {loading ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      <Card className="rounded-2xl p-4 shadow-sm">
        <Table
          empty={loading ? 'Loading chatbot interactions...' : 'No chatbot interactions recorded yet.'}
          head={['Intent', 'Action', 'Route', 'Confidence', 'Latency', 'Question', 'Action']}
          rows={filtered.map(item => [
            <span key={`in-${item.id}`} className="font-medium text-gray-800">
              {item.detected_intent || 'UNKNOWN'}
            </span>,
            item.action || 'GENERAL',
            <Badge key={`rt-${item.id}`} s={item.response_route || 'LLM'} />,
            item.confidence == null ? '-' : `${Math.round(Number(item.confidence) * 100)}%`,
            `${item.response_time_ms || 0} ms`,
            <span key={`q-${item.id}`} className="block max-w-xs truncate text-gray-700" title={item.question}>
              {item.question || '-'}
            </span>,
            <button
              key={`btn-${item.id}`}
              type="button"
              onClick={() => setSelected(item)}
              className="font-semibold text-primary hover:underline"
            >
              View
            </button>,
          ])}
        />
        <Pagination
          page={page}
          totalPages={paging.totalPages}
          totalElements={paging.total}
          onPageChange={setPage}
          disabled={loading}
        />
      </Card>

      {selected && (
        <>
          <div
            className="fixed inset-0 z-40 bg-black/40"
            onClick={() => setSelected(null)}
            aria-hidden="true"
          />
          <aside className="fixed inset-y-0 right-0 z-50 w-full max-w-xl overflow-y-auto bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between border-b pb-3">
              <div>
                <h2 className="text-lg font-semibold text-gray-900">
                  Interaction #{selected.id}
                </h2>
                <p className="text-xs text-gray-500">
                  {formatDate(selected.created_at)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="text-2xl text-gray-400 hover:text-gray-700"
              >
                &times;
              </button>
            </div>

            <div className="space-y-4 text-sm">
              <div className="grid grid-cols-2 gap-3 rounded-xl border border-gray-100 bg-gray-50 p-4 text-xs">
                <div>
                  <span className="text-gray-500">Intent:</span>{' '}
                  <span className="font-semibold">{selected.detected_intent || 'UNKNOWN'}</span>
                </div>
                <div>
                  <span className="text-gray-500">Action:</span>{' '}
                  <span className="font-semibold">{selected.action || 'GENERAL'}</span>
                </div>
                <div>
                  <span className="text-gray-500">Route:</span>{' '}
                  <span className="font-semibold">{selected.response_route || 'LLM'}</span>
                </div>
                <div>
                  <span className="text-gray-500">Confidence:</span>{' '}
                  <span className="font-semibold">
                    {selected.confidence == null ? '-' : `${Math.round(Number(selected.confidence) * 100)}%`}
                  </span>
                </div>
                <div>
                  <span className="text-gray-500">Latency:</span>{' '}
                  <span className="font-semibold">{selected.response_time_ms || 0} ms</span>
                </div>
                <div>
                  <span className="text-gray-500">Tokens:</span>{' '}
                  <span className="font-semibold">{selected.total_tokens ?? '-'}</span>
                </div>
              </div>

              <div>
                <h3 className="mb-1 text-xs font-semibold uppercase tracking-wide text-gray-500">
                  Question
                </h3>
                <p className="rounded-xl border border-gray-100 bg-gray-50 p-3 text-gray-800 whitespace-pre-wrap">
                  {selected.question || '-'}
                </p>
              </div>

              <div>
                <h3 className="mb-1 text-xs font-semibold uppercase tracking-wide text-gray-500">
                  {selected.error_message ? 'Answer / Error' : 'Answer'}
                </h3>
                <p className="rounded-xl border border-gray-100 bg-white p-3 text-gray-700 whitespace-pre-wrap">
                  {selected.answer || selected.error_message || '-'}
                </p>
              </div>
            </div>
          </aside>
        </>
      )}
    </div>
  )
}
