
import { api } from '../api'

const BASE = '/api/admin/company-policies'

export const getCompanyPoliciesApi = () =>
  api(BASE)

export const getCompanyPolicyByIdApi = id =>
  api(`${BASE}/${id}`)

export const createCompanyPolicyApi = payload =>
  api(BASE, {
    method: 'POST',
    body: payload,
  })

export const updateCompanyPolicyApi = (id, payload) =>
  api(`${BASE}/${id}`, {
    method: 'PUT',
    body: payload,
  })

export const deleteCompanyPolicyApi = id =>
  api(`${BASE}/${id}`, {
    method: 'DELETE',
  })
