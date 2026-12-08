import {api} from '../../../frontend/src/api'

const base = '/api/admin/role-management'

export const getPermissionsApi = () => api(`${base}/permissions`)
export const getRolesApi = () => api(`${base}/roles`)
export const createRoleApi = payload => api(`${base}/roles`, {method: 'POST', body: payload})
export const updateRoleApi = (id, payload) => api(`${base}/roles/${id}`, {method: 'PUT', body: payload})
export const deleteRoleApi = id => api(`${base}/roles/${id}`, {method: 'DELETE'})
export const createEmployeeApi = payload => api(`${base}/employees`, {method: 'POST', body: payload})
export const updateEmployeeApi = (id, payload) => api(`${base}/employees/${id}`, {method: 'PUT', body: payload})
export const deleteEmployeeApi = id => api(`${base}/employees/${id}`, {method: 'DELETE'})
export const getEmployeesApi = () => api('/api/admin/employees')
