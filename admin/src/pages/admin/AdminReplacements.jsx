import { Badge, Card } from '../../components/ui'
import { PageHead, Pagination, ATable as Table, Tabs, SearchBox } from '../../components/admin'
import { useAuth } from '../../auth'
import {
  getAdminReplacementsApi,
  createReplacementApi,
  cancelReplacementApi,
  updateReplacementShipmentApi,
} from '../../services/replacementService'

import { useCallback, useEffect, useMemo, useState } from 'react'

const when = value =>
  value ? new Date(value).toLocaleString('en-IN') : '-'

const inp =
  'w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-primary'

const STATUS_TABS = [
  ['ALL', 'All'],
  ['ORDER_CREATED', 'Order created'],
  ['DISPATCHED', 'Dispatched'],
  ['DELIVERED', 'Delivered'],
  ['FAILED', 'Failed'],
  ['CANCELLED', 'Cancelled'],
]

const SHIPMENT_STATUSES = [
  'CREATED',
  'READY_FOR_PICKUP',
  'PICKED_UP',
  'IN_TRANSIT',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'FAILED',
  'RTO_REQUESTED',
  'RTO_RECEIVED',
]

function Row({ k, children }) {
  return (
    <div className="flex gap-3 border-b border-gray-100 py-2 text-sm last:border-0">
      <div className="w-36 shrink-0 text-gray-500">{k}</div>
      <div className="min-w-0 flex-1 break-words font-medium">{children || '-'}</div>
    </div>
  )
}

