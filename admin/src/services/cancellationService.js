
import { api } from '../api'

const BASE = '/api/admin/cancellation-requests'

// Get all cancellation requests.
// Optional filters: status, stage, orderNumber.
export const getAdminCancellationRequestsApi = ({
  status,
  stage,
  orderNumber,
} = {}) => {
  const params = new URLSearchParams()

  if (status) params.set('status', status)
  if (stage) params.set('stage', stage)
  if (orderNumber) params.set('orderNumber', orderNumber)

  const query = params.toString()

  return api(`${BASE}${query ? `?${query}` : ''}`)
}

// Get one cancellation request.
export const getAdminCancellationRequestApi = requestId =>
  api(`${BASE}/${requestId}`)

// Approve or reject a cancellation request.
//
// APPROVE:
// {
//   decision: 'APPROVE',
//   adminNote: 'Approved',
//   approvedItems: [
//     { orderItemId: 10, approvedQuantity: 2 }
//   ]
// }
//
// REJECT:
// {
//   decision: 'REJECT',
//   adminNote: 'Reason for rejection'
// }
export const reviewCancellationRequestApi = (requestId, payload) =>
  api(`${BASE}/${requestId}/review`, {
    method: 'PATCH',
    body: payload,
  })

// Record warehouse confirmation.
export const updateCancellationWarehouseStatusApi = (
  requestId,
  payload
) =>
  api(`${BASE}/${requestId}/warehouse-status`, {
    method: 'PATCH',
    body: payload,
  })

// Record return-to-origin progress.
export const updateCancellationRtoStatusApi = (
  requestId,
  payload
) =>
  api(`${BASE}/${requestId}/rto-status`, {
    method: 'PATCH',
    body: payload,
  })
