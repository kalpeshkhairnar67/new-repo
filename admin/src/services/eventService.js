import {api, apiForm} from '../api'

export const getAdminEventsApi = () =>
  api('/api/admin/events')

export const getAdminEventsPagedApi = ({ type = 'EVENT', status, q, page = 0, size } = {}) => {
  const params = new URLSearchParams()
  if (status && status !== 'All') params.set('status', status)
  if (q && q.trim()) params.set('q', q.trim())
  params.set('page', page)
  if (size != null) params.set('size', size)
  const endpoint = String(type).toUpperCase() === 'AWARENESS' ? '/api/admin/awareness/paged' : '/api/admin/events/paged'
  return api(`${endpoint}?${params.toString()}`)
}

export const getEventByIdApi = id =>
  api(`/api/admin/events/${id}`)

export const createEventApi = payload =>
  api('/api/admin/events', {
    method: 'POST',
    body: payload,
  })

export const updateEventApi = (id, payload) =>
  api(`/api/admin/events/${id}`, {
    method: 'PUT',
    body: payload,
  })

export const deleteEventApi = id =>
  api(`/api/admin/events/${id}`, {
    method: 'DELETE',
  })

export const uploadEventImageApi = file => {
  const formData = new FormData()
  formData.append('file', file)

  return apiForm('/api/admin/events/images', formData)
}

export const uploadEventDocumentApi = file => {
  const formData = new FormData()
  formData.append('file', file)

  return apiForm('/api/admin/events/documents', formData)
}
