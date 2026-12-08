import {api} from '../api'

export const getCategoriesApi = () => api('/api/admin/catalogue/categories')
export const createCategoryApi = body => api('/api/admin/catalogue/categories', {method: 'POST', body})
export const updateCategoryApi = (id, body) => api(`/api/admin/catalogue/categories/${id}`, {method: 'PUT', body})
export const deleteCategoryApi = id => api(`/api/admin/catalogue/categories/${id}`, {method: 'DELETE'})
export const getSubcategoriesApi = categoryId => api(`/api/admin/catalogue/categories/${categoryId}/subcategories`)
export const getSubcategoryVariantAttributesApi = (subcategoryId, includeInactive = false) =>
  api(`/api/admin/catalogue/subcategories/${subcategoryId}/variant-attributes${includeInactive ? '?includeInactive=true' : ''}`)
export const createSubcategoryVariantAttributeApi = (subcategoryId, body) =>
  api(`/api/admin/catalogue/subcategories/${subcategoryId}/variant-attributes`, {method: 'POST', body})
export const updateSubcategoryVariantAttributeApi = (subcategoryId, id, body) =>
  api(`/api/admin/catalogue/subcategories/${subcategoryId}/variant-attributes/${id}`, {method: 'PUT', body})
export const deleteSubcategoryVariantAttributeApi = (subcategoryId, id) =>
  api(`/api/admin/catalogue/subcategories/${subcategoryId}/variant-attributes/${id}`, {method: 'DELETE'})
export const getShadePresetsApi = (categoryTag = '') =>
  api(`/api/admin/catalogue/shade-presets${categoryTag ? `?categoryTag=${encodeURIComponent(categoryTag)}` : ''}`)
