
import {useState} from 'react'
import {Btn} from '../../components/ui'
import {
  createOrderRazorpayPaymentApi,
  verifyOrderRazorpayPaymentApi,
} from '../../services/orderService'

let checkoutScriptPromise

function loadRazorpayScript() {
  if (window.Razorpay) return Promise.resolve(true)

  if (!checkoutScriptPromise) {
    checkoutScriptPromise = new Promise(resolve => {
      const script = document.createElement('script')
      script.src = 'https://checkout.razorpay.com/v1/checkout.js'
      script.onload = () => resolve(true)
      script.onerror = () => {
        checkoutScriptPromise = null
        resolve(false)
      }
      document.body.appendChild(script)
    })
  }

  return checkoutScriptPromise
}

export function OrderRazorpayCheckout({
  orderNumber,
  customer,
  amount,
  onVerified,
}) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const startPayment = async () => {
    setBusy(true)
    setError('')

    try {
      const paymentOrder =
        await createOrderRazorpayPaymentApi(orderNumber)

      const loaded = await loadRazorpayScript()

      if (!loaded || !window.Razorpay) {
        throw new Error(
          'Razorpay Checkout could not be loaded. Please try again.',
        )
      }

      if (
        !paymentOrder.key_id ||
        !paymentOrder.razorpay_order_id ||
        !paymentOrder.amount
      ) {
        throw new Error(
          'The server returned incomplete Razorpay payment details.',
        )
      }

      const checkout = new window.Razorpay({
        key: paymentOrder.key_id,
        amount: paymentOrder.amount,
        currency: paymentOrder.currency || 'INR',
        name: 'LuviaB',
        description: `Order ${orderNumber}`,
        order_id: paymentOrder.razorpay_order_id,
        prefill: {
          name: customer?.name || '',
          email: customer?.email || '',
          contact: customer?.phone || '',
        },
        theme: {
          color: '#7b2f80',
        },
        handler: async response => {
          setBusy(true)
          setError('')

          try {
            const verified =
              await verifyOrderRazorpayPaymentApi(
                orderNumber,
                response,
              )

            if (verified.paymentStatus !== 'PAID') {
              throw new Error(
                'Payment verification is not complete. Please contact support before retrying.',
              )
            }

            onVerified(verified)
          } catch (err) {
            setError(
              err.message ||
                'Payment verification failed. Please contact support if money was deducted.',
            )
          } finally {
            setBusy(false)
          }
        },
        modal: {
          ondismiss: () => setBusy(false),
        },
      })

      checkout.on('payment.failed', event => {
        setError(
          event?.error?.description ||
            'Payment failed. You can try again.',
        )
        setBusy(false)
      })

      checkout.open()
    } catch (err) {
      setError(
        err.message || 'Unable to start Razorpay payment.',
      )
      setBusy(false)
    }
  }

  return (
    <div>
      <div className="rounded-xl border border-gray-200 bg-gray-50 p-4">
        <p className="text-sm text-gray-600">
          Order number
        </p>
        <p className="font-semibold text-gray-900">
          {orderNumber}
        </p>

        <div className="mt-3 flex justify-between border-t pt-3">
          <span className="text-sm text-gray-600">
            Remaining payment
          </span>
          <strong>
            ₹{Number(amount || 0).toFixed(2)}
          </strong>
        </div>
      </div>

      {error && (
        <p
          role="alert"
          className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700"
        >
          {error}
        </p>
      )}

      <Btn
        type="button"
        onClick={startPayment}
        disabled={busy}
        className="mt-4 w-full py-3"
      >
        {busy
          ? 'Preparing secure payment...'
          : `Pay Online ₹${Number(amount || 0).toFixed(2)}`}
      </Btn>
    </div>
  )
}
