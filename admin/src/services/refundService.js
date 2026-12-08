import { api } from '../api'

const BASE = '/api/admin/refunds'

export const getAdminRefundsApi = ({ status, orderNumber } = {}) => {
  const params = new URLSearchParams()

  if (status) params.set('status', status)
  if (orderNumber) params.set('orderNumber', orderNumber)

  const query = params.toString()
  return api(`${BASE}${query ? `?${query}` : ''}`)
}

export const getAdminRefundApi = refundAllocationId =>
  api(`${BASE}/${refundAllocationId}`)

export const createRefundAllocationApi = payload =>
  api(BASE, {
    method: 'POST',
    body: payload,
  })

export const retryRefundAllocationApi = refundAllocationId =>
  api(`${BASE}/${refundAllocationId}/retry`, {
    method: 'POST',
  })

export const completeManualPayoutApi = (refundAllocationId, note = '') => {
  const params = new URLSearchParams()
  if (note && note.trim()) params.set('note', note.trim())
  const query = params.toString()
  return api(`${BASE}/${refundAllocationId}/manual-complete${query ? `?${query}` : ''}`, {
    method: 'POST',
  })
}
