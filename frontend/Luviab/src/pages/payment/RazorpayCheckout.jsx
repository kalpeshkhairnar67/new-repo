import { useState } from 'react'
import { Btn } from '../../components/ui'
import {
  createCompetitionPaymentOrderApi,
  createCompetitionRegistrationApi,
  getCompetitionRegistrationApi,
  verifyCompetitionPaymentApi,
} from '../../services/competitionService'
import { rs } from '../../utils/format'

let checkoutScriptPromise
function loadCheckoutScript() {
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

export function RazorpayCheckout({ competition, form, registration, onRegistration, onPaid }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const reconcilePayment = async (currentRegistration, paymentId) => {
    const latest = await getCompetitionRegistrationApi(currentRegistration.registrationNo)
    if (latest.paymentStatus !== 'PAID') return false
    onPaid({ registration: latest, paymentId, noPayment: false })
    return true
  }

  const startPayment = async () => {
    setBusy(true)
    setError('')
    try {
      let currentRegistration = registration
      if (!currentRegistration) {
        currentRegistration = await createCompetitionRegistrationApi({
          competitionId: Number(competition.id),
          applicantName: form.name.trim(),
          email: form.email.trim(),
          phone: form.phone.trim(),
          registrationType: form.type,
          instituteName: form.type === 'Institute' ? form.inst.trim() : null,
          termsAccepted: Boolean(form.terms),
        })
        onRegistration(currentRegistration)
      }

      if (currentRegistration.paymentStatus === 'PAID') {
        onPaid({ registration: currentRegistration, paymentId: null, noPayment: false })
        setBusy(false)
        return
      }

      if (Number(currentRegistration.amount) === 0) {
        onPaid({ registration: currentRegistration, paymentId: null, noPayment: true })
        setBusy(false)
        return
      }

      const order = await createCompetitionPaymentOrderApi(currentRegistration.registrationNo)
      const loaded = await loadCheckoutScript()
      if (!loaded || !window.Razorpay) throw new Error('Razorpay Checkout could not be loaded. Please try again.')

      const checkout = new window.Razorpay({
        key: order.keyId,
        amount: order.amountInPaise,
        currency: order.currency,
        name: 'LuviaB',
        description: `${competition.name} registration`,
        order_id: order.orderId,
        prefill: { name: form.name, email: form.email, contact: form.phone },
        theme: { color: '#7b2f80' },
        handler: async response => {
          setBusy(true)
          try {
            const verified = await verifyCompetitionPaymentApi(currentRegistration.registrationNo, {
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
            })
            if (verified.paymentStatus !== 'PAID') throw new Error('Payment could not be verified. Please contact support.')
            onPaid({ registration: currentRegistration, paymentId: response.razorpay_payment_id })
          } catch (err) {
            try {
              if (await reconcilePayment(currentRegistration, response.razorpay_payment_id)) return
            } catch { }
            setError(err.message || 'Payment verification failed. Please try again.')
          } finally {
            setBusy(false)
          }
        },
        modal: { ondismiss: () => setBusy(false) },
      })
      checkout.on('payment.failed', event => {
        setError(event?.error?.description || 'Payment failed. You can try again.')
        setBusy(false)
      })
      setBusy(false)
      checkout.open()
    } catch (err) {
      if (registration) {
        try {
          if (await reconcilePayment(registration, null)) {
            setBusy(false)
            return
          }
        } catch { }
      }
      setError(err.message || 'Could not start payment. Please try again.')
      setBusy(false)
    }
  }

  return (
    <div>
      {registration && (
        <p className="mb-3 text-sm text-gray-600">
          Registration number: <b>{registration.registrationNo}</b>
        </p>
      )}
      {error && <p role="alert" className="mb-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      <Btn type="button" onClick={startPayment} disabled={busy} className="w-full py-3">
        {busy ? 'Preparing secure checkout...' : Number(competition.fee) === 0 ? 'Complete registration' : `Pay ${rs(competition.fee)}`}
      </Btn>
    </div>
  )
}
