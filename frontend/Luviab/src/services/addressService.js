
import {api} from '../api'

const BASE = '/api/customer/addresses'

export const getAddresses = () =>
  api(BASE)

export const createAddress = address =>
  api(BASE, {
    method: 'POST',
    body: address,
  })

export const updateAddress = (id, address) =>
  api(`${BASE}/${id}`, {
    method: 'PUT',
    body: address,
  })

export const deleteAddress = id =>
  api(`${BASE}/${id}`, {
    method: 'DELETE',
  })

export const setDefaultAddress = id =>
  api(`${BASE}/${id}/default`, {
    method: 'PATCH',
  })
