
import {api} from '../api'

const base = '/api/services/bookings'

// Fetch services from the backend
export const getServicesApi = () =>
  api('/api/services')

// Keep this export for the booking form
export const getActiveServicesForBookingApi = () =>
  api('/api/services')

// Create service booking
export const createServiceBookingApi = request =>
  api(base, {
    method: 'POST',
    body: request,
  })

// Get customer's bookings
export const getMyServiceBookingsApi = () =>
  api(`${base}/my`)

// Get booking by registration number
export const getMyServiceBookingApi = registrationNo =>
  api(`${base}/${encodeURIComponent(registrationNo)}`)

export const getServiceBookingInvoiceApi = registrationNo =>
  api(`${base}/${encodeURIComponent(registrationNo)}/invoice`)

// Verify Razorpay payment
export const verifyServiceBookingPaymentApi = (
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

// Mark payment as failed
export const failServiceBookingPaymentApi = registrationNo =>
  api(
    `${base}/${encodeURIComponent(registrationNo)}/payment/fail`,
    {method: 'POST'},
  )
