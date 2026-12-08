import {api} from '../api'
export const getAdminPromotions = () => api('/api/admin/promotions')
export const getAdminPromotionsPaged = ({active, q, page = 0, size} = {}) => {
  const params = new URLSearchParams()
  if (active !== undefined && active !== null) params.set('active', active)
  if (q && q.trim()) params.set('q', q.trim())
  params.set('page', page)
  if (size != null) params.set('size', size)
  return api(`/api/admin/promotions/paged?${params.toString()}`)
}
export const createPromotion = data => api('/api/admin/promotions', {method: 'POST', body: data})
export const updatePromotion = (id, data) => api(`/api/admin/promotions/${id}`, {method: 'PUT', body: data})
export const deletePromotion = id => api(`/api/admin/promotions/${id}`, {method: 'DELETE'})