function CreateReplacementModal({ onClose, onCreated }) {
  const [form, setForm] = useState({
    returnRequestItemId: '',
    replacementProductId: '',
    replacementVariantId: '',
    replacementQuantity: 1,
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
      await createReplacementApi({
        returnRequestItemId: Number(form.returnRequestItemId),
        replacementProductId: Number(form.replacementProductId),
        replacementVariantId: form.replacementVariantId ? Number(form.replacementVariantId) : null,
        replacementQuantity: Number(form.replacementQuantity),
        adminNote: form.adminNote || null,
      })
      await onCreated()
      onClose()
    } catch (e) {
      setErr(e.message || 'Could not create replacement')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl" onClick={e => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Create Replacement Order</h2>
          <button type="button" onClick={onClose} className="text-2xl text-gray-400 hover:text-gray-700">&times;</button>
        </div>
        {err && <p className="mb-3 rounded-lg bg-red-50 p-3 text-sm text-red-600">{err}</p>}
        <form onSubmit={submit} className="space-y-3">
          <label className="block text-sm">
            <span className="mb-1 block font-medium">Return Request Item ID *</span>
            <input type="number" required value={form.returnRequestItemId} onChange={e => set('returnRequestItemId', e.target.value)} className={inp} />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block font-medium">Replacement Product ID *</span>
            <input type="number" required value={form.replacementProductId} onChange={e => set('replacementProductId', e.target.value)} className={inp} />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block font-medium">Replacement Variant ID (optional)</span>
            <input type="number" value={form.replacementVariantId} onChange={e => set('replacementVariantId', e.target.value)} className={inp} />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block font-medium">Quantity *</span>
            <input type="number" min={1} required value={form.replacementQuantity} onChange={e => set('replacementQuantity', e.target.value)} className={inp} />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block font-medium">Admin Note</span>
            <input value={form.adminNote} onChange={e => set('adminNote', e.target.value)} className={inp} />
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="rounded-lg border px-4 py-2 text-sm">Cancel</button>
            <button type="submit" disabled={busy} className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50">
              {busy ? 'Creating...' : 'Create Replacement'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

function ReplacementDetail({ item, onClose, onUpdated }) {
  const [shipmentStatus, setShipmentStatus] = useState('PICKED_UP')
  const [providerType, setProviderType] = useState('INTERNAL')
  const [providerName, setProviderName] = useState('')
  const [trackingNumber, setTrackingNumber] = useState('')
  const [shippingAwb, setShippingAwb] = useState('')
  const [failureReason, setFailureReason] = useState('')
  const [cancelReason, setCancelReason] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  const updateShipment = async e => {
    e.preventDefault()
    setBusy(true)
    setErr('')
    try {
      await updateReplacementShipmentApi(item.id, {
        shipmentStatus,
        providerType,
        providerName: providerName || null,
        trackingNumber: trackingNumber || null,
        shippingAwb: shippingAwb || null,
        failureReason: failureReason || null,
      })
      await onUpdated()
      onClose()
    } catch (e) {
      setErr(e.message || 'Shipment update failed')
    } finally {
      setBusy(false)
    }
  }

  const cancel = async () => {
    if (!window.confirm(`Cancel replacement #${item.id}?`)) return
    setBusy(true)
    setErr('')
    try {
      await cancelReplacementApi(item.id, cancelReason)
      await onUpdated()
      onClose()
    } catch (e) {
      setErr(e.message || 'Cancellation failed')
    } finally {
      setBusy(false)
    }
  }

  const canCancel = !['DISPATCHED', 'DELIVERED', 'CANCELLED'].includes(item.status)
  const canUpdateShipment = item.status !== 'CANCELLED'

  return (
    <>
      <div className="fixed inset-0 z-40 bg-black/40" onClick={onClose} aria-hidden="true" />
      <aside className="fixed inset-y-0 right-0 z-50 w-full max-w-xl overflow-y-auto bg-white p-6 shadow-2xl">
        <div className="mb-4 flex items-center justify-between border-b pb-3">
          <div>
            <h2 className="text-lg font-semibold">Replacement #{item.id}</h2>
            <p className="text-xs text-gray-500">
              Child Order {item.replacementOrderNumber || '-'} · Created {when(item.createdAt)}
            </p>
          </div>
          <button type="button" onClick={onClose} className="text-2xl text-gray-400 hover:text-gray-700">&times;</button>
        </div>

        {err && <p className="mb-3 rounded-lg bg-red-50 p-3 text-sm text-red-600">{err}</p>}

        <div className="space-y-4">
          <Card className="rounded-xl p-4">
            <Row k="Status"><Badge s={item.status} /></Row>
            <Row k="Original Order ID">#{item.originalOrderId}</Row>
            <Row k="Return Item ID">#{item.returnRequestItemId}</Row>
            <Row k="Replacement Order">{item.replacementOrderNumber}</Row>
            <Row k="Product">
              {item.replacementProductName}
              {item.replacementVariantName ? ` (${item.replacementVariantName})` : ''}
            </Row>
            <Row k="Quantity">{item.replacementQuantity}</Row>
            <Row k="Admin Note">{item.adminNote}</Row>
          </Card>

          {canCancel && (
            <Card className="rounded-xl p-4">
              <h3 className="mb-2 text-sm font-semibold">Cancel Replacement</h3>
              <input
                value={cancelReason}
                onChange={e => setCancelReason(e.target.value)}
                placeholder="Reason for cancellation"
                className={`${inp} mb-3`}
              />
              <button
                type="button"
                disabled={busy}
                onClick={cancel}
                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
              >
                {busy ? 'Cancelling...' : 'Cancel Replacement'}
              </button>
            </Card>
          )}
        </div>
      </aside>
    </>
  )
}

export function AdminReplacements({ embedded = false }) {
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
      const data = await getAdminReplacementsApi()
      setList(Array.isArray(data) ? data : [])
    } catch (e) {
      setErr(e.message || 'Could not load replacements')
      setList([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const count = status => list.filter(i => i.status === status).length

  const filtered = useMemo(() => {
    return list.filter(item => {
      const statusMatch = tab === 'ALL' || item.status === tab
      const searchMatch =
        !q ||
        [
          String(item.id),
          item.replacementOrderNumber,
          item.replacementProductName,
          String(item.originalOrderId),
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
          icon="box"
          title="Replacement Management"
          sub={`${list.length} replacement orders`}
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
          placeholder="Search replacement ID, child order number or product..."
        />
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:opacity-90"
        >
          + Create Replacement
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
          empty={loading ? 'Loading replacements...' : 'No replacements found.'}
          head={['ID', 'Child Order', 'Original Order', 'Product', 'Qty', 'Status', 'Created', 'Action']}
          rows={paged.map(item => [
            <span key={`id-${item.id}`} className="font-medium">#{item.id}</span>,
            item.replacementOrderNumber || '-',
            `#${item.originalOrderId}`,
            <span key={`p-${item.id}`}>
              {item.replacementProductName}
              {item.replacementVariantName ? ` (${item.replacementVariantName})` : ''}
            </span>,
            item.replacementQuantity,
            <Badge key={`st-${item.id}`} s={item.status} />,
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
        <CreateReplacementModal
          onClose={() => setCreateOpen(false)}
          onCreated={async () => {
            await load()
            notify?.('Replacement order created')
          }}
        />
      )}

      {selected && (
        <ReplacementDetail
          item={selected}
          onClose={() => setSelected(null)}
          onUpdated={async () => {
            await load()
            notify?.('Replacement updated')
          }}
        />
      )}
    </div>
  )
}
