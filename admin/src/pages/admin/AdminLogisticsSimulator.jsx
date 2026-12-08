import { useCallback, useEffect, useMemo, useState } from 'react'
import { Badge, Card } from '../../components/ui'
import { ATable as Table, PageHead, Pagination, SearchBox } from '../../components/admin'
import { useAuth } from '../../auth'
import { getAdminOrdersPagedApi } from '../../services/orderService'
import { getAdminCancellationRequestsApi } from '../../services/cancellationService'
import { getAdminReturnRequestsApi } from '../../services/returnService'
import { getAdminReplacementsApi } from '../../services/replacementService'
import {
  logisticsCollectCodApi,
  logisticsUpdateCancellationRtoApi,
  logisticsUpdateCancellationWarehouseApi,
  logisticsUpdateForwardFulfilmentApi,
  logisticsUpdateReplacementShipmentApi,
  logisticsUpdateReturnPickupApi,
} from '../../services/logisticsService'

const WAREHOUSE_STAGES = ['NOT_STARTED', 'PACKING_STARTED', 'PACKED', 'READY_FOR_PICKUP']
const RIDER_STAGES = ['READY_FOR_PICKUP', 'PICKED_UP', 'DISPATCHED', 'IN_TRANSIT', 'OUT_FOR_DELIVERY', 'DELIVERED']

const TABS = [
  ['WAREHOUSE', 'Warehouse Operations'],
  ['RIDER', 'Rider / Courier Delivery'],
]

