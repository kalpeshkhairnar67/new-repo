import {api} from '../api'

export const getCompetitionsApi = status =>
  api('/api/competitions' + (status ? `?status=${encodeURIComponent(status)}` : ''))

export const getCompetitionByIdApi = id =>
  api(`/api/competitions/${id}`)

export const createCompetitionRegistrationApi = data =>
  api('/api/competitions/register', {method: 'POST', body: data})

export const createCompetitionPaymentOrderApi = registrationNo =>
  api(`/api/competitions/registrations/${encodeURIComponent(registrationNo)}/payment/order`, {
    method: 'POST',
  })

export const getCompetitionRegistrationApi = registrationNo =>
  api(`/api/competitions/registrations/${encodeURIComponent(registrationNo)}`)

export const getMyRegistrationsApi = () =>
  api('/api/competitions/my-registrations')

export const verifyCompetitionPaymentApi = (registrationNo, data) =>
  api(`/api/competitions/registrations/${encodeURIComponent(registrationNo)}/payment/verify`, {
    method: 'POST',
    body: data,
  })

export const failCompetitionPaymentApi = registrationNo =>
  api(`/api/competitions/registrations/${encodeURIComponent(registrationNo)}/payment/fail`, {
    method: 'POST',
  })

export const getAdminCompetitionsApi = () =>
  api('/api/admin/competitions')

export const createCompetitionApi = data =>
  api('/api/admin/competitions', {
    method: 'POST',
    body: data,
  })

export const updateCompetitionApi = (id, data) =>
  api(`/api/admin/competitions/${id}`, {
    method: 'PUT',
    body: data,
  })

export const deleteCompetitionApi = id =>
  api(`/api/admin/competitions/${id}`, {
    method: 'DELETE',
  })

export const updateCompetitionStatusApi = (id, status) =>
  api(`/api/admin/competitions/${id}/status`, {
    method: 'PATCH',
    body: {status},
  })

// Registration + Razorpay payment (public endpoints, no login needed)
export const registerCompetitionApi = data =>
  api('/api/competitions/register', {method: 'POST', body: data})

export const createCompetitionOrderApi = registrationNo =>
  api('/api/payments/competition/order', {method: 'POST', body: {registrationNo}})

// UPI QR shown on our own page (money goes to the owner's Razorpay account)
export const createCompetitionQrApi = registrationNo =>
  api('/api/payments/competition/qr', {method: 'POST', body: {registrationNo}})

export const competitionQrStatusApi = qrId =>
  api('/api/payments/competition/qr/status', {method: 'POST', body: {qrId}})
