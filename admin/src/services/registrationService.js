import {api} from '../api'

// Real competition registrations saved in the database (they include the paid ones).
export const getAdminRegistrationsApi = () => api('/api/admin/competitions/registrations')

export const updateAdminRegistrationStatusApi = (id, status) =>
  api(`/api/admin/competitions/registrations/${id}/status`, {method: 'PATCH', body: {status}})

// Backend statuses are PENDING / CONFIRMED / CANCELLED. The panel shows Pending / Confirmed / Rejected.
const UI = {PENDING: 'Pending', CONFIRMED: 'Confirmed', CANCELLED: 'Rejected'}
const API = {Pending: 'PENDING', Confirmed: 'CONFIRMED', Approved: 'CONFIRMED', Rejected: 'CANCELLED'}
export const toUiStatus = s => UI[s] || 'Pending'
export const toApiStatus = s => API[s] || 'PENDING'