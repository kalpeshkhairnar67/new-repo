
const loadRazorpayScript = () =>
  new Promise((resolve, reject) => {
    if (window.Razorpay) {
      resolve(true)
      return
    }

    const existing = document.querySelector(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]',
    )

    if (existing) {
      existing.addEventListener('load', () => resolve(true), {once: true})
      existing.addEventListener(
        'error',
        () => reject(new Error('Could not load Razorpay')),
        {once: true},
      )
      return
    }

    const script = document.createElement('script')
    script.src = 'https://checkout.razorpay.com/v1/checkout.js'
    script.onload = () => resolve(true)
    script.onerror = () => reject(new Error('Could not load Razorpay'))
    document.body.appendChild(script)
  })

export const openRazorpayCheckout = async ({
  key,
  orderId,
  amount,
  name,
  description,
  prefill,
}) => {
  await loadRazorpayScript()

  if (!key || !orderId || !Number(amount)) {
    throw new Error('Razorpay order details are incomplete')
  }

  return new Promise((resolve, reject) => {
    const checkout = new window.Razorpay({
      key,
      order_id: orderId,
      amount: Math.round(Number(amount) * 100),
      currency: 'INR',
      name: 'LuviaB',
      description,
      prefill,
      handler: payment => resolve(payment),
      modal: {
        ondismiss: () =>
          reject(new Error('Payment window was closed')),
      },
    })

    checkout.on('payment.failed', response => {
      reject(
        new Error(
          response?.error?.description || 'Payment failed',
        ),
      )
    })

    checkout.open()
  })
}
