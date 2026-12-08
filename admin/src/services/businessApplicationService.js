import {api, apiBlob} from '../api'

const base = '/api/admin/business-applications'

export const getBusinessApplicationsApi = status =>
  api(base + (status ? `?status=${encodeURIComponent(status)}` : ''))

export const getBusinessApplicationsPagedApi = ({status, page = 0, size} = {}) => {
  const params = new URLSearchParams()
  if (status && status !== 'ALL') params.set('status', status)
  params.set('page', page)
  if (size != null) params.set('size', size)
  return api(`${base}/paged?${params.toString()}`)
}

export const approveBusinessApplicationApi = id => api(`${base}/${id}/approve`, {method: 'POST'})

export const rejectBusinessApplicationApi = (id, reason) =>
  api(`${base}/${id}/reject`, {method: 'POST', body: {reason}})

// Opens an uploaded document in a new tab (the file is protected, so it is fetched with the admin token).
export const openBusinessDocumentApi = async (id, docId) => {
  const blob = await apiBlob(`${base}/${id}/documents/${docId}`)
  const url = URL.createObjectURL(blob)
  window.open(url, '_blank', 'noopener')
  setTimeout(() => URL.revokeObjectURL(url), 60000)
}
