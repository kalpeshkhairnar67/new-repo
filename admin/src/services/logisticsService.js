import { api } from '../api'

const BASE = '/api/admin/logistics'

export const logisticsUpdateForwardFulfilmentApi = (
  orderNumber,
  fulfilmentStatus,
  note = '',
  providerType = 'INTERNAL',
) =>
  api(`${BASE}/orders/${encodeURIComponent(orderNumber)}/fulfilment`, {
    method: 'PATCH',
    body: { fulfilmentStatus, note, providerType },
  })

export const logisticsCollectCodApi = (
  orderNumber,
  collectionMode = 'CASH',
  referenceNote = '',
  providerType = 'INTERNAL',
) =>
  api(`${BASE}/orders/${encodeURIComponent(orderNumber)}/cod-collected`, {
    method: 'PATCH',
    body: { collectionMode, referenceNote, providerType },
  })

export const logisticsUpdateCancellationWarehouseApi = (
  requestId,
  payload,
  providerType = 'INTERNAL',
) =>
  api(`${BASE}/cancellations/${requestId}/warehouse?providerType=${encodeURIComponent(providerType)}`, {
    method: 'PATCH',
    body: payload,
  })

export const logisticsUpdateCancellationRtoApi = (
  requestId,
  payload,
  providerType = 'INTERNAL',
) =>
  api(`${BASE}/cancellations/${requestId}/rto?providerType=${encodeURIComponent(providerType)}`, {
    method: 'POST',
    body: payload,
  })

export const logisticsUpdateReturnPickupApi = (
  requestId,
  payload,
  providerType = 'INTERNAL',
) =>
  api(`${BASE}/returns/${requestId}/pickup`, {
    method: 'PATCH',
    body: { ...payload, providerType },
  })

export const logisticsUpdateReplacementShipmentApi = (
  replacementItemId,
  payload,
  providerType = 'INTERNAL',
) =>
  api(`${BASE}/replacements/${replacementItemId}/shipment`, {
    method: 'PATCH',
    body: { ...payload, providerType },
  })
