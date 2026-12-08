import { api } from '../api'

const base = '/api/wallet'

export const getWalletApi = () =>
  api(`${base}/me`)

export const getWalletTransactionsApi = () =>
  api(`${base}/me/transactions`)

export const createWalletTopupOrderApi = (amount, idempotencyKey) =>
  api(`${base}/topups/order`, {
    method: 'POST',
    body: { amount, idempotencyKey },
  })

export const verifyWalletTopupApi = (payment) =>
  api(`${base}/topups/verify`, {
    method: 'POST',
    body: {
      razorpayOrderId: payment.razorpay_order_id,
      razorpayPaymentId: payment.razorpay_payment_id,
      razorpaySignature: payment.razorpay_signature,
    },
  })