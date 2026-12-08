import { api } from '../api'

export const getAllCompanyFaqs = () =>
  api('/api/admin/company-faqs')

export const getCompanyFaqById = id =>
  api(`/api/admin/company-faqs/${id}`)

export const createCompanyFaq = faqData =>
  api('/api/admin/company-faqs', {
    method: 'POST',
    body: faqData,
  })

export const updateCompanyFaq = (id, faqData) =>
  api(`/api/admin/company-faqs/${id}`, {
    method: 'PUT',
    body: faqData,
  })

export const updateCompanyFaqStatus = (id, isActive) =>
  api(`/api/admin/company-faqs/${id}/status`, {
    method: 'PATCH',
    body: { isActive },
  })

export const deleteCompanyFaq = id =>
  api(`/api/admin/company-faqs/${id}`, {
    method: 'DELETE',
  })