import {api} from '../api'
export const loginApi = (email, pw) =>
  api('/api/auth/login', {method: 'POST', body: {email: email.trim(), password: pw}})


export const getMeApi = () => api('/api/auth/me')

export const updateProfileApi = (name, phone) =>
  api('/api/auth/profile', {method: 'PUT', body: {name, phone}})

export const updatePasswordApi = (current, next) =>
  api('/api/auth/password', {method: 'PUT', body: {current, next}})
