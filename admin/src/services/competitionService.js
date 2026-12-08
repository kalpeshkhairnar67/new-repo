import {api, apiForm} from '../api'

export const uploadCompetitionImageApi = file => {
  const form = new FormData()
  form.append('file', file)
  return apiForm('/api/admin/competitions/images', form)
}

export const getCompetitionsApi = status =>
  api('/api/competitions' + (status ? `?status=${encodeURIComponent(status)}` : ''))

export const getCompetitionByIdApi = id =>
  api(`/api/competitions/${id}`)

export const getAdminCompetitionsApi = () =>
  api('/api/admin/competitions')

export const getAdminCompetitionsPagedApi = ({status, q, page = 0, size} = {}) => {
  const params = new URLSearchParams()
  if (status && status !== 'All') params.set('status', status)
  if (q && q.trim()) params.set('q', q.trim())
  params.set('page', page)
  if (size != null) params.set('size', size)
  return api(`/api/admin/competitions/paged?${params.toString()}`)
}

export const createCompetitionApi = data =>
  api('/api/admin/competitions', {
    method: 'POST',
    body: data,
  })

export const updateCompetitionApi = (id, data) =>
  api(`/api/admin/competitions/${id}`, {
    method: 'PUT',
    body: data,
  })

export const deleteCompetitionApi = id =>
  api(`/api/admin/competitions/${id}`, {
    method: 'DELETE',
  })

export const updateCompetitionStatusApi = (id, status) =>
  api(`/api/admin/competitions/${id}/status`, {
    method: 'PATCH',
    body: {status},
  })
