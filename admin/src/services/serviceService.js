import {api, apiForm} from '../api'

export const getAdminServicesApi = () =>
  api('/api/admin/services')

export const getServiceByIdApi = id =>
  api(`/api/admin/services/${id}`)

export const createServiceApi = payload =>
  api('/api/admin/services', {
    method: 'POST',
    body: payload,
  })

export const updateServiceApi = (id, payload) =>
  api(`/api/admin/services/${id}`, {
    method: 'PUT',
    body: payload,
  })

export const deleteServiceApi = id =>
  api(`/api/admin/services/${id}`, {
    method: 'DELETE',
  })

export const uploadServiceImageApi = file => {
  const formData = new FormData()
  formData.append('file', file)

  return apiForm('/api/admin/services/images', formData)
}
