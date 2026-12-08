
import { Badge, Card } from '../../components/ui'
import { PageHead, Pagination, ATable as Table, Tabs, SearchBox } from '../../components/admin'
import { useAuth } from '../../auth'
import {
  getAdminCancellationRequestsApi,
  getAdminCancellationRequestApi,
  reviewCancellationRequestApi,
  updateCancellationWarehouseStatusApi,
  updateCancellationRtoStatusApi,
} from '../../services/cancellationService'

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
  ['WAREHOUSE_REVIEW', 'Warehouse review'],
  ['APPROVED', 'Approved'],
  ['RTO_REQUESTED', 'RTO requested'],
  ['RTO_IN_TRANSIT', 'RTO in transit'],
  ['COMPLETED', 'Completed'],
  ['REFUNDED', 'Refunded'],
  ['REJECTED', 'Rejected'],
]

const WAREHOUSE_ACTIONS = [
  'STOPPED_SUCCESSFULLY',
  'PACKING_ALREADY_COMPLETED',
  'READY_FOR_RIDER_PICKUP',
  'PARCEL_HANDED_TO_RIDER',
  'UNABLE_TO_STOP',
]

const RTO_STATUSES = [
  'RTO_REQUESTED',
  'RTO_IN_TRANSIT',
  'RTO_RECEIVED',
  'QC_PENDING',
  'QC_PASSED',
  'QC_FAILED',
]

const label = value =>
  String(value || '-')
    .replaceAll('_', ' ')
    .toLowerCase()
    .replace(/\b\w/g, c => c.toUpperCase())

function Row({ k, children }) {
  return (
    <div className="flex gap-3 border-b border-gray-100 py-2 text-sm last:border-0">
      <div className="w-32 shrink-0 text-gray-500">{k}</div>
      <div className="min-w-0 flex-1 break-words font-medium">
        {children || '-'}
      </div>
    </div>
  )
}

