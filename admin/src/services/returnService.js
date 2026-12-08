import { api } from '../api'

const BASE = '/api/admin/return-requests'

export const getAdminReturnRequestsApi = ({
  status,
  resolutionType,
  orderNumber,
} = {}) => {
  const params = new URLSearchParams()

  if (status) params.set('status', status)
  if (resolutionType) params.set('resolutionType', resolutionType)
  if (orderNumber) params.set('orderNumber', orderNumber)

  const query = params.toString()
  return api(`${BASE}${query ? `?${query}` : ''}`)
}

export const getAdminReturnRequestApi = requestId =>
  api(`${BASE}/${requestId}`)

export const reviewReturnRequestApi = (requestId, payload) =>
  api(`${BASE}/${requestId}/review`, {
    method: 'PATCH',
    body: payload,
  })

export const updateReturnPickupApi = (requestId, payload) =>
  api(`${BASE}/${requestId}/pickup`, {
    method: 'PATCH',
    body: payload,
  })

export const recordReturnInspectionApi = (requestId, payload) =>
  api(`${BASE}/${requestId}/inspections`, {
    method: 'POST',
    body: payload,
  })

export const getReturnInspectionHistoryApi = requestId =>
  api(`${BASE}/${requestId}/inspections`)

export const convertReplacementToRefundApi = (requestId, itemId, note = '') =>
  api(`${BASE}/${requestId}/items/${itemId}/convert-to-refund`, {
    method: 'POST',
    body: note ? { note } : {},
  })
