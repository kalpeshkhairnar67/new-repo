
import { api } from '../../../frontend/src/api'

const base = '/api/admin/business-applications'

export const getBusinessApplicationsApi = (status = 'ALL') => {
  const query = status === 'ALL'
    ? ''
    : status === 'PENDING'
      ? '?status=PENDING'
    : `?status=${encodeURIComponent(status)}`
  return api(`${base}${query}`, { method: 'GET' })
}

export const getBusinessApplicationApi = id =>
  api(`${base}/${id}`, { method: 'GET' })

export const approveBusinessApplicationApi = id =>
  api(`${base}/${id}/approve`, { method: 'POST' })

export const rejectBusinessApplicationApi = (id, reason) =>
  api(`${base}/${id}/reject`, {
    method: 'POST',
    body: { reason },
  })
