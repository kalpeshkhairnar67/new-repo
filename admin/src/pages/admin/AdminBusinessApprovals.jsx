import { Badge, Card } from '../../components/ui'
import { PageHead, Pagination, ATable as Table, Tabs } from '../../components/admin'
import {
  approveBusinessApplicationApi,
  getBusinessApplicationsPagedApi,
  openBusinessDocumentApi,
  rejectBusinessApplicationApi,
} from '../../services/businessApplicationService'
import { useCallback, useEffect, useState } from 'react'

const cap = s => (s ? s.charAt(0) + s.slice(1).toLowerCase() : '')
const DOC = {
  TRADE_LICENSE: 'Trade license',
  BUSINESS_REGISTRATION: 'Business registration',
  ID_PROOF: 'ID proof',
}
const when = d => (d ? new Date(d).toLocaleString('en-IN') : '-')
const isPendingStatus = status => [
  'EMAIL_VERIFIED',
  'DOCUMENT_REVIEW_PENDING',
  'UNDER_DOCUMENT_REVIEW',
].includes(String(status || '').toUpperCase())
const Row = ({ k, v }) => (
  <div className="flex justify-between gap-4 border-b border-gray-100 py-1.5 text-sm last:border-0">
    <span className="text-gray-500">{k}</span>
    <span className="text-right font-medium">{v || '-'}</span>
  </div>
)

