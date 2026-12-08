import { Badge, Card } from '../../components/ui'
import { PageHead, Pagination, ATable as Table, Tabs, SearchBox } from '../../components/admin'
import { useAuth } from '../../auth'
import {
  getAdminRefundsApi,
  createRefundAllocationApi,
  retryRefundAllocationApi,
  completeManualPayoutApi,
} from '../../services/refundService'

import { useCallback, useEffect, useMemo, useState } from 'react'

const money = value =>
  `₹${Number(value || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`

const when = value =>
  value ? new Date(value).toLocaleString('en-IN') : '-'

const inp =
  'w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-primary'

const STATUS_TABS = [
  ['ALL', 'All'],
  ['PENDING', 'Pending'],
  ['PROCESSING', 'Processing'],
  ['PARTIALLY_PROCESSED', 'Partial'],
  ['PROCESSED', 'Processed'],
  ['FAILED', 'Failed'],
  ['CANCELLED', 'Cancelled'],
]

const REFUND_MODES = ['ORIGINAL_SOURCE', 'WALLET_ONLY', 'MANUAL_PAYOUT', 'CUSTOM_SPLIT']
const REFUND_REASONS = [
  'RETURN',
  'CANCELLATION',
  'RTO',
  'REPLACEMENT_UNAVAILABLE',
  'GOODWILL',
  'OTHER',
]

function Row({ k, children }) {
  return (
    <div className="flex gap-3 border-b border-gray-100 py-2 text-sm last:border-0">
      <div className="w-36 shrink-0 text-gray-500">{k}</div>
      <div className="min-w-0 flex-1 break-words font-medium">{children || '-'}</div>
    </div>
  )
}

