import { api } from '../api'

const BASE = '/api/admin/replacements'

export const getAdminReplacementsApi = ({ status, orderNumber } = {}) => {
  const params = new URLSearchParams()

  if (status) params.set('status', status)
  if (orderNumber) params.set('orderNumber', orderNumber)

  const query = params.toString()
  return api(`${BASE}${query ? `?${query}` : ''}`)
}

export const getAdminReplacementApi = replacementItemId =>
  api(`${BASE}/${replacementItemId}`)

export const createReplacementApi = payload =>
  api(BASE, {
    method: 'POST',
    body: payload,
  })

export const cancelReplacementApi = (replacementItemId, reason = '') => {
  const params = new URLSearchParams()
  if (reason && reason.trim()) params.set('reason', reason.trim())
  const query = params.toString()
  return api(`${BASE}/${replacementItemId}/cancel${query ? `?${query}` : ''}`, {
    method: 'PATCH',
  })
}

export const updateReplacementShipmentApi = (replacementItemId, payload) =>
  api(`${BASE}/${replacementItemId}/shipment`, {
    method: 'PATCH',
    body: payload,
  })