function CancellationItems({ items = [] }) {
  if (!items.length) {
    return (
      <p className="text-sm text-gray-500">
        No cancellation items found.
      </p>
    )
  }

  return (
    <div className="overflow-x-auto rounded-xl border">
      <table className="w-full text-left text-sm">
        <thead className="bg-gray-50 text-gray-600">
          <tr>
            <th className="px-3 py-2">Product</th>
            <th className="px-3 py-2">Requested</th>
            <th className="px-3 py-2">Approved</th>
            <th className="px-3 py-2">Unit amount</th>
            <th className="px-3 py-2">Refund</th>
            <th className="px-3 py-2">Status</th>
          </tr>
        </thead>
        <tbody>
          {items.map(item => (
            <tr key={item.id} className="border-t">
              <td className="px-3 py-3">
                <div className="font-medium">
                  {item.productName || `Product #${item.productId || item.orderItemId}`}
                </div>
                {item.variantName && (
                  <div className="text-xs text-gray-500">
                    {item.variantName}
                  </div>
                )}
              </td>
              <td className="px-3 py-3">
                {item.requestedQuantity}
              </td>
              <td className="px-3 py-3">
                {item.approvedQuantity ?? '-'}
              </td>
              <td className="px-3 py-3">
                {money(item.unitNetPaidAmount)}
              </td>
              <td className="px-3 py-3">
                {money(item.approvedRefundAmount)}
              </td>
              <td className="px-3 py-3">
                <Badge s={item.status} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function CancellationDetail({
  requestId,
  onClose,
  onUpdated,
}) {
  const [request, setRequest] = useState(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  const [decision, setDecision] = useState('APPROVE')
  const [adminNote, setAdminNote] = useState('')
  const [approvedItems, setApprovedItems] = useState({})
  const [confirmReviewOpen, setConfirmReviewOpen] = useState(false)

  const [warehouseAction, setWarehouseAction] = useState(
    'STOPPED_SUCCESSFULLY'
  )
  const [warehouseNote, setWarehouseNote] = useState('')

  const [rtoStatus, setRtoStatus] = useState('RTO_REQUESTED')
  const [trackingReference, setTrackingReference] = useState('')
  const [rtoNote, setRtoNote] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setErr('')

    try {
      const data = await getAdminCancellationRequestApi(requestId)
      setRequest(data)

      setAdminNote(data.adminNote || '')

      const initial = {}
      ;(data.items || []).forEach(item => {
        initial[item.orderItemId] = {
          selected: true,
          quantity: item.approvedQuantity || item.requestedQuantity || 1,
        }
      })
      setApprovedItems(initial)
    } catch (e) {
      setErr(e.message || 'Could not load cancellation request')
    } finally {
      setLoading(false)
    }
  }, [requestId])

  useEffect(() => {
    load()
  }, [load])

  const updateItem = (id, field, value) => {
    setApprovedItems(current => ({
      ...current,
      [id]: {
        ...current[id],
        [field]: value,
      },
    }))
  }

  const saveReview = async () => {
    if (!request) return

    const items = (request.items || [])
      .filter(item => approvedItems[item.orderItemId]?.selected)
      .map(item => ({
        orderItemId: item.orderItemId,
        approvedQuantity: Number(
          approvedItems[item.orderItemId]?.quantity
        ),
      }))

    if (decision === 'APPROVE') {
      if (!items.length) {
        setErr('Select at least one item to approve.')
        return
      }

      const invalid = items.some(item =>
        !Number.isInteger(item.approvedQuantity) ||
        item.approvedQuantity <= 0 ||
        item.approvedQuantity >
          (request.items.find(
            x => x.orderItemId === item.orderItemId
          )?.requestedQuantity || 0)
      )

      if (invalid) {
        setErr('Approved quantities must be positive and cannot exceed requested quantities.')
        return
      }
    }

    setErr('')
    setConfirmReviewOpen(true)
  }

  const executeReview = async () => {
    if (!request) return

    const items = (request.items || [])
      .filter(item => approvedItems[item.orderItemId]?.selected)
      .map(item => ({
        orderItemId: item.orderItemId,
        approvedQuantity: Number(
          approvedItems[item.orderItemId]?.quantity
        ),
      }))

    setConfirmReviewOpen(false)
    setBusy(true)
    setErr('')

    try {
      await reviewCancellationRequestApi(request.id, {
        decision,
        adminNote: adminNote.trim(),
        approvedItems: decision === 'APPROVE' ? items : [],
      })

      await load()
      onUpdated()
    } catch (e) {
      setErr(e.message || 'Could not review cancellation request')
    } finally {
      setBusy(false)
    }
  }

  const saveWarehouse = async () => {
    if (!request) return

    setBusy(true)
    setErr('')

    try {
      await updateCancellationWarehouseStatusApi(request.id, {
        warehouseAction,
        warehouseNote: warehouseNote.trim(),
      })

      await load()
      onUpdated()
    } catch (e) {
      setErr(e.message || 'Could not update warehouse status')
    } finally {
      setBusy(false)
    }
  }

  const saveRto = async () => {
    if (!request) return

    setBusy(true)
    setErr('')

    try {
      await updateCancellationRtoStatusApi(request.id, {
        rtoStatus,
        trackingReference: trackingReference.trim() || null,
        adminNote: rtoNote.trim(),
      })

      await load()
      onUpdated()
    } catch (e) {
      setErr(e.message || 'Could not update RTO status')
    } finally {
      setBusy(false)
    }
  }

  const canReview =
    request &&
    request.status === 'PENDING'

  const canUpdateWarehouse =
    request &&
    !canReview &&
    !['REJECTED', 'COMPLETED', 'REFUNDED', 'CANCELLED', 'FAILED'].includes(
      request.status
    ) &&
    !['RTO', 'RTO_REQUESTED', 'RTO_IN_TRANSIT', 'RTO_RECEIVED', 'QC_PENDING'].includes(
      request.requestStage
    )

  const canUpdateRto =
    request &&
    !canReview &&
    !['REJECTED', 'COMPLETED', 'REFUNDED', 'CANCELLED', 'FAILED'].includes(
      request.status
    ) &&
    (['RTO', 'RTO_REQUESTED', 'RTO_IN_TRANSIT', 'RTO_RECEIVED', 'QC_PENDING'].includes(
      request.requestStage
    ) ||
      [
        'RTO_REQUESTED',
        'RTO_IN_TRANSIT',
        'RTO_RECEIVED',
        'QC_PENDING',
      ].includes(request.status))

  return (
    <>
      <button
        type="button"
        aria-label="Close cancellation details"
        onClick={onClose}
        className="fixed inset-0 z-40 cursor-default bg-black/30"
      />

      <aside className="fixed inset-y-0 right-0 z-50 w-full max-w-2xl overflow-y-auto bg-white p-5 shadow-2xl sm:p-6">
        <div className="mb-5 flex items-start justify-between gap-3 border-b pb-4">
          <div>
            <h2 className="text-lg font-semibold">
              Cancellation request #{requestId}
            </h2>
            {request && (
              <div className="mt-2 flex flex-wrap gap-2">
                <Badge s={request.status} />
                <Badge s={request.requestStage} />
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-3 py-1 text-2xl text-gray-400 hover:bg-gray-100"
          >
            ×
          </button>
        </div>

        {loading ? (
          <p className="py-12 text-center text-sm text-gray-500">
            Loading cancellation request...
          </p>
        ) : request ? (
          <>
            <Card className="mb-4 rounded-xl p-4">
              <Row k="Order number">{request.orderNumber}</Row>
              <Row k="Order ID">{request.orderId}</Row>
              <Row k="Request type">{label(request.cancellationType)}</Row>
              <Row k="Stage">{label(request.requestStage)}</Row>
              <Row k="Status">{label(request.status)}</Row>
              <Row k="Reason code">{label(request.reasonCode)}</Row>
              <Row k="Customer reason">{request.customerReason}</Row>
              <Row k="Requested at">{when(request.requestedAt)}</Row>
              <Row k="Reviewed at">{when(request.reviewedAt)}</Row>
              <Row k="Reviewed by">{request.reviewedBy}</Row>
              <Row k="Requested refund">
                {money(request.requestedRefundAmount)}
              </Row>
              <Row k="Approved refund">
                {money(request.approvedRefundAmount)}
              </Row>
              <Row k="Admin note">{request.adminNote}</Row>
            </Card>

            <h3 className="mb-2 font-semibold">Requested items</h3>

            <CancellationItems items={request.items || []} />

            {canReview && (
              <Card className="mt-5 rounded-xl p-4">
                <h3 className="mb-3 font-semibold">
                  Review cancellation
                </h3>

                <div className="mb-3">
                  <label className="mb-1 block text-sm font-medium">
                    Decision
                  </label>
                  <select
                    value={decision}
                    onChange={e => setDecision(e.target.value)}
                    className={inp}
                    disabled={busy}
                  >
                    <option value="APPROVE">Approve</option>
                    <option value="REJECT">Reject</option>
                  </select>
                </div>

                {decision === 'APPROVE' && (
                  <div className="mb-3">
                    <p className="mb-2 text-sm font-medium">
                      Select items and approve quantities
                    </p>

                    {(request.items || []).map(item => {
                      const current = approvedItems[item.orderItemId] || {}

                      return (
                        <div
                          key={item.id}
                          className="mb-2 rounded-lg border p-3"
                        >
                          <label className="flex items-center gap-2 text-sm font-medium">
                            <input
                              type="checkbox"
                              checked={Boolean(current.selected)}
                              onChange={e =>
                                updateItem(
                                  item.orderItemId,
                                  'selected',
                                  e.target.checked
                                )
                              }
                              disabled={busy}
                            />
                            {item.productName || `Product #${item.productId}`}
                          </label>

                          <div className="mt-2 flex flex-wrap items-center justify-between gap-3 text-sm">
                            <span className="text-gray-500">
                              Requested: {item.requestedQuantity}
                            </span>

                            <label className="flex items-center gap-2">
                              Approved quantity
                              <input
                                type="number"
                                min="1"
                                max={item.requestedQuantity}
                                value={current.quantity ?? item.requestedQuantity}
                                onChange={e =>
                                  updateItem(
                                    item.orderItemId,
                                    'quantity',
                                    e.target.value
                                  )
                                }
                                disabled={busy || !current.selected}
                                className="w-20 rounded-lg border px-2 py-1"
                              />
                            </label>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}

                <label className="mb-1 block text-sm font-medium">
                  Admin note
                </label>
                <textarea
                  rows={3}
                  maxLength={1000}
                  value={adminNote}
                  onChange={e => setAdminNote(e.target.value)}
                  className={inp}
                  placeholder="Add review notes..."
                  disabled={busy}
                />

                <button
                  type="button"
                  onClick={saveReview}
                  disabled={busy}
                  className="mt-3 w-full rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
                >
                  {busy ? 'Saving...' : 'Submit review'}
                </button>
              </Card>
            )}

            {canUpdateWarehouse && (
              <Card className="mt-5 rounded-xl p-4">
                <h3 className="mb-3 font-semibold">
                  Warehouse confirmation
                </h3>

                <label className="mb-1 block text-sm font-medium">
                  Warehouse action
                </label>
                <select
                  value={warehouseAction}
                  onChange={e => setWarehouseAction(e.target.value)}
                  className={inp}
                  disabled={busy}
                >
                  {WAREHOUSE_ACTIONS.map(action => (
                    <option key={action} value={action}>
                      {label(action)}
                    </option>
                  ))}
                </select>

                <label className="mb-1 mt-3 block text-sm font-medium">
                  Warehouse note
                </label>
                <textarea
                  rows={2}
                  maxLength={1000}
                  value={warehouseNote}
                  onChange={e => setWarehouseNote(e.target.value)}
                  className={inp}
                  placeholder="Record what happened in the warehouse..."
                  disabled={busy}
                />

                <button
                  type="button"
                  onClick={saveWarehouse}
                  disabled={busy}
                  className="mt-3 w-full rounded-lg border border-primary px-4 py-2 text-sm font-medium text-primary disabled:opacity-50"
                >
                  Update warehouse status
                </button>
              </Card>
            )}

            {canUpdateRto && (
              <Card className="mt-5 rounded-xl p-4">
                <h3 className="mb-3 font-semibold">
                  Return to origin progress
                </h3>

                <label className="mb-1 block text-sm font-medium">
                  RTO status
                </label>
                <select
                  value={rtoStatus}
                  onChange={e => setRtoStatus(e.target.value)}
                  className={inp}
                  disabled={busy}
                >
                  {RTO_STATUSES.map(status => (
                    <option key={status} value={status}>
                      {label(status)}
                    </option>
                  ))}
                </select>

                <label className="mb-1 mt-3 block text-sm font-medium">
                  Tracking reference
                </label>
                <input
                  value={trackingReference}
                  onChange={e => setTrackingReference(e.target.value)}
                  maxLength={150}
                  className={inp}
                  placeholder="Courier tracking / AWB reference"
                  disabled={busy}
                />

                <label className="mb-1 mt-3 block text-sm font-medium">
                  Admin note
                </label>
                <textarea
                  rows={2}
                  maxLength={1000}
                  value={rtoNote}
                  onChange={e => setRtoNote(e.target.value)}
                  className={inp}
                  placeholder="Add RTO progress notes..."
                  disabled={busy}
                />

                <button
                  type="button"
                  onClick={saveRto}
                  disabled={busy}
                  className="mt-3 w-full rounded-lg border border-primary px-4 py-2 text-sm font-medium text-primary disabled:opacity-50"
                >
                  Update RTO status
                </button>
              </Card>
            )}

            <p className="mt-4 rounded-lg bg-amber-50 p-3 text-xs text-amber-800">
              Approving a cancellation request does not issue a refund.
              Refunds must be reviewed and processed separately in Refund Management.
            </p>
          </>
        ) : (
          <p className="py-8 text-center text-sm text-gray-500">
            Cancellation request not found.
          </p>
        )}

        {err && (
          <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-600">
            {err}
          </p>
        )}
      </aside>

      {confirmReviewOpen && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          onClick={() => !busy && setConfirmReviewOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl space-y-4"
            onClick={e => e.stopPropagation()}
          >
            <div>
              <h3 className="text-base font-bold text-gray-900">
                {decision === 'APPROVE'
                  ? 'Confirm Cancellation Approval'
                  : 'Confirm Cancellation Rejection'}
              </h3>
              <p className="mt-1.5 text-xs text-gray-600">
                {decision === 'APPROVE'
                  ? 'Approve the selected cancellation quantities? This will not issue a refund automatically.'
                  : 'Are you sure you want to reject this cancellation request?'}
              </p>
            </div>

            <div className="flex justify-end gap-2 border-t border-gray-100 pt-3">
              <button
                type="button"
                disabled={busy}
                onClick={() => setConfirmReviewOpen(false)}
                className="rounded-lg border border-gray-200 px-4 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={executeReview}
                className={`rounded-lg px-4 py-2 text-xs font-semibold text-white disabled:opacity-50 ${
                  decision === 'APPROVE'
                    ? 'bg-primary hover:opacity-90'
                    : 'bg-rose-600 hover:bg-rose-700'
                }`}
              >
                {busy
                  ? 'Submitting...'
                  : decision === 'APPROVE'
                    ? 'Confirm Approve'
                    : 'Confirm Reject'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

export function AdminCancellations({ embedded = false }) {
  const { notify } = useAuth()

  const [list, setList] = useState([])
  const [tab, setTab] = useState('ALL')
  const [q, setQ] = useState('')
  const [page, setPage] = useState(0)
  const PAGE_SIZE = 15
  const [selectedId, setSelectedId] = useState(null)
  const [loading, setLoading] = useState(true)
  const [err, setErr] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setErr('')

    try {
      const data = await getAdminCancellationRequestsApi()
      setList(Array.isArray(data) ? data : [])
    } catch (e) {
      setErr(e.message || 'Could not load cancellation requests')
      setList([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const count = status =>
    list.filter(item => item.status === status).length

  const filtered = useMemo(() => {
    return list.filter(item => {
      const statusMatch =
        tab === 'ALL' || item.status === tab

      const searchMatch =
        !q ||
        [
          item.orderNumber,
          item.customerName,
          item.customerEmail,
          item.customerPhone,
          item.reasonCode,
          item.customerReason,
        ]
          .filter(Boolean)
          .some(value =>
            String(value).toLowerCase().includes(q.toLowerCase())
          )

      return statusMatch && searchMatch
    })
  }, [list, tab, q])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages - 1)
  const paged = filtered.slice(safePage * PAGE_SIZE, (safePage + 1) * PAGE_SIZE)

  const openRequest = async id => {
    setSelectedId(id)
  }

  const handleUpdated = async () => {
    await load()
    notify?.('Cancellation request updated')
  }

  return (
    <div>
      {!embedded && (
        <PageHead
          icon="cart"
          title="Cancellation Management"
          sub={`${list.length} cancellation requests`}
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

      {err && (
        <p role="alert" className="mb-3 rounded-lg bg-red-50 p-3 text-sm text-red-600">
          {err}
        </p>
      )}

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <SearchBox
          className="max-w-xl flex-1"
          value={q}
          onChange={val => {
            setQ(val)
            setPage(0)
          }}
          placeholder="Search order number, reason or customer..."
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
          empty={loading ? 'Loading cancellation requests...' : 'No cancellation requests found.'}
          head={[
            'Request',
            'Order',
            'Type',
            'Stage',
            'Reason',
            'Requested refund',
            'Status',
            'Requested at',
            'Details',
          ]}
          rows={paged.map(item => [
            <span key={`id-${item.id}`} className="font-medium">
              #{item.id}
            </span>,
            item.orderNumber || `Order #${item.orderId}`,
            label(item.cancellationType),
            label(item.requestStage),
            <span
              key={`reason-${item.id}`}
              className="max-w-40 truncate"
              title={item.customerReason || item.reasonCode}
            >
              {item.customerReason || label(item.reasonCode)}
            </span>,
            money(item.requestedRefundAmount),
            <Badge key={`status-${item.id}`} s={item.status} />,
            when(item.requestedAt),
            <button
              key={`details-${item.id}`}
              type="button"
              onClick={() => openRequest(item.id)}
              className="font-semibold text-primary hover:underline"
            >
              Review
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

        {!loading && (
          <p className="mt-3 text-xs text-gray-500">
            Cancellation approvals and warehouse/RTO updates are managed here.
            Refunds are handled separately.
          </p>
        )}
      </Card>

      {selectedId !== null && (
        <CancellationDetail
          requestId={selectedId}
          onClose={() => setSelectedId(null)}
          onUpdated={handleUpdated}
        />
      )}
    </div>
  )
}
