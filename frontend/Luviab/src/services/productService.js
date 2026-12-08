import {api} from '../api'
export const getAdminsApi = () => api('/api/super/admins')

export const createAdminApi = x =>
  api('/api/super/admins', {
    method: 'POST',
    body: {
      name: x.name.trim(),
      email: x.email.trim(),
      phone: (x.phone || '').trim(),
      password: x.password,
    },
  })

export const toggleAdminApi = (id, active) =>
  api(`/api/super/admins/${id}/active`, {method: 'PATCH', body: {active}})
