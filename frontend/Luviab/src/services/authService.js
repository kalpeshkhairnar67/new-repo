import {api, apiForm} from '../api'
export const loginApi = (email, pw) =>
  api('/api/auth/login', {method: 'POST', body: {email: email.trim(), password: pw}})

export const googleLoginApi = idToken =>
  api('/api/auth/google', {method: 'POST', body: {idToken}})

export const registerApi = data =>
  api('/api/auth/register', {method: 'POST', body: data})


export const getMeApi = () => api('/api/auth/me')

export const updateProfileApi = (nameOrData, phone, gstin) => {
  const body = typeof nameOrData === 'object' && nameOrData !== null
    ? nameOrData
    : { name: nameOrData, phone, gstin }
  return api('/api/auth/profile', { method: 'PUT', body })
}

export const updatePasswordApi = (current, next) =>
  api('/api/auth/password', {method: 'PUT', body: {current, next}})

export const uploadAvatarApi = file => {
  const form = new FormData()
  form.append('file', file)
  return apiForm('/api/auth/profile/avatar', form)
}

export const removeAvatarApi = () =>
  api('/api/auth/profile/avatar', { method: 'DELETE' })
