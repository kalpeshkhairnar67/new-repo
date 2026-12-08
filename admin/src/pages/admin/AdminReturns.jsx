import { Badge, Card } from '../../components/ui'
import { PageHead, Pagination, ATable as Table, Tabs, SearchBox } from '../../components/admin'
import { useAuth } from '../../auth'
import {
  getAdminReturnRequestsApi,
  getAdminReturnRequestApi,
  reviewReturnRequestApi,
  updateReturnPickupApi,
  recordReturnInspectionApi,
  getReturnInspectionHistoryApi,
  convertReplacementToRefundApi,
} from '../../services/returnService'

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
  ['APPROVED', 'Approved'],
  ['PICKUP_SCHEDULED', 'Pickup scheduled'],
  ['PICKED_UP', 'Picked up'],
  ['RECEIVED_AT_WAREHOUSE', 'At warehouse'],
  ['INSPECTION_COMPLETED', 'Inspected'],
  ['COMPLETED', 'Completed'],
  ['REJECTED', 'Rejected'],
  ['FAILED', 'Failed'],
]

const PICKUP_STATUSES = [
  'SCHEDULED',
  'ASSIGNED',
  'PICKED_UP',
  'RECEIVED',
  'FAILED',
  'CANCELLED',
]

const CONDITIONS = ['SEALED', 'OPENED', 'USED', 'DAMAGED', 'MISSING_PARTS']
const DISPOSITIONS = ['RESTOCK', 'QUARANTINE', 'DAMAGED', 'REJECT']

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