function CreateRefundModal({ onClose, onCreated }) {
  const [form, setForm] = useState({
    orderId: '',
    returnRequestId: '',
    cancellationRequestId: '',
    refundMode: 'ORIGINAL_SOURCE',
    refundReason: 'RETURN',
    totalRefundAmount: '',
    walletAmount: '0.00',
    razorpayAmount: '0.00',
    manualAmount: '0.00',
    customerNote: '',
    adminNote: '',
  })
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  const set = (k, v) => setForm(prev => ({ ...prev, [k]: v }))

  const submit = async e => {
    e.preventDefault()
    setBusy(true)
    setErr('')
    try {
      await createRefundAllocationApi({
        orderId: Number(form.orderId),
        returnRequestId: form.returnRequestId ? Number(form.returnRequestId) : null,
        cancellationRequestId: form.cancellationRequestId ? Number(form.cancellationRequestId) : null,
        refundMode: form.refundMode,
        refundReason: form.refundReason,
        totalRefundAmount: Number(form.totalRefundAmount),
        walletAmount: Number(form.walletAmount || 0),
        razorpayAmount: Number(form.razorpayAmount || 0),
        manualAmount: Number(form.manualAmount || 0),
        customerNote: form.customerNote || null,
        adminNote: form.adminNote || null,
        idempotencyKey: crypto.randomUUID(),
      })
      await onCreated()
      onClose()
    } catch (e) {
      setErr(e.message || 'Could not create refund allocation')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl" onClick={e => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Create Refund Allocation</h2>
          <button type="button" onClick={onClose} className="text-2xl text-gray-400 hover:text-gray-700">&times;</button>
        </div>
        {err && <p className="mb-3 rounded-lg bg-red-50 p-3 text-sm text-red-600">{err}</p>}
        <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
          <label className="text-sm">
            <span className="mb-1 block font-medium">Order ID *</span>
            <input type="number" required value={form.orderId} onChange={e => set('orderId', e.target.value)} className={inp} />
          </label>
          <label className="text-sm">
            <span className="mb-1 block font-medium">Total Amount (₹) *</span>
            <input type="number" step="0.01" min="0.01" required value={form.totalRefundAmount} onChange={e => set('totalRefundAmount', e.target.value)} className={inp} />
          </label>
          <label className="text-sm">
            <span className="mb-1 block font-medium">Refund Mode</span>
            <select value={form.refundMode} onChange={e => set('refundMode', e.target.value)} className={inp}>
              {REFUND_MODES.map(m => <option key={m} value={m}>{m}</option>)}
            </select>
          </label>
          <label className="text-sm">
            <span className="mb-1 block font-medium">Reason</span>
            <select value={form.refundReason} onChange={e => set('refundReason', e.target.value)} className={inp}>
              {REFUND_REASONS.map(r => <option key={r} value={r}>{r}</option>)}
            </select>
          </label>
          <label className="text-sm">
            <span className="mb-1 block font-medium">Return Request ID</span>
            <input type="number" value={form.returnRequestId} onChange={e => set('returnRequestId', e.target.value)} className={inp} />
          </label>
          <label className="text-sm">
            <span className="mb-1 block font-medium">Cancellation Request ID</span>
            <input type="number" value={form.cancellationRequestId} onChange={e => set('cancellationRequestId', e.target.value)} className={inp} />
          </label>

          {form.refundMode === 'CUSTOM_SPLIT' && (
            <>
              <label className="text-sm">
                <span className="mb-1 block font-medium">Wallet Amount</span>
                <input type="number" step="0.01" min="0" value={form.walletAmount} onChange={e => set('walletAmount', e.target.value)} className={inp} />
              </label>
              <label className="text-sm">
                <span className="mb-1 block font-medium">Razorpay Amount</span>
                <input type="number" step="0.01" min="0" value={form.razorpayAmount} onChange={e => set('razorpayAmount', e.target.value)} className={inp} />
              </label>
              <label className="text-sm sm:col-span-2">
                <span className="mb-1 block font-medium">Manual COD Amount</span>
                <input type="number" step="0.01" min="0" value={form.manualAmount} onChange={e => set('manualAmount', e.target.value)} className={inp} />
              </label>
            </>
          )}

          <label className="text-sm sm:col-span-2">
            <span className="mb-1 block font-medium">Customer Note</span>
            <input value={form.customerNote} onChange={e => set('customerNote', e.target.value)} className={inp} />
          </label>
          <label className="text-sm sm:col-span-2">
            <span className="mb-1 block font-medium">Admin Note</span>
            <input value={form.adminNote} onChange={e => set('adminNote', e.target.value)} className={inp} />
          </label>

          <div className="mt-2 flex justify-end gap-2 sm:col-span-2">
            <button type="button" onClick={onClose} className="rounded-lg border px-4 py-2 text-sm">Cancel</button>
            <button type="submit" disabled={busy} className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50">
              {busy ? 'Creating...' : 'Create Allocation'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

function RefundDetail({ allocation, onClose, onUpdated }) {
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState('')
  const [err, setErr] = useState('')

  const handleRetry = async () => {
    setBusy(true)
    setErr('')
    try {
      await retryRefundAllocationApi(allocation.id)
      await onUpdated()
      onClose()
    } catch (e) {
      setErr(e.message || 'Retry failed')
    } finally {
      setBusy(false)
    }
  }

  const handleManualComplete = async () => {
    setBusy(true)
    setErr('')
    try {
      await completeManualPayoutApi(allocation.id, note)
      await onUpdated()
      onClose()
    } catch (e) {
      setErr(e.message || 'Manual payout completion failed')
    } finally {
      setBusy(false)
    }
  }

  const canRetryRazorpay = allocation.razorpayStatus === 'FAILED'
  const canCompleteManual =
    Number(allocation.manualAmount || 0) > 0 &&
    allocation.manualStatus !== 'PROCESSED' &&
    allocation.manualStatus !== 'NOT_REQUIRED' &&
    allocation.allocationStatus !== 'CANCELLED'

  return (
    <>
      <div className="fixed inset-0 z-40 bg-black/40" onClick={onClose} aria-hidden="true" />
      <aside className="fixed inset-y-0 right-0 z-50 w-full max-w-xl overflow-y-auto bg-white p-6 shadow-2xl">
        <div className="mb-4 flex items-center justify-between border-b pb-3">
          <div>
            <h2 className="text-lg font-semibold">Refund Allocation #{allocation.id}</h2>
            <p className="text-xs text-gray-500">Order #{allocation.orderId} · Created {when(allocation.createdAt)}</p>
          </div>
          <button type="button" onClick={onClose} className="text-2xl text-gray-400 hover:text-gray-700">&times;</button>
        </div>

        {err && <p className="mb-3 rounded-lg bg-red-50 p-3 text-sm text-red-600">{err}</p>}

        <div className="space-y-4">
          <Card className="rounded-xl p-4">
            <Row k="Allocation Status"><Badge s={allocation.allocationStatus} /></Row>
            <Row k="Mode">{allocation.refundMode}</Row>
            <Row k="Reason">{allocation.refundReason}</Row>
            <Row k="Total Refund">{money(allocation.totalRefundAmount)}</Row>
            <Row k="Return Request">{allocation.returnRequestId ? `#${allocation.returnRequestId}` : '-'}</Row>
            <Row k="Cancellation Req">{allocation.cancellationRequestId ? `#${allocation.cancellationRequestId}` : '-'}</Row>
            <Row k="Completed At">{when(allocation.completedAt)}</Row>
            <Row k="Failure Reason">{allocation.failureReason}</Row>
            <Row k="Admin Note">{allocation.adminNote}</Row>
          </Card>

          <Card className="rounded-xl p-4">
            <h3 className="mb-2 text-sm font-semibold">Payment Legs</h3>
            <Row k="Wallet">{money(allocation.walletAmount)} · <Badge s={allocation.walletStatus} /></Row>
            <Row k="Razorpay">
              {money(allocation.razorpayAmount)} · <Badge s={allocation.razorpayStatus} />
              {allocation.razorpayRefundId ? ` (${allocation.razorpayRefundId})` : ''}
            </Row>
            <Row k="Manual / COD">{money(allocation.manualAmount)} · <Badge s={allocation.manualStatus} /></Row>
          </Card>

          {canRetryRazorpay && (
            <Card className="rounded-xl p-4">
              <h3 className="mb-2 text-sm font-semibold">Retry Failed Razorpay Leg</h3>
              <button
                type="button"
                disabled={busy}
                onClick={handleRetry}
                className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
              >
                {busy ? 'Retrying...' : 'Retry Razorpay Refund'}
              </button>
            </Card>
          )}

          {canCompleteManual && (
            <Card className="rounded-xl p-4">
              <h3 className="mb-2 text-sm font-semibold">Complete Manual COD Payout</h3>
              <input
                value={note}
                onChange={e => setNote(e.target.value)}
                placeholder="Payout reference / UPI / bank note"
                className={`${inp} mb-3`}
              />
              <button
                type="button"
                disabled={busy}
                onClick={handleManualComplete}
                className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
              >
                {busy ? 'Completing...' : 'Mark Manual Payout Completed'}
              </button>
            </Card>
          )}
        </div>
      </aside>
    </>
  )
}

export function AdminRefunds({ embedded = false }) {
  const { notify } = useAuth()
  const [list, setList] = useState([])
  const [tab, setTab] = useState('ALL')
  const [q, setQ] = useState('')
  const [selected, setSelected] = useState(null)
  const [createOpen, setCreateOpen] = useState(false)
  const [loading, setLoading] = useState(true)
  const [err, setErr] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setErr('')
    try {
      const data = await getAdminRefundsApi()
      setList(Array.isArray(data) ? data : [])
    } catch (e) {
      setErr(e.message || 'Could not load refunds')
      setList([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const count = status => list.filter(i => i.allocationStatus === status).length

  const filtered = useMemo(() => {
    return list.filter(item => {
      const statusMatch = tab === 'ALL' || item.allocationStatus === tab
      const searchMatch =
        !q ||
        [
          String(item.id),
          String(item.orderId),
          item.razorpayRefundId,
          item.refundMode,
          item.refundReason,
        ]
          .filter(Boolean)
          .some(v => String(v).toLowerCase().includes(q.toLowerCase()))
      return statusMatch && searchMatch
    })
  }, [list, tab, q])

  const [page, setPage] = useState(0)
  const PAGE_SIZE = 15
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages - 1)
  const paged = filtered.slice(safePage * PAGE_SIZE, (safePage + 1) * PAGE_SIZE)

  return (
    <div>
      {!embedded && (
        <PageHead
          icon="tag"
          title="Refund Management"
          sub={`${list.length} refund allocations`}
        />
      )}

      <Tabs
        value={tab}
        onChange={t => {
          setTab(t)
          setPage(0)
        }}
        tabs={STATUS_TABS.map(([key, title]) => [
          key,
          title,
          key === 'ALL' ? list.length : count(key),
        ])}
      />

      {err && <p className="mb-3 rounded-lg bg-red-50 p-3 text-sm text-red-600">{err}</p>}

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <SearchBox
          className="max-w-xl flex-1"
          value={q}
          onChange={val => {
            setQ(val)
            setPage(0)
          }}
          placeholder="Search allocation ID, order ID or Razorpay refund ID..."
        />
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:opacity-90"
        >
          + Create Refund
        </button>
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
          empty={loading ? 'Loading refund allocations...' : 'No refund allocations found.'}
          head={['ID', 'Order ID', 'Mode', 'Total', 'Wallet / RZP / Manual', 'Status', 'Created', 'Action']}
          rows={paged.map(item => [
            <span key={`id-${item.id}`} className="font-medium">#{item.id}</span>,
            `#${item.orderId}`,
            item.refundMode,
            money(item.totalRefundAmount),
            <span key={`legs-${item.id}`} className="text-xs text-gray-600">
              W:{money(item.walletAmount)} / R:{money(item.razorpayAmount)} / M:{money(item.manualAmount)}
            </span>,
            <Badge key={`st-${item.id}`} s={item.allocationStatus} />,
            when(item.createdAt),
            <button
              key={`btn-${item.id}`}
              type="button"
              onClick={() => setSelected(item)}
              className="font-semibold text-primary hover:underline"
            >
              Manage
            </button>,
          ])}
        />
        <Pagination
          page={safePage}
          totalPages={totalPages}
          totalElements={filtered.length}
          onPageChange={setPage}
          disabled={loading}
        />
      </Card>

      {createOpen && (
        <CreateRefundModal
          onClose={() => setCreateOpen(false)}
          onCreated={async () => {
            await load()
            notify?.('Refund allocation created')
          }}
        />
      )}

      {selected && (
        <RefundDetail
          allocation={selected}
          onClose={() => setSelected(null)}
          onUpdated={async () => {
            await load()
            notify?.('Refund allocation updated')
          }}
        />
      )}
    </div>
  )
}
