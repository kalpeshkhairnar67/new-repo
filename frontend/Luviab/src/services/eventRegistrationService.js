
import {api} from '../api'

const base = '/api/events/registrations'

export const getPublicEventsApi = async () => {
  const [events, awareness] = await Promise.all([
    api('/api/events'),
    api('/api/awareness'),
  ])

  return [...(events || []), ...(awareness || [])]
}

export const getOpenEventsApi = async () => {
  const [events, awareness] = await Promise.all([
    api('/api/events?status=OPEN'),
    api('/api/awareness?status=OPEN'),
  ])

  return [...(events || []), ...(awareness || [])]
}

export const registerForEventApi = request =>
  api(base, {
    method: 'POST',
    body: request,
  })

export const getMyEventRegistrationsApi = () =>
  api(`${base}/my`)

export const getMyEventRegistrationApi = registrationNo =>
  api(`${base}/${encodeURIComponent(registrationNo)}`)

export const getEventRegistrationInvoiceApi = registrationNo =>
  api(`${base}/${encodeURIComponent(registrationNo)}/invoice`)

export const verifyEventRegistrationPaymentApi = (
  registrationNo,
  payment,
) =>
  api(
    `${base}/${encodeURIComponent(registrationNo)}/payment/verify`,
    {
      method: 'POST',
      body: {
        razorpayOrderId: payment.razorpay_order_id,
        razorpayPaymentId: payment.razorpay_payment_id,
        razorpaySignature: payment.razorpay_signature,
      },
    },
  )

export const failEventRegistrationPaymentApi = registrationNo =>
  api(
    `${base}/${encodeURIComponent(registrationNo)}/payment/fail`,
    {method: 'POST'},
  )
