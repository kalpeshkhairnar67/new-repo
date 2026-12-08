
import { api, apiForm } from '../api'

const base = '/api/auth/business'

// Step 1: Start business registration
export const startBusinessApi = f =>
  api(`${base}/start`, {
    method: 'POST',
    body: {
      name: (f.name || '').trim(),
      email: (f.email || '').trim(),
      phone: (f.phone || '').trim(),
      password: f.pw,

      businessName: (f.biz || '').trim(),
      businessType: f.type || '',
      registrationNo: (f.reg || '').trim(),

      gstin: (f.gstin || '').trim(),
      country: (f.country || '').trim(),
      state: (f.state || '').trim(),
      city: (f.city || '').trim(),
      address: (f.address || '').trim(),

      idProofType: (f.idProofType || '').trim(),
    },
  })

// Step 2: Upload business documents
export const uploadBusinessDocsApi = (token, files) => {
  const fd = new FormData()

  fd.append('tradeLicense', files.trade)

  if (files.reg) {
    fd.append('businessRegistration', files.reg)
  }

  fd.append('idProof', files.id)

  return apiForm(`${base}/${token}/documents`, fd)
}

// Step 3: Resend email verification code
export const resendBusinessCodeApi = token =>
  api(`${base}/${token}/resend`, {
    method: 'POST',
  })

// Step 4: Verify email verification code
export const verifyBusinessApi = (token, code) =>
  api(`${base}/${token}/verify`, {
    method: 'POST',
    body: {
      code: code.trim(),
    },
  })

export const getMyBusinessStatusApi = () =>
  api(`${base}/my-status`, {
    method: 'GET',
  })