function ReturnDetail({ requestId, onClose, onUpdated }) {
  const [request, setRequest] = useState(null)
  const [inspections, setInspections] = useState([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  // Review state
  const [decision, setDecision] = useState('APPROVE')
  const [adminNote, setAdminNote] = useState('')
  const [approvedItems, setApprovedItems] = useState({})

  // Pickup state
  const [pickupStatus, setPickupStatus] = useState('PICKED_UP')
  const [providerType, setProviderType] = useState('INTERNAL')
  const [providerName, setProviderName] = useState('')
  const [trackingNumber, setTrackingNumber] = useState('')
  const [shippingAwb, setShippingAwb] = useState('')
  const [failureReason, setFailureReason] = useState('')

  // Inspection state
  const [warehouseLocation, setWarehouseLocation] = useState('MAIN-WH')
  const [generalNote, setGeneralNote] = useState('')
  const [inspectionItems, setInspectionItems] = useState({})
  const [convertTarget, setConvertTarget] = useState(null)
  const [convertNote, setConvertNote] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setErr('')
    try {
      const [data, history] = await Promise.all([
        getAdminReturnRequestApi(requestId),
        getReturnInspectionHistoryApi(requestId).catch(() => []),
      ])
      setRequest(data)
      setInspections(Array.isArray(history) ? history : [])

      const reviewMap = {}
      const inspMap = {}
      for (const item of data.items || []) {
        reviewMap[item.id] = {
          selected: true,
          approvedQuantity: item.requestedQuantity,
          resolutionType: item.resolutionType || 'REFUND',
          adminNote: '',
        }
        const qty = item.approvedQuantity ?? item.requestedQuantity ?? 0
        if (qty > 0) {
          inspMap[item.id] = {
            inspectedQuantity: qty,
            acceptedQuantity: qty,
            rejectedQuantity: 0,
            conditionReceived: 'SEALED',
            disposition: 'RESTOCK',
            inspectionNote: '',
          }
        }
      }
      setApprovedItems(reviewMap)
      setInspectionItems(inspMap)
    } catch (e) {
      setErr(e.message || 'Could not load return request')
    } finally {
      setLoading(false)
    }
  }, [requestId])

  useEffect(() => {
    load()
  }, [load])

  const submitReview = async e => {
    e.preventDefault()
    if (!request) return
    setBusy(true)
    setErr('')
    try {
      const payload =
        decision === 'REJECT'
          ? { decision: 'REJECT', adminNote }
          : {
              decision: 'APPROVE',
              adminNote,
              approvedItems: (request.items || [])
                .filter(i => approvedItems[i.id]?.selected)
                .map(i => ({
                  returnRequestItemId: i.id,
                  approvedQuantity: Number(approvedItems[i.id]?.approvedQuantity || 0),
                  resolutionType: approvedItems[i.id]?.resolutionType || 'REFUND',
                  adminNote: approvedItems[i.id]?.adminNote || '',
                })),
            }
      await reviewReturnRequestApi(request.id, payload)
      await load()
      await onUpdated()
    } catch (e) {
      setErr(e.message || 'Review failed')
    } finally {
      setBusy(false)
    }
  }

  const submitPickup = async e => {
    e.preventDefault()
    if (!request) return
    setBusy(true)
    setErr('')
    try {
      await updateReturnPickupApi(request.id, {
        pickupStatus,
        providerType,
        providerName: providerName || null,
        trackingNumber: trackingNumber || null,
        shippingAwb: shippingAwb || null,
        failureReason: failureReason || null,
      })
      await load()
      await onUpdated()
    } catch (e) {
      setErr(e.message || 'Pickup update failed')
    } finally {
      setBusy(false)
    }
  }

  const submitInspection = async e => {
    e.preventDefault()
    if (!request) return
    setBusy(true)
    setErr('')
    try {
      const items = Object.entries(inspectionItems).map(([itemId, val]) => ({
        returnRequestItemId: Number(itemId),
        inspectedQuantity: Number(val.inspectedQuantity),
        acceptedQuantity: Number(val.acceptedQuantity),
        rejectedQuantity: Number(val.rejectedQuantity),
        conditionReceived: val.conditionReceived,
        disposition: val.disposition,
        inspectionNote: val.inspectionNote || '',
      }))
      await recordReturnInspectionApi(request.id, {
        warehouseLocation,
        generalNote,
        items,
      })
      await load()
      await onUpdated()
    } catch (e) {
      setErr(e.message || 'Inspection submission failed')
    } finally {
      setBusy(false)
    }
  }

  const canReview = ['PENDING', 'UNDER_REVIEW'].includes(request?.status)
  const canUpdatePickup = [
    'APPROVED',
    'PICKUP_PENDING',
    'PICKUP_SCHEDULED',
    'PICKED_UP',
    'FAILED',
  ].includes(request?.status)
  const canInspect = ['RECEIVED_AT_WAREHOUSE', 'INSPECTION_PENDING'].includes(request?.status)

  return (
    <>
      <div className="fixed inset-0 z-40 bg-black/40" onClick={onClose} aria-hidden="true" />
      <aside className="fixed inset-y-0 right-0 z-50 w-full max-w-2xl overflow-y-auto bg-white p-6 shadow-2xl">
        <div className="mb-4 flex items-center justify-between border-b pb-3">
          <div>
            <h2 className="text-lg font-semibold">Return Request #{requestId}</h2>
            {request && (
              <p className="text-xs text-gray-500">
                Order {request.orderNumber} · Requested {when(request.requestedAt)}
              </p>
            )}
          </div>
          <button type="button" onClick={onClose} className="text-2xl text-gray-400 hover:text-gray-700">
            &times;
          </button>
        </div>

        {loading && <p className="text-sm text-gray-500">Loading return details...</p>}
        {err && <p className="mb-3 rounded-lg bg-red-50 p-3 text-sm text-red-600">{err}</p>}

        {request && (
          <div className="space-y-5">
            <Card className="rounded-xl p-4">
              <Row k="Status"><Badge s={request.status} /></Row>
              <Row k="Order">{request.orderNumber}</Row>
              <Row k="Customer Note">{request.customerNote}</Row>
              <Row k="Admin Note">{request.adminNote}</Row>
              <Row k="Reviewed At">{when(request.reviewedAt)}</Row>
            </Card>

            <div>
              <h3 className="mb-2 text-sm font-semibold">Return Items</h3>
              <div className="space-y-2">
                {(request.items || []).map(item => (
                  <div key={item.id} className="rounded-xl border p-3 text-sm">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-semibold">
                          {item.productName || `Item #${item.id}`}
                          {item.variantName ? ` (${item.variantName})` : ''}
                        </div>
                        <div className="text-xs text-gray-500">
                          Item ID #{item.id} · Req: {item.requestedQuantity} · Approved: {item.approvedQuantity ?? 0} · {item.resolutionType}
                          {item.resolutionType !== 'REPLACEMENT' && (
                            <>
                              {' · '}
                              <span className="font-medium text-gray-700">
                                Refund preference: {item.refundDestination === 'WALLET' ? 'Wallet (Instant)' : 'Original Source'}
                              </span>
                            </>
                          )}
                        </div>
                        <div className="mt-1 text-xs text-gray-600">
                          Reason: {label(item.reasonCode)} · Condition: {label(item.conditionAtRequest)}
                          {item.customerDescription ? ` — "${item.customerDescription}"` : ''}
                        </div>
                        {Array.isArray(item.evidenceUrls) && item.evidenceUrls.length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-2">
                            {item.evidenceUrls.map((url, idx) => (
                              <a
                                key={idx}
                                href={url}
                                target="_blank"
                                rel="noreferrer"
                                className="rounded border px-2 py-0.5 text-xs text-blue-600 hover:underline"
                              >
                                Evidence {idx + 1}
                              </a>
                            ))}
                          </div>
                        )}
                      </div>
                      <div className="text-right">
                        <Badge s={item.status} />
                        {item.resolutionType !== 'REPLACEMENT' && (
                          <div className="mt-1 text-xs text-gray-500">
                            Refund: {money(item.approvedRefundAmount)}
                          </div>
                        )}
                      </div>
                    </div>

                    {item.resolutionType === 'REPLACEMENT' && (
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 pt-2.5">
                        {item.replacementCreated ? (
                          <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                            Replacement Order Created
                          </span>
                        ) : !['COMPLETED', 'REJECTED', 'CANCELLED'].includes(item.status) ? (
                          <>
                            <span className="text-[11px] text-gray-500">
                              If replacement stock is unavailable, convert this item to a refund.
                            </span>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => {
                                setConvertTarget(item)
                                setConvertNote('Converted to refund due to replacement stock unavailability')
                              }}
                              className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100 disabled:opacity-50"
                            >
                              Stock Unavailable → Convert to Refund
                            </button>
                          </>
                        ) : null}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {canReview && (
              <Card className="rounded-xl p-4">
                <h3 className="mb-3 text-sm font-semibold">Review Return Request</h3>
                <form onSubmit={submitReview} className="space-y-3">
                  <select value={decision} onChange={e => setDecision(e.target.value)} className={inp} disabled={busy}>
                    <option value="APPROVE">Approve</option>
                    <option value="REJECT">Reject</option>
                  </select>

                  {decision === 'APPROVE' && (
                    <div className="space-y-2">
                      {(request.items || []).map(item => {
                        const cur = approvedItems[item.id] || {}
                        return (
                          <div key={item.id} className="rounded-lg border p-3 text-sm">
                            <label className="flex items-center gap-2 font-medium">
                              <input
                                type="checkbox"
                                checked={Boolean(cur.selected)}
                                onChange={e =>
                                  setApprovedItems(p => ({
                                    ...p,
                                    [item.id]: { ...p[item.id], selected: e.target.checked },
                                  }))
                                }
                              />
                              {item.productName} (Max {item.requestedQuantity})
                            </label>
                            {cur.selected && (
                              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                                <input
                                  type="number"
                                  min={1}
                                  max={item.requestedQuantity}
                                  value={cur.approvedQuantity ?? item.requestedQuantity}
                                  onChange={e =>
                                    setApprovedItems(p => ({
                                      ...p,
                                      [item.id]: { ...p[item.id], approvedQuantity: e.target.value },
                                    }))
                                  }
                                  className={inp}
                                />
                                <select
                                  value={cur.resolutionType || 'REFUND'}
                                  onChange={e =>
                                    setApprovedItems(p => ({
                                      ...p,
                                      [item.id]: { ...p[item.id], resolutionType: e.target.value },
                                    }))
                                  }
                                  className={inp}
                                >
                                  <option value="REFUND">REFUND</option>
                                  <option value="REPLACEMENT">REPLACEMENT</option>
                                </select>
                              </div>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  )}

                  <textarea
                    rows={2}
                    value={adminNote}
                    onChange={e => setAdminNote(e.target.value)}
                    placeholder="Admin review note"
                    className={inp}
                  />
                  <button
                    type="submit"
                    disabled={busy}
                    className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
                  >
                    {busy ? 'Saving...' : 'Submit Review'}
                  </button>
                </form>
              </Card>
            )}

            {canUpdatePickup && (
              <Card className="rounded-xl p-4">
                <h3 className="mb-3 text-sm font-semibold">Update Return Pickup</h3>
                <form onSubmit={submitPickup} className="grid gap-3 sm:grid-cols-2">
                  <select value={pickupStatus} onChange={e => setPickupStatus(e.target.value)} className={inp} disabled={busy}>
                    {PICKUP_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                  <select value={providerType} onChange={e => setProviderType(e.target.value)} className={inp} disabled={busy}>
                    <option value="INTERNAL">INTERNAL</option>
                    <option value="THIRD_PARTY">THIRD_PARTY</option>
                  </select>
                  <input value={providerName} onChange={e => setProviderName(e.target.value)} placeholder="Provider / Rider Name" className={inp} />
                  <input value={trackingNumber} onChange={e => setTrackingNumber(e.target.value)} placeholder="Tracking Number" className={inp} />
                  <input value={shippingAwb} onChange={e => setShippingAwb(e.target.value)} placeholder="Shipping AWB" className={inp} />
                  {pickupStatus === 'FAILED' && (
                    <input value={failureReason} onChange={e => setFailureReason(e.target.value)} placeholder="Failure Reason" className={inp} />
                  )}
                  <div className="sm:col-span-2">
                    <button
                      type="submit"
                      disabled={busy}
                      className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
                    >
                      {busy ? 'Updating...' : 'Save Pickup Status'}
                    </button>
                  </div>
                </form>
              </Card>
            )}

            {canInspect && (
              <Card className="rounded-xl p-4">
                <h3 className="mb-3 text-sm font-semibold">Record Warehouse Inspection</h3>
                <form onSubmit={submitInspection} className="space-y-3">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <input value={warehouseLocation} onChange={e => setWarehouseLocation(e.target.value)} placeholder="Warehouse Location" className={inp} required />
                    <input value={generalNote} onChange={e => setGeneralNote(e.target.value)} placeholder="General Inspection Note" className={inp} />
                  </div>

                  {(request.items || [])
                    .filter(i => (i.approvedQuantity || 0) > 0)
                    .map(item => {
                      const cur = inspectionItems[item.id] || {}
                      return (
                        <div key={item.id} className="rounded-lg border p-3 text-sm space-y-2">
                          <div className="font-medium">
                            {item.productName} (Approved qty: {item.approvedQuantity})
                          </div>
                          <div className="grid gap-2 sm:grid-cols-4">
                            <label className="text-xs">
                              Accepted
                              <input
                                type="number"
                                min={0}
                                max={item.approvedQuantity}
                                value={cur.acceptedQuantity ?? item.approvedQuantity}
                                onChange={e => {
                                  const acc = Math.max(0, Math.min(item.approvedQuantity, Number(e.target.value || 0)))
                                  setInspectionItems(p => ({
                                    ...p,
                                    [item.id]: {
                                      ...p[item.id],
                                      inspectedQuantity: item.approvedQuantity,
                                      acceptedQuantity: acc,
                                      rejectedQuantity: item.approvedQuantity - acc,
                                    },
                                  }))
                                }}
                                className={inp}
                              />
                            </label>
                            <label className="text-xs">
                              Rejected
                              <input type="number" readOnly value={cur.rejectedQuantity ?? 0} className={`${inp} bg-gray-50`} />
                            </label>
                            <label className="text-xs">
                              Condition
                              <select
                                value={cur.conditionReceived || 'SEALED'}
                                onChange={e =>
                                  setInspectionItems(p => ({
                                    ...p,
                                    [item.id]: { ...p[item.id], conditionReceived: e.target.value },
                                  }))
                                }
                                className={inp}
                              >
                                {CONDITIONS.map(c => <option key={c} value={c}>{c}</option>)}
                              </select>
                            </label>
                            <label className="text-xs">
                              Disposition
                              <select
                                value={cur.disposition || 'RESTOCK'}
                                onChange={e =>
                                  setInspectionItems(p => ({
                                    ...p,
                                    [item.id]: { ...p[item.id], disposition: e.target.value },
                                  }))
                                }
                                className={inp}
                              >
                                {DISPOSITIONS.map(d => <option key={d} value={d}>{d}</option>)}
                              </select>
                            </label>
                          </div>
                        </div>
                      )
                    })}

                  <button
                    type="submit"
                    disabled={busy}
                    className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
                  >
                    {busy ? 'Submitting...' : 'Submit Inspection'}
                  </button>
                </form>
              </Card>
            )}

            {inspections.length > 0 && (
              <Card className="rounded-xl p-4">
                <h3 className="mb-2 text-sm font-semibold">Inspection History</h3>
                <div className="space-y-2 text-xs">
                  {inspections.map(ins => (
                    <div key={ins.id} className="rounded-lg border p-2.5">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold">Inspection #{ins.id} · {ins.warehouseLocation || '-'}</span>
                        <Badge s={ins.status} />
                      </div>
                      <div className="mt-1 text-gray-500">At {when(ins.inspectedAt)} · {ins.generalNote || 'No note'}</div>
                    </div>
                  ))}
                </div>
              </Card>
            )}
          </div>
        )}
      </aside>

      {convertTarget && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          onClick={() => !busy && setConvertTarget(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl space-y-4"
            onClick={e => e.stopPropagation()}
          >
            <div>
              <h3 className="text-base font-bold text-gray-900">Convert Replacement to Refund</h3>
              <p className="mt-1 text-xs text-gray-500">
                {convertTarget.productName || `Item #${convertTarget.id}`} will be converted to a refund via{' '}
                <span className="font-semibold text-gray-800">
                  {convertTarget.refundDestination === 'WALLET'
                    ? 'Luviab Wallet (Instant)'
                    : 'Original Payment Source'}
                </span>
                .
              </p>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-gray-700">Admin Note</label>
              <textarea
                rows={3}
                value={convertNote}
                onChange={e => setConvertNote(e.target.value)}
                placeholder="Reason for converting to refund..."
                className={inp}
              />
            </div>

            <div className="flex justify-end gap-2 border-t border-gray-100 pt-3">
              <button
                type="button"
                disabled={busy}
                onClick={() => setConvertTarget(null)}
                className="rounded-lg border border-gray-200 px-4 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={async () => {
                  try {
                    setBusy(true)
                    setErr('')
                    await convertReplacementToRefundApi(
                      request.id,
                      convertTarget.id,
                      convertNote.trim(),
                    )
                    setConvertTarget(null)
                    await reload()
                  } catch (e) {
                    setErr(e.message || 'Failed to convert replacement to refund')
                  } finally {
                    setBusy(false)
                  }
                }}
                className="rounded-lg bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-50"
              >
                {busy ? 'Converting...' : 'Confirm Convert to Refund'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

export function AdminReturns({ embedded = false }) {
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
      const data = await getAdminReturnRequestsApi()
      setList(Array.isArray(data) ? data : [])
    } catch (e) {
      setErr(e.message || 'Could not load return requests')
      setList([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const count = status => list.filter(item => item.status === status).length

  const filtered = useMemo(() => {
    return list.filter(item => {
      const statusMatch = tab === 'ALL' || item.status === tab
      const searchMatch =
        !q ||
        [item.orderNumber, item.customerNote, item.adminNote, String(item.id)]
          .filter(Boolean)
          .some(v => String(v).toLowerCase().includes(q.toLowerCase()))
      return statusMatch && searchMatch
    })
  }, [list, tab, q])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages - 1)
  const paged = filtered.slice(safePage * PAGE_SIZE, (safePage + 1) * PAGE_SIZE)

  return (
    <div>
      {!embedded && (
        <PageHead
          icon="box"
          title="Return Management"
          sub={`${list.length} return requests`}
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
          placeholder="Search order number, return ID or note..."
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
          empty={loading ? 'Loading return requests...' : 'No return requests found.'}
          head={['Request', 'Order', 'Items', 'Status', 'Requested At', 'Action']}
          rows={paged.map(item => [
            <span key={`id-${item.id}`} className="font-medium">#{item.id}</span>,
            item.orderNumber || `Order #${item.orderId}`,
            `${(item.items || []).length} item(s)`,
            <Badge key={`st-${item.id}`} s={item.status} />,
            when(item.requestedAt),
            <button
              key={`btn-${item.id}`}
              type="button"
              onClick={() => setSelectedId(item.id)}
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

      {selectedId !== null && (
        <ReturnDetail
          requestId={selectedId}
          onClose={() => setSelectedId(null)}
          onUpdated={async () => {
            await load()
            notify?.('Return request updated')
          }}
        />
      )}
    </div>
  )
}
