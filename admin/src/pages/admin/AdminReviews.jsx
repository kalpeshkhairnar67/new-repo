import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Badge, Btn, Card } from '../../components/ui'
import { ATable as Table, PageHead, Pagination, SearchBox, Tabs } from '../../components/admin'
import { api, resolveUploadUrl } from '../../api'
import { useAuth } from '../../auth'

const formatDate = value => {
  if (!value) return '-'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return String(value)
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

const Row = ({ k, v }) => (
  <div className="flex justify-between gap-4 border-b border-gray-100 py-1.5 text-sm last:border-0">
    <span className="text-gray-500">{k}</span>
    <span className="text-right font-medium text-gray-900">{v || '-'}</span>
  </div>
)

export function AdminReviews() {
  const { notify } = useAuth()
  const [sp, setSp] = useSearchParams()
  const TABS = ['All', 'Pending', 'Approved', 'Rejected']
  const tab = TABS.includes(sp.get('status')) ? sp.get('status') : 'All'
  const [q, setQ] = useState('')
  const [rows, setRows] = useState([])
  const [page, setPage] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [totalElements, setTotalElements] = useState(0)
  const [sel, setSel] = useState(null)
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState(null)
  const [error, setError] = useState('')
  const [rejectTarget, setRejectTarget] = useState(null)
  const [rejectReason, setRejectReason] = useState('')
  const [rejectErr, setRejectErr] = useState('')

  useEffect(() => {
    setPage(0)
  }, [tab])

  const load = async () => {
    try {
      setLoading(true)
      setError('')
      const params = new URLSearchParams()
      params.set('page', String(page))
      if (tab && tab !== 'All') params.set('status', tab.toUpperCase())
      if (q.trim()) params.set('q', q.trim())
      const data = await api(`/api/admin/reviews/paged?${params.toString()}`)
      const content = Array.isArray(data?.content) ? data.content : []
      setRows(content)
      setTotalPages(Math.max(1, Number(data?.totalPages ?? 1)))
      setTotalElements(Number(data?.totalElements ?? content.length))
    } catch (err) {
      setError(err.message || 'Could not load reviews')
      setRows([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [tab, q, page])

  const updateStatus = async (id, status, rejectionReason = '') => {
    try {
      setBusyId(id)
      const updated = await api(`/api/admin/reviews/${id}/status`, {
        method: 'PATCH',
        body: { status, ...(rejectionReason ? { rejectionReason } : {}) },
      })
      notify?.(`Review ${status.toLowerCase()}`, 'success')
      if (sel && sel.id === id) {
        setSel({
          ...updated,
          statusLabel:
            updated.status === 'APPROVED'
              ? 'Approved'
              : updated.status === 'REJECTED'
                ? 'Rejected'
                : 'Pending',
        })
      }
      await load()
    } catch (err) {
      setError(err.message || 'Could not update review status')
    } finally {
      setBusyId(null)
    }
  }

  const shown = rows.map(r => ({
    ...r,
    statusLabel:
      r.status === 'APPROVED' ? 'Approved' : r.status === 'REJECTED' ? 'Rejected' : 'Pending',
  }))

  return (
    <div>
      <PageHead
        icon="star"
        title="Product reviews"
        sub="Approve or reject reviews and media uploaded by buyers."
      />

      {error && (
        <Card className="mb-4 border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </Card>
      )}

      <Tabs
        value={tab}
        onChange={t => {
          setPage(0)
          setSp({ status: t })
        }}
        tabs={TABS.map(t => [
          t,
          t,
          tab === t ? totalElements : undefined,
        ])}
      />

      <SearchBox
        className="mb-4 max-w-xl"
        value={q}
        onChange={val => {
          setQ(val)
          setPage(0)
        }}
        placeholder="Search by reviewer, product, or title..."
      />

      <Card className="rounded-2xl p-4 shadow-sm">
        <Table
          empty={loading ? 'Loading reviews...' : `No ${tab === 'All' ? '' : tab.toLowerCase() + ' '}reviews found.`}
          head={['Product', 'Reviewer', 'Rating', 'Media', 'Date', 'Status', '']}
          rows={shown.map(r => [
            <div>
              <div className="font-medium text-gray-900">{r.productName || 'Product'}</div>
              {r.variantName && <div className="text-xs text-primary">{r.variantName}</div>}
            </div>,
            <div>
              <div>{r.customerName || 'Customer'}</div>
              <div className="text-xs text-gray-500">{r.customerEmail}</div>
            </div>,
            <span className="inline-flex items-center gap-1 font-medium text-amber-600">
              ★ {r.rating}
            </span>,
            Array.isArray(r.attachments) && r.attachments.length > 0
              ? `${r.attachments.length} file(s)`
              : '—',
            formatDate(r.createdAt),
            <Badge s={r.statusLabel} />,
            <button
              type="button"
              onClick={() => setSel(r)}
              className="text-sm font-semibold text-primary underline"
            >
              View
            </button>,
          ])}
        />
        <Pagination
          page={page}
          totalPages={totalPages}
          totalElements={totalElements}
          onPageChange={setPage}
          disabled={loading}
        />
      </Card>

      {sel && (
        <>
          <button
            type="button"
            aria-label="Close review panel"
            onClick={() => setSel(null)}
            className="fixed inset-0 z-40 cursor-default bg-black/30"
          />
          <aside className="fixed inset-y-0 right-0 z-50 w-full max-w-md overflow-y-auto bg-white p-5 shadow-2xl sm:p-6">
            <div className="mb-4 flex items-start justify-between border-b border-gray-100 pb-4">
              <div>
                <h2 className="font-semibold text-gray-900">{sel.productName || 'Product'}</h2>
                {sel.variantName && (
                  <div className="mt-1 text-xs font-medium text-primary">{sel.variantName}</div>
                )}
                <div className="mt-2">
                  <Badge s={sel.statusLabel} />
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSel(null)}
                className="rounded-lg px-3 py-1 text-2xl leading-none text-gray-400 hover:bg-gray-100"
                aria-label="Close review panel"
              >
                ×
              </button>
            </div>

            <Row k="Reviewer" v={sel.customerName} />
            <Row k="Email" v={sel.customerEmail} />
            <Row k="Submitted" v={formatDate(sel.createdAt)} />
            <Row k="Rating" v={`${'★'.repeat(sel.rating)}${'☆'.repeat(5 - sel.rating)} (${sel.rating}/5)`} />
            {sel.rejectionReason && (
              <div className="mt-3 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                <div className="font-semibold uppercase tracking-wide">Rejection reason</div>
                <p className="mt-1 text-sm">{sel.rejectionReason}</p>
              </div>
            )}

            <div className="mt-4 border-t border-gray-100 pt-4">
              <div className="text-xs font-semibold uppercase tracking-wide text-gray-400">Title</div>
              <div className="mt-1 text-sm font-semibold text-gray-900">{sel.title}</div>

              <div className="mt-3 text-xs font-semibold uppercase tracking-wide text-gray-400">Review</div>
              <p className="mt-1 whitespace-pre-line text-sm text-gray-700">{sel.reviewText}</p>
            </div>

            {Array.isArray(sel.attachments) && sel.attachments.length > 0 && (
              <div className="mt-4 border-t border-gray-100 pt-4">
                <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-400">
                  Attachments ({sel.attachments.length})
                </div>
                <div className="flex flex-wrap gap-2.5">
                  {sel.attachments.map(att => {
                    const url = resolveUploadUrl(att.fileUrl)
                    return att.mediaType === 'VIDEO' ? (
                      <video
                        key={att.id}
                        src={url}
                        controls
                        className="h-28 w-44 rounded-lg border bg-black object-cover"
                      />
                    ) : (
                      <a key={att.id} href={url} target="_blank" rel="noreferrer">
                        <img
                          src={url}
                          alt={att.originalFilename || 'Review attachment'}
                          className="h-24 w-24 rounded-lg border object-cover"
                        />
                      </a>
                    )
                  })}
                </div>
              </div>
            )}

            {sel.statusLabel === 'Pending' && (
              <div className="mt-6 flex gap-2 border-t border-gray-100 pt-4">
                <Btn disabled={busyId === sel.id} onClick={() => updateStatus(sel.id, 'APPROVED')}>
                  Approve
                </Btn>
                <Btn
                  variant="s"
                  disabled={busyId === sel.id}
                  onClick={() => {
                    setRejectTarget(sel)
                    setRejectReason('')
                    setRejectErr('')
                  }}
                >
                  Reject
                </Btn>
              </div>
            )}
          </aside>
        </>
      )}

      {rejectTarget && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <h3 className="text-base font-bold text-gray-900">Reject review</h3>
            <p className="mt-1 text-xs text-gray-500">
              Provide a reason for rejecting "{rejectTarget.title}".
            </p>
            <textarea
              rows={3}
              value={rejectReason}
              onChange={e => {
                setRejectReason(e.target.value)
                setRejectErr('')
              }}
              placeholder="e.g. Contains inappropriate language or unrelated media"
              className="mt-3 w-full rounded-xl border border-gray-300 px-3 py-2 text-sm focus:border-primary focus:outline-none"
            />
            {rejectErr && <p className="mt-1 text-xs text-red-600">{rejectErr}</p>}
            <div className="mt-4 flex justify-end gap-2">
              <Btn
                type="button"
                variant="s"
                disabled={busyId === rejectTarget.id}
                onClick={() => setRejectTarget(null)}
              >
                Cancel
              </Btn>
              <button
                type="button"
                disabled={busyId === rejectTarget.id}
                onClick={async () => {
                  const trimmed = rejectReason.trim()
                  if (!trimmed) {
                    setRejectErr('Please enter a rejection reason.')
                    return
                  }
                  await updateStatus(rejectTarget.id, 'REJECTED', trimmed)
                  setRejectTarget(null)
                }}
                className="rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-700 disabled:opacity-50"
              >
                {busyId === rejectTarget.id ? 'Rejecting...' : 'Confirm Reject'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
