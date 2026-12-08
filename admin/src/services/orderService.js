import {api} from '../api'

export const getBuyersApi = () => api('/api/admin/buyers')

export const getAdminOrdersApi = (orderStatus, paymentStatus) => {
  const params = new URLSearchParams()
  if (orderStatus && orderStatus !== 'All') params.append('orderStatus', orderStatus)
  if (paymentStatus && paymentStatus !== 'All') params.append('paymentStatus', paymentStatus)
  const query = params.toString() ? `?${params.toString()}` : ''
  return api(`/api/admin/orders${query}`)
}

export const getAdminOrdersPagedApi = ({ orderStatus, paymentStatus, q, page = 0, size } = {}) => {
  const params = new URLSearchParams()
  if (orderStatus && orderStatus !== 'All') params.set('orderStatus', orderStatus)
  if (paymentStatus && paymentStatus !== 'All') params.set('paymentStatus', paymentStatus)
  if (q && q.trim()) params.set('q', q.trim())
  params.set('page', page)
  if (size != null) params.set('size', size)
  return api(`/api/admin/orders/paged?${params.toString()}`)
}

export const getAdminOrderDetailsApi = orderNumber => api(`/api/admin/orders/${encodeURIComponent(orderNumber)}`)

export const updateOrderStatusApi = (orderNumber, status, cancellationReason = '') =>
  api(`/api/admin/orders/${encodeURIComponent(orderNumber)}/status`, {
    method: 'PATCH',
    body: {status, cancellationReason},
  })

export const updateFulfilmentStatusApi = (orderNumber, fulfilmentStatus, note = '') =>
  api(`/api/admin/orders/${encodeURIComponent(orderNumber)}/fulfilment-status`, {
    method: 'PATCH',
    body: {fulfilmentStatus, note},
  })

export const getOrderInvoiceApi = orderNumber => api(`/api/admin/orders/${encodeURIComponent(orderNumber)}/invoice`)

export const markCodCollectedApi = (orderNumber, collectionMode = 'CASH', referenceNote = '') =>
  api(`/api/admin/orders/${encodeURIComponent(orderNumber)}/cod-collected`, {
    method: 'PATCH',
    body: {collectionMode, referenceNote},
  })