const money = v => `₹${Number(v || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

function Row({ k, children }) {
  return (
    <div className="flex gap-3 border-b border-gray-100 py-2 text-sm last:border-0">
      <div className="w-36 shrink-0 text-gray-500">{k}</div>
      <div className="min-w-0 flex-1 break-words font-medium">{children || '-'}</div>
    </div>
  )
}

export default function AdminLogisticsSimulator() {
  const { notify } = useAuth()
  const [tab, setTab] = useState('WAREHOUSE')
  const [subTab, setSubTab] = useState('FORWARD')
  const [providerType, setProviderType] = useState('INTERNAL')
  const [q, setQ] = useState('')
  const [busyKey, setBusyKey] = useState('')
  const [err, setErr] = useState('')

  const [orders, setOrders] = useState([])
  const [ordersPage, setOrdersPage] = useState(0)
  const [ordersTotalPages, setOrdersTotalPages] = useState(1)
  const [ordersTotalElements, setOrdersTotalElements] = useState(0)

  const [cancellations, setCancellations] = useState([])
  const [returns, setReturns] = useState([])
  const [replacements, setReplacements] = useState([])
  const [loading, setLoading] = useState(true)

  // Side panel state: { kind: 'ORDER' | 'RETURN' | 'REPLACEMENT' | 'RTO', id }
  const [selected, setSelected] = useState(null)
  const [note, setNote] = useState('')

  const loadAll = useCallback(async () => {
    setLoading(true)
    setErr('')
    try {
      const [ordRes, cancelRes, retRes, repRes] = await Promise.all([
        getAdminOrdersPagedApi({ q, page: ordersPage }),
        getAdminCancellationRequestsApi(),
        getAdminReturnRequestsApi(),
        getAdminReplacementsApi(),
      ])
      setOrders(Array.isArray(ordRes?.content) ? ordRes.content : [])
      setOrdersTotalPages(ordRes?.totalPages || 1)
      setOrdersTotalElements(ordRes?.totalElements ?? 0)
      setCancellations(Array.isArray(cancelRes) ? cancelRes : [])
      setReturns(Array.isArray(retRes) ? retRes : [])
      setReplacements(Array.isArray(repRes) ? repRes : [])
    } catch (e) {
      setErr(e.message || 'Failed to load logistics data')
    } finally {
      setLoading(false)
    }
  }, [q, ordersPage])

  useEffect(() => {
    loadAll()
  }, [loadAll])

  const runAction = async (key, fn, successMsg, closePanel = false) => {
    setBusyKey(key)
    setErr('')
    try {
      await fn()
      notify?.(successMsg)
      if (closePanel) setSelected(null)
      await loadAll()
    } catch (e) {
      setErr(e.message || 'Action failed')
    } finally {
      setBusyKey('')
    }
  }

  // Map active cancellation by orderNumber for instant row alerts
  const activeCancelByOrder = useMemo(() => {
    const map = new Map()
    for (const c of cancellations) {
      if (!['REJECTED', 'COMPLETED', 'REFUNDED', 'CANCELLED', 'FAILED'].includes(c.status)) {
        map.set(c.orderNumber, c)
      }
    }
    return map
  }, [cancellations])

  const warehouseOrders = useMemo(
    () =>
      orders.filter(o => {
        const os = String(o.orderStatus || '').toUpperCase()
        const fs = String(o.fulfilmentStatus || 'NOT_STARTED').toUpperCase()
        if (['CANCELLED', 'RETURNED', 'DELIVERED'].includes(os)) return false
        return WAREHOUSE_STAGES.includes(fs) || activeCancelByOrder.has(o.orderNumber)
      }),
    [orders, activeCancelByOrder],
  )

  const riderOrders = useMemo(
    () =>
      orders.filter(o => {
        const os = String(o.orderStatus || '').toUpperCase()
        const fs = String(o.fulfilmentStatus || 'NOT_STARTED').toUpperCase()
        if (['CANCELLED', 'RETURNED'].includes(os)) return false
        const isCodUnpaidDelivered =
          os === 'DELIVERED' &&
          String(o.paymentMethod || '').toUpperCase() === 'COD' &&
          String(o.paymentStatus || '').toUpperCase() !== 'PAID'
        return RIDER_STAGES.includes(fs) && (os !== 'DELIVERED' || isCodUnpaidDelivered)
      }),
    [orders],
  )

  const activeRtoCancellations = cancellations.filter(
    c =>
      !['PENDING', 'REJECTED', 'COMPLETED', 'REFUNDED', 'CANCELLED', 'FAILED'].includes(c.status) &&
      c.requestStage === 'RTO',
  )

  const activeReturns = returns.filter(
    r => !['REQUESTED', 'UNDER_REVIEW', 'REJECTED', 'COMPLETED', 'CANCELLED'].includes(r.status),
  )

  const activeReplacements = replacements.filter(
    r => !['DELIVERED', 'CANCELLED', 'FAILED'].includes(r.status),
  )

  const shownOrders = tab === 'WAREHOUSE' ? warehouseOrders : riderOrders

  // Resolve currently selected entity for side panel
  const selectedOrder =
    selected?.kind === 'ORDER'
      ? orders.find(o => o.orderNumber === selected.id) || null
      : null
  const selectedCancel = selectedOrder ? activeCancelByOrder.get(selectedOrder.orderNumber) : null

  const selectedReturn =
    selected?.kind === 'RETURN'
      ? activeReturns.find(r => r.id === selected.id) || null
      : null

  const selectedReplacement =
    selected?.kind === 'REPLACEMENT'
      ? activeReplacements.find(r => r.id === selected.id) || null
      : null

  const selectedRto =
    selected?.kind === 'RTO'
      ? activeRtoCancellations.find(c => c.id === selected.id) || null
      : null

  return (
    <div className="space-y-5">
      <PageHead
        icon="box"
        title="Warehouse & Rider"
        sub="Warehouse prepares & holds orders until Ready for Pickup; Rider only sees orders once Ready for Pickup."
      />

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 pb-3">
        <div className="flex flex-wrap gap-2">
          {TABS.map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => {
                setTab(key)
                setSubTab('FORWARD')
                setSelected(null)
              }}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                tab === key
                  ? 'bg-primary text-white shadow-sm'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <select
            value={providerType}
            onChange={e => setProviderType(e.target.value)}
            className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 outline-none focus:border-primary"
          >
            <option value="INTERNAL">Adapter: INTERNAL</option>
            <option value="THIRD_PARTY">Adapter: THIRD_PARTY (Fallback → Internal)</option>
          </select>
          <button
            type="button"
            onClick={loadAll}
            disabled={loading}
            className="rounded-lg border px-3.5 py-1.5 text-xs font-semibold hover:bg-gray-50 disabled:opacity-50"
          >
            {loading ? 'Refreshing...' : 'Refresh'}
          </button>
        </div>
      </div>

      {err && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {err}
        </div>
      )}

      {/* Sub-tabs: Forward Orders vs Reverse & Replacements */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl bg-gray-100 p-1">
          <button
            type="button"
            onClick={() => setSubTab('FORWARD')}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
              subTab === 'FORWARD'
                ? 'bg-white text-gray-900 shadow-xs'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            {tab === 'WAREHOUSE' ? 'Order Queue' : 'Delivery Queue'} ({shownOrders.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('REVERSE')}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
              subTab === 'REVERSE'
                ? 'bg-white text-gray-900 shadow-xs'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            {tab === 'WAREHOUSE' ? 'Reverse & Replacement Prep' : 'Reverse Pickups & Replacements'} (
            {activeRtoCancellations.length + activeReturns.length + activeReplacements.length})
          </button>
        </div>

        {subTab === 'FORWARD' && (
          <SearchBox
            className="w-full max-w-xs"
            value={q}
            onChange={val => {
              setQ(val)
              setOrdersPage(0)
            }}
            placeholder="Search order number, customer..."
          />
        )}
      </div>

      {/* Orders Table */}
      {subTab === 'FORWARD' && (
        <Card className="rounded-2xl p-4 shadow-sm">
          <Table
            empty={
              loading
                ? 'Loading orders...'
                : tab === 'WAREHOUSE'
                  ? 'No orders awaiting warehouse packing.'
                  : 'No orders ready for rider pickup yet.'
            }
            head={['Order #', 'Customer', 'Total / Payment', 'Order Status', 'Fulfilment', 'Alert', 'Action']}
            rows={shownOrders.map(order => {
              const cancelReq = activeCancelByOrder.get(order.orderNumber)
              const fulfilment = String(order.fulfilmentStatus || 'NOT_STARTED').toUpperCase()
              const isCodDue =
                String(order.orderStatus || '').toUpperCase() === 'DELIVERED' &&
                String(order.paymentMethod || '').toUpperCase() === 'COD' &&
                String(order.paymentStatus || '').toUpperCase() !== 'PAID'

              return [
                <span key={`num-${order.orderNumber}`} className="font-mono font-semibold text-gray-900">
                  #{order.orderNumber}
                </span>,
                order.shippingName || 'Customer',
                <div key={`pay-${order.orderNumber}`} className="text-xs">
                  <div className="font-semibold text-gray-900">{money(order.totalAmount)}</div>
                  <div className="text-gray-500">{order.paymentMethod} · {order.paymentStatus}</div>
                </div>,
                <Badge key={`os-${order.orderNumber}`} s={order.orderStatus} />,
                <span key={`fs-${order.orderNumber}`} className="rounded-full bg-purple-50 px-2.5 py-0.5 text-[11px] font-semibold text-purple-800">
                  {fulfilment}
                </span>,
                cancelReq ? (
                  <span key={`al-${order.orderNumber}`} className="inline-flex items-center rounded-full bg-rose-100 px-2.5 py-0.5 text-[11px] font-bold text-rose-800">
                    CANCELLATION HOLD ({cancelReq.status})
                  </span>
                ) : isCodDue ? (
                  <span key={`al-${order.orderNumber}`} className="inline-flex items-center rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
                    COD DUE
                  </span>
                ) : (
                  <span key={`al-${order.orderNumber}`} className="text-xs text-gray-400">—</span>
                ),
                <button
                  key={`act-${order.orderNumber}`}
                  type="button"
                  onClick={() => {
                    setNote('')
                    setSelected({ kind: 'ORDER', id: order.orderNumber })
                  }}
                  className="font-semibold text-primary hover:underline"
                >
                  Manage
                </button>,
              ]
            })}
          />
          <Pagination
            page={ordersPage}
            totalPages={ordersTotalPages}
            totalElements={ordersTotalElements}
            onPageChange={setOrdersPage}
            disabled={loading}
          />
        </Card>
      )}

      {/* Secondary Queue: Returns / Replacements / RTO */}
      {subTab === 'REVERSE' && (
        <Card className="rounded-2xl p-4 shadow-sm">
          <Table
            empty="No reverse or replacement tasks."
            head={['Type', 'Reference', 'Order', 'Status', 'Action']}
            rows={[
              ...activeRtoCancellations.map(c => [
                'RTO Cancellation',
                `#${c.id}`,
                `#${c.orderNumber}`,
                <Badge key={`rto-b-${c.id}`} s={c.status} />,
                <button
                  key={`rto-m-${c.id}`}
                  type="button"
                  onClick={() => {
                    setNote('')
                    setSelected({ kind: 'RTO', id: c.id })
                  }}
                  className="font-semibold text-primary hover:underline"
                >
                  Manage
                </button>,
              ]),
              ...activeReturns.map(r => [
                'Return Pickup',
                `#${r.id}`,
                `#${r.orderNumber}`,
                <Badge key={`ret-b-${r.id}`} s={r.status} />,
                <button
                  key={`ret-m-${r.id}`}
                  type="button"
                  onClick={() => {
                    setNote('')
                    setSelected({ kind: 'RETURN', id: r.id })
                  }}
                  className="font-semibold text-primary hover:underline"
                >
                  Manage
                </button>,
              ]),
              ...activeReplacements.map(rep => [
                'Replacement',
                `#${rep.id}`,
                rep.replacementOrderNumber ? `#${rep.replacementOrderNumber}` : '-',
                <Badge key={`rep-b-${rep.id}`} s={rep.status} />,
                <button
                  key={`rep-m-${rep.id}`}
                  type="button"
                  onClick={() => {
                    setNote('')
                    setSelected({ kind: 'REPLACEMENT', id: rep.id })
                  }}
                  className="font-semibold text-primary hover:underline"
                >
                  Manage
                </button>,
              ]),
            ]}
          />
        </Card>
      )}

      {/* Side Panel */}
      {selected && (selectedOrder || selectedReturn || selectedReplacement || selectedRto) && (
        <>
          <button
            type="button"
            aria-label="Close panel"
            className="fixed inset-0 z-40 bg-black/30"
            onClick={() => !busyKey && setSelected(null)}
          />
          <aside className="fixed inset-y-0 right-0 z-50 w-full max-w-xl overflow-y-auto bg-white p-6 shadow-2xl space-y-5">
            {selectedOrder && (
              <>
                <div className="flex items-center justify-between border-b pb-3">
                  <h2 className="text-lg font-bold text-gray-900">
                    {tab === 'WAREHOUSE' ? 'Warehouse' : 'Rider'} · Order #{selectedOrder.orderNumber}
                  </h2>
                  <button type="button" onClick={() => setSelected(null)} className="text-2xl leading-none text-gray-400 hover:text-gray-700">
                    &times;
                  </button>
                </div>

                <Card className="rounded-xl p-4">
                  <Row k="Customer">{selectedOrder.shippingName}</Row>
                  <Row k="Mobile">{selectedOrder.shippingPhone}</Row>
                  <Row k="Address">
                    {[selectedOrder.shippingAddressLine1, selectedOrder.shippingCity, selectedOrder.shippingPostalCode].filter(Boolean).join(', ')}
                  </Row>
                  <Row k="Order Status"><Badge s={selectedOrder.orderStatus} /></Row>
                  <Row k="Fulfilment">{selectedOrder.fulfilmentStatus || 'NOT_STARTED'}</Row>
                  <Row k="Payment">{selectedOrder.paymentMethod} · {selectedOrder.paymentStatus} ({money(selectedOrder.totalAmount)})</Row>
                </Card>

                {selectedCancel && (
                  <Card className="rounded-xl border-rose-300 bg-rose-50/70 p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-bold text-rose-900">
                        CANCELLATION HOLD (#{selectedCancel.id})
                      </h3>
                      <Badge s={selectedCancel.status} />
                    </div>
                    <p className="text-xs text-rose-800">
                      Customer requested cancellation ({selectedCancel.customerReason || selectedCancel.reasonCode}).
                      Stop packing immediately if still in warehouse, or mark handed to rider to trigger RTO.
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {selectedCancel.requestStage !== 'RTO' && (
                        <>
                          <button
                            type="button"
                            disabled={Boolean(busyKey)}
                            onClick={() =>
                              runAction(
                                `stop-${selectedCancel.id}`,
                                () =>
                                  logisticsUpdateCancellationWarehouseApi(
                                    selectedCancel.id,
                                    { warehouseAction: 'STOPPED_SUCCESSFULLY', warehouseNote: note.trim() || 'Stopped in warehouse' },
                                    providerType,
                                  ),
                                `Order #${selectedOrder.orderNumber} stopped & cancelled`,
                                true,
                              )
                            }
                            className="rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                          >
                            Stop Parcel in Warehouse
                          </button>
                          <button
                            type="button"
                            disabled={Boolean(busyKey)}
                            onClick={() =>
                              runAction(
                                `handed-${selectedCancel.id}`,
                                () =>
                                  logisticsUpdateCancellationWarehouseApi(
                                    selectedCancel.id,
                                    { warehouseAction: 'PARCEL_HANDED_TO_RIDER', warehouseNote: note.trim() || 'Handed to rider' },
                                    providerType,
                                  ),
                                `Cancellation #${selectedCancel.id} moved to RTO`,
                                true,
                              )
                            }
                            className="rounded-lg border border-amber-400 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-50"
                          >
                            Already Handed to Rider (Trigger RTO)
                          </button>
                        </>
                      )}
                    </div>
                  </Card>
                )}

                {!selectedCancel && (
                  <Card className="rounded-xl p-4 space-y-3">
                    <h3 className="text-sm font-bold text-gray-900">
                      {tab === 'WAREHOUSE' ? 'Update Warehouse Stage' : 'Update Rider Delivery Stage'}
                    </h3>
                    <input
                      value={note}
                      onChange={e => setNote(e.target.value)}
                      placeholder="Optional note / tracking info"
                      className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-primary"
                    />
                    <div className="flex flex-wrap gap-2">
                      {(tab === 'WAREHOUSE'
                        ? WAREHOUSE_STAGES.filter(s => s !== 'NOT_STARTED')
                        : RIDER_STAGES.filter(s => s !== 'READY_FOR_PICKUP')
                      ).map(stage => {
                        const isCurrent = String(selectedOrder.fulfilmentStatus || 'NOT_STARTED').toUpperCase() === stage
                        return (
                          <button
                            key={stage}
                            type="button"
                            disabled={Boolean(busyKey) || isCurrent}
                            onClick={() =>
                              runAction(
                                `st-${stage}`,
                                () =>
                                  logisticsUpdateForwardFulfilmentApi(
                                    selectedOrder.orderNumber,
                                    stage,
                                    note.trim() || `${tab}: ${stage}`,
                                    providerType,
                                  ),
                                `Order #${selectedOrder.orderNumber} updated to ${stage}`,
                                stage === 'READY_FOR_PICKUP' || stage === 'DELIVERED',
                              )
                            }
                            className={`rounded-lg border px-3 py-2 text-xs font-semibold transition ${
                              isCurrent
                                ? 'border-primary bg-primary text-white'
                                : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50 disabled:opacity-50'
                            }`}
                          >
                            {stage.replaceAll('_', ' ')}
                          </button>
                        )
                      })}
                    </div>
                  </Card>
                )}

                {tab === 'RIDER' &&
                  String(selectedOrder.orderStatus || '').toUpperCase() === 'DELIVERED' &&
                  String(selectedOrder.paymentMethod || '').toUpperCase() === 'COD' &&
                  String(selectedOrder.paymentStatus || '').toUpperCase() !== 'PAID' && (
                    <Card className="rounded-xl border-emerald-200 bg-emerald-50/50 p-4 space-y-3">
                      <h3 className="text-sm font-bold text-emerald-900">Collect COD Payment</h3>
                      <input
                        value={note}
                        onChange={e => setNote(e.target.value)}
                        placeholder="Optional UTR / receipt note"
                        className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-primary"
                      />
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={Boolean(busyKey)}
                          onClick={() =>
                            runAction(
                              'cod-cash',
                              () => logisticsCollectCodApi(selectedOrder.orderNumber, 'CASH', note.trim() || 'Cash collected by rider', providerType),
                              `Cash collected for #${selectedOrder.orderNumber}`,
                              true,
                            )
                          }
                          className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                        >
                          Cash Received
                        </button>
                        <button
                          type="button"
                          disabled={Boolean(busyKey)}
                          onClick={() =>
                            runAction(
                              'cod-upi',
                              () => logisticsCollectCodApi(selectedOrder.orderNumber, 'UPI_ON_DELIVERY', note.trim() || 'UPI on delivery', providerType),
                              `UPI collected for #${selectedOrder.orderNumber}`,
                              true,
                            )
                          }
                          className="rounded-lg border border-emerald-600 bg-white px-4 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 disabled:opacity-50"
                        >
                          UPI on Delivery
                        </button>
                      </div>
                    </Card>
                  )}
              </>
            )}

            {selectedRto && (
              <>
                <div className="flex items-center justify-between border-b pb-3">
                  <h2 className="text-lg font-bold text-gray-900">RTO Cancellation #{selectedRto.id}</h2>
                  <button type="button" onClick={() => setSelected(null)} className="text-2xl leading-none text-gray-400 hover:text-gray-700">&times;</button>
                </div>
                <Card className="rounded-xl p-4 space-y-3">
                  <Row k="Order">#{selectedRto.orderNumber}</Row>
                  <Row k="Status"><Badge s={selectedRto.status} /></Row>
                  <div className="flex flex-wrap gap-2 pt-2">
                    {(tab === 'RIDER' ? ['RTO_IN_TRANSIT'] : ['RTO_RECEIVED', 'QC_PASSED', 'QC_FAILED']).map(rto => (
                      <button
                        key={rto}
                        type="button"
                        disabled={Boolean(busyKey)}
                        onClick={() =>
                          runAction(
                            `rto-${rto}`,
                            () => logisticsUpdateCancellationRtoApi(selectedRto.id, { rtoStatus: rto, adminNote: note.trim() || rto }, providerType),
                            `Cancellation #${selectedRto.id} updated to ${rto}`,
                            true,
                          )
                        }
                        className="rounded-lg border border-gray-200 bg-white px-3.5 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                      >
                        {rto.replaceAll('_', ' ')}
                      </button>
                    ))}
                  </div>
                </Card>
              </>
            )}

            {selectedReturn && (
              <>
                <div className="flex items-center justify-between border-b pb-3">
                  <h2 className="text-lg font-bold text-gray-900">Return #{selectedReturn.id}</h2>
                  <button type="button" onClick={() => setSelected(null)} className="text-2xl leading-none text-gray-400 hover:text-gray-700">&times;</button>
                </div>
                <Card className="rounded-xl p-4 space-y-3">
                  <Row k="Order">#{selectedReturn.orderNumber}</Row>
                  <Row k="Status"><Badge s={selectedReturn.status} /></Row>
                  <div className="flex flex-wrap gap-2 pt-2">
                    {(tab === 'RIDER' ? ['PICKED_UP'] : ['RECEIVED']).map(ps => (
                      <button
                        key={ps}
                        type="button"
                        disabled={Boolean(busyKey)}
                        onClick={() =>
                          runAction(
                            `ret-${ps}`,
                            () => logisticsUpdateReturnPickupApi(selectedReturn.id, { pickupStatus: ps }, providerType),
                            `Return #${selectedReturn.id} marked ${ps}`,
                            true,
                          )
                        }
                        className="rounded-lg border border-gray-200 bg-white px-3.5 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                      >
                        Mark {ps.replaceAll('_', ' ')}
                      </button>
                    ))}
                  </div>
                </Card>
              </>
            )}

            {selectedReplacement && (
              <>
                <div className="flex items-center justify-between border-b pb-3">
                  <h2 className="text-lg font-bold text-gray-900">Replacement #{selectedReplacement.id}</h2>
                  <button type="button" onClick={() => setSelected(null)} className="text-2xl leading-none text-gray-400 hover:text-gray-700">&times;</button>
                </div>
                <Card className="rounded-xl p-4 space-y-3">
                  <Row k="Child Order">#{selectedReplacement.replacementOrderNumber || '-'}</Row>
                  <Row k="Product">{selectedReplacement.replacementProductName}</Row>
                  <Row k="Status"><Badge s={selectedReplacement.status} /></Row>
                  <div className="flex flex-wrap gap-2 pt-2">
                    {(tab === 'WAREHOUSE'
                      ? ['READY_FOR_PICKUP']
                      : ['PICKED_UP', 'IN_TRANSIT', 'OUT_FOR_DELIVERY', 'DELIVERED']
                    ).map(st => (
                      <button
                        key={st}
                        type="button"
                        disabled={Boolean(busyKey)}
                        onClick={() =>
                          runAction(
                            `rep-${st}`,
                            () => logisticsUpdateReplacementShipmentApi(selectedReplacement.id, { shipmentStatus: st }, providerType),
                            `Replacement #${selectedReplacement.id} updated to ${st}`,
                            st === 'READY_FOR_PICKUP' || st === 'DELIVERED',
                          )
                        }
                        className="rounded-lg border border-gray-200 bg-white px-3.5 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                      >
                        {st === 'DELIVERED'
                          ? 'Replacement Handed Over & Old Item Collected (Delivered)'
                          : st.replaceAll('_', ' ')}
                      </button>
                    ))}
                  </div>
                </Card>
              </>
            )}
          </aside>
        </>
      )}
    </div>
  )
}
