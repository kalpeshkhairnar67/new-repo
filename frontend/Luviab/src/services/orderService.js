
import {api} from '../api'

const base = '/api/customer/orders'

export const previewCheckoutApi = request =>
  api(`${base}/checkout/preview`, {
    method: 'POST',
    body: request,
  })

export const placeOrderApi = request =>
  api(`${base}/checkout`, {
    method: 'POST',
    body: request,
  })

export const getMyOrdersApi = (params = {}) => {
  const query = new URLSearchParams()
  if (params.page !== undefined && params.page !== null) query.set('page', params.page)
  if (params.size !== undefined && params.size !== null) query.set('size', params.size)
  const qs = query.toString()
  return api(`${base}${qs ? `?${qs}` : ''}`)
}

export const cancelMyOrderApi = (orderNumber, reason) =>
  api(`${base}/${encodeURIComponent(orderNumber)}/cancel`, {
    method: 'POST',
    body: { reason: reason || 'Cancelled by customer' },
  })

export const getMyOrderApi = orderNumber =>
  api(`${base}/${encodeURIComponent(orderNumber)}`)

export const createCancellationRequestApi = (orderNumber, payload) =>
  api(`${base}/${encodeURIComponent(orderNumber)}/cancellation-requests`, {
    method: 'POST',
    body: payload,
  })

export const getOrderCancellationRequestsApi = orderNumber =>
  api(`${base}/${encodeURIComponent(orderNumber)}/cancellation-requests`)

export const createReturnRequestApi = (orderNumber, payload) =>
  api(`${base}/${encodeURIComponent(orderNumber)}/return-requests`, {
    method: 'POST',
    body: payload,
  })

export const getOrderReturnRequestsApi = orderNumber =>
  api(`${base}/${encodeURIComponent(orderNumber)}/return-requests`)

export const createOrderRazorpayPaymentApi = orderNumber =>
  api(`${base}/${encodeURIComponent(orderNumber)}/razorpay/order`, {
    method: 'POST',
  })

export const verifyOrderRazorpayPaymentApi = (orderNumber, payment) =>
  api(`${base}/${encodeURIComponent(orderNumber)}/razorpay/verify`, {
    method: 'POST',
    body: {
      razorpayOrderId: payment.razorpay_order_id,
      razorpayPaymentId: payment.razorpay_payment_id,
      razorpaySignature: payment.razorpay_signature,
    },
  })
