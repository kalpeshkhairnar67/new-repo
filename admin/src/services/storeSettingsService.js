import { api } from '../api'

export const getStoreSettingsApi = () => api('/api/admin/settings')

export const updateStoreSettingsApi = payload =>
  api('/api/admin/settings', {
    method: 'PUT',
    body: payload,
  })
