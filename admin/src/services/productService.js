import {api, apiForm} from '../api'

// ============================================
// PRODUCT CATALOGUE APIs
// ============================================

// Upload product image
export const uploadProductImageApi = file => {
  const form = new FormData()
  form.append('file', file)

  return apiForm('/api/admin/catalogue/products/images', form)
}

// Get one product for edit mode
export const getCatalogueProductApi = id =>
  api(`/api/admin/catalogue/products/${id}`)

// Get paginated products for admin table
export const getCatalogueProductsPagedApi = ({ active, q, page = 0, size } = {}) => {
  const params = new URLSearchParams()
  if (active !== undefined && active !== null) params.set('active', active)
  if (q && q.trim()) params.set('q', q.trim())
  params.set('page', page)
  if (size != null) params.set('size', size)
  return api(`/api/admin/catalogue/products/paged?${params.toString()}`)
}

// Create product
export const createCatalogueProductApi = body =>
  api('/api/admin/catalogue/products', {
    method: 'POST',
    body,
  })

// Update product
export const updateCatalogueProductApi = (id, body) =>
  api(`/api/admin/catalogue/products/${id}`, {
    method: 'PUT',
    body,
  })



// Get admins
export const getAdminsApi = () =>
  api('/api/super/admins')

// Create admin
export const createAdminApi = body =>
  api('/api/super/admins', {
    method: 'POST',
    body,
  })

// Enable / disable admin
export const toggleAdminApi = (id, active) =>
  api(`/api/super/admins/${id}/active`, {
    method: 'PATCH',
    body: {active},
  })

// Update admin
export const updateAdminApi = (id, body) =>
  api(`/api/super/admins/${id}`, {
    method: 'PUT',
    body,
  })

// Delete admin
export const deleteAdminApi = id =>
  api(`/api/super/admins/${id}`, {
    method: 'DELETE',
  })