export function AdminBusinessApprovals({ embedded = false }) {
  const [list, setList] = useState([])
  const [tab, setTab] = useState('PENDING')
  const [page, setPage] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [totalElements, setTotalElements] = useState(0)
  const [sel, setSel] = useState(null)
  const [reason, setReason] = useState('')
  const [rejecting, setRejecting] = useState(false)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    try {
      setLoading(true)
      const data = await getBusinessApplicationsPagedApi({
        status: tab,
        page,
      })
      const applications = Array.isArray(data?.content) ? data.content : (Array.isArray(data) ? data : [])
      setTotalPages(data?.totalPages || 1)
      setTotalElements(data?.totalElements ?? applications.length)
      setList(applications.map(a => ({
        ...a,
        status: isPendingStatus(a.status) ? 'PENDING' : String(a.status || '').toUpperCase(),
      })))
      setErr('')
    } catch (x) {
      setErr(x.message)
      setList([])
      setTotalPages(1)
      setTotalElements(0)
    } finally {
      setLoading(false)
    }
  }, [tab, page])
  useEffect(() => {
    load()
  }, [load])

  const shown = list
  const count = s => list.filter(a => a.status === s).length
  const open = a => {
    setSel(a)
    setRejecting(false)
    setReason('')
    setErr('')
  }

  const act = async job => {
    setBusy(true)
    setErr('')
    try {
      const updated = await job()
      setSel(updated)
      setRejecting(false)
      await load()
    } catch (x) {
      setErr(x.message)
    } finally {
      setBusy(false)
    }
  }
  const viewDoc = async d => {
    try {
      await openBusinessDocumentApi(sel.id, d.id)
    } catch (x) {
      setErr(x.message)
    }
  }

  return (
    <div>
      {!embedded && (
        <PageHead
          icon="users"
          title="Business approvals"
          sub="Review documents and approve or reject new business accounts"
        />
      )}
      <Tabs
        value={tab}
        onChange={t => {
          setTab(t)
          setPage(0)
          setSel(null)
        }}
        tabs={[
          ['PENDING', 'Pending', count('PENDING')],
          ['APPROVED', 'Approved', count('APPROVED')],
          ['REJECTED', 'Rejected', count('REJECTED')],
          ['ALL', 'All', list.length],
        ]}
      />
      {err && (
        <p role="alert" className="mb-3 text-sm text-red-600">
          {err}
        </p>
      )}
      <div className="grid gap-4 lg:grid-cols-[1fr_380px]">
        <Card className="rounded-2xl p-4 shadow-sm">
          <Table
            empty={loading ? 'Loading...' : 'No applications here.'}
            head={['Business', 'Applicant', 'Type', 'City', 'Applied', 'Status', '']}
            rows={shown.map(a => [
              <span className="font-medium">{a.businessName}</span>,
              <div>
                {a.name}
                <div className="text-xs text-gray-500">{a.email}</div>
              </div>,
              a.businessType || '-',
              a.city,
              when(a.appliedAt),
              <Badge s={cap(a.status)} />,
              <button
                type="button"
                onClick={() => open(a)}
                className="text-sm font-semibold text-primary underline"
              >
                Review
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
              aria-label="Close application panel"
              onClick={() => setSel(null)}
              className="fixed inset-0 z-40 cursor-default bg-black/30"
            />
            <aside className="fixed inset-y-0 right-0 z-50 w-full max-w-md overflow-y-auto bg-white p-5 shadow-2xl sm:p-6">
              <div className="mb-4 flex items-start justify-between border-b border-gray-100 pb-4">
                <div>
                  <h2 className="font-semibold">{sel.businessName}</h2>
                  <div className="mt-2">
                    <Badge s={cap(sel.status)} />
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSel(null)}
                  className="rounded-lg px-3 py-1 text-2xl leading-none text-gray-400 hover:bg-gray-100"
                  aria-label="Close application panel"
                >
                  ×
                </button>
              </div>
              <Row k="Applicant" v={sel.name} />
              <Row k="Email" v={sel.email} />
              <Row k="Mobile" v={sel.phone} />
              <Row k="Business type" v={sel.businessType} />
              <Row k="Registration no" v={sel.registrationNo} />
              <Row k="Location" v={`${sel.city}, ${sel.country}`} />
              <Row k="Address" v={sel.address} />
              <Row k="Code verified" v={when(sel.verifiedAt)} />
              {sel.status !== 'PENDING' && (
                <>
                  <Row k="Reviewed by" v={sel.reviewedBy} />
                  <Row k="Reviewed on" v={when(sel.reviewedAt)} />
                </>
              )}
              {sel.rejectionReason && <Row k="Reason" v={sel.rejectionReason} />}

              <h3 className="mb-1 mt-4 text-sm font-semibold">Documents</h3>
              {sel.documents.map(d => (
                <div key={d.id} className="flex items-center justify-between py-1 text-sm">
                  <span>
                    {DOC[d.type] || d.type}
                    <span className="ml-1 text-xs text-gray-400">({Math.ceil(d.size / 1024)} KB)</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => viewDoc(d)}
                    className="font-semibold text-primary underline"
                  >
                    View
                  </button>
                </div>
              ))}

              {sel.status === 'PENDING' && !rejecting && (
                <div className="mt-4 flex gap-2">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => act(() => approveBusinessApplicationApi(sel.id))}
                    className="flex-1 rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
                  >
                    {busy ? 'Please wait...' : 'Approve'}
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setRejecting(true)}
                    className="flex-1 rounded-lg border border-red-400 px-4 py-2 text-sm font-medium text-red-600 disabled:opacity-60"
                  >
                    Reject
                  </button>
                </div>
              )}
              {sel.status === 'PENDING' && rejecting && (
                <div className="mt-4">
                  <label className="text-sm font-medium" htmlFor="rej">
                    Reason for rejection *
                  </label>
                  <textarea
                    id="rej"
                    rows={3}
                    maxLength={500}
                    value={reason}
                    onChange={e => setReason(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                    placeholder="The applicant will see this reason when they try to log in"
                  />
                  <div className="mt-2 flex gap-2">
                    <button
                      type="button"
                      disabled={busy || !reason.trim()}
                      onClick={() => act(() => rejectBusinessApplicationApi(sel.id, reason.trim()))}
                      className="flex-1 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
                    >
                      Confirm reject
                    </button>
                    <button
                      type="button"
                      onClick={() => setRejecting(false)}
                      className="flex-1 rounded-lg border px-4 py-2 text-sm"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </aside>
          </>
        )}
      </div>
    </div>
  )
}
