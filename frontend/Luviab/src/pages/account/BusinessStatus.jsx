
import { useEffect, useState } from 'react'
import { Badge, Card } from '../../components/ui'
import { useAuth } from '../../auth'
import { Navigate } from 'react-router-dom'
import { getMyBusinessStatusApi } from '../../services/businessService'
import {
  createWalletTopupOrderApi,
  verifyWalletTopupApi,
} from '../../services/walletService'

const INITIAL_FUNDING_AMOUNT = 1000

const steps = [
  'Business details',
  'Upload documents',
  'Email verification',
  'Admin verification',
  'Fund wallet',
  'Account active',
]

const meta = status => ({
  DRAFT: ['Incomplete', 0],
  EMAIL_VERIFICATION_PENDING: ['Email verification pending', 2],
  EMAIL_VERIFIED: ['Pending admin review', 3],
  DOCUMENT_REVIEW_PENDING: ['Pending admin review', 3],
  UNDER_DOCUMENT_REVIEW: ['Pending admin review', 3],
  CORRECTION_REQUIRED: ['Correction required', 3],
  APPROVED: ['Approved — funding pending', 4],
  REJECTED: ['Rejected', 3],
  ACTIVE: ['Account active', 5],
  STATUS_UNAVAILABLE: ['Status unavailable', 0],
}[status] || ['Not submitted', 0])

const nextStep = status => {
  if (status === 'EMAIL_VERIFICATION_PENDING') {
    return [
      'Verify your email',
      'Enter the verification code sent to your registered email address.',
    ]
  }

  if (
    [
      'EMAIL_VERIFIED',
      'DOCUMENT_REVIEW_PENDING',
      'UNDER_DOCUMENT_REVIEW',
    ].includes(status)
  ) {
    return [
      'Admin verification',
      'Your documents are submitted. Our team will review your business application.',
    ]
  }

  if (status === 'APPROVED') {
    return [
      'Fund your wallet',
      'Your business is approved. Complete the required initial funding to activate your merchant account.',
    ]
  }

  if (status === 'REJECTED') {
    return [
      'Application rejected',
      'Please review the rejection reason and contact support for the next steps.',
    ]
  }

  if (status === 'CORRECTION_REQUIRED') {
    return [
      'Update your documents',
      'Our team has requested corrections. Update your application and resubmit the required documents.',
    ]
  }

  if (status === 'STATUS_UNAVAILABLE') {
    return [
      'Status temporarily unavailable',
      'We could not retrieve your business application status. Please refresh and try again.',
    ]
  }

  return [
    'Complete business registration',
    'Finish your business details, upload documents, and verify your email.',
  ]
}

const loadRazorpayScript = () =>
  new Promise((resolve, reject) => {
    if (window.Razorpay) {
      resolve(true)
      return
    }

    const existingScript = document.querySelector(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
    )

    if (existingScript) {
      existingScript.addEventListener('load', () => resolve(true), {
        once: true,
      })

      existingScript.addEventListener(
        'error',
        () => reject(new Error('Unable to load Razorpay Checkout.')),
        { once: true }
      )

      return
    }

    const script = document.createElement('script')
    script.src = 'https://checkout.razorpay.com/v1/checkout.js'
    script.async = true

    script.onload = () => resolve(true)
    script.onerror = () =>
      reject(new Error('Unable to load Razorpay Checkout.'))

    document.body.appendChild(script)
  })

export function BusinessStatus() {
  const { user, reloadUser } = useAuth()

  const [status, setStatus] = useState('')
  const [loading, setLoading] = useState(true)
  const [paying, setPaying] = useState(false)
  const [paymentError, setPaymentError] = useState('')
  const [paymentMessage, setPaymentMessage] = useState('')

  const roles = (user?.roles || []).map(role =>
    String(role).toUpperCase()
  )

  const isMerchant = roles.includes('MERCHANT')

  useEffect(() => {
    let active = true

    const loadStatus = async () => {
      try {
        const result = await getMyBusinessStatusApi()

        if (active) {
          setStatus(result.status || 'STATUS_UNAVAILABLE')
          if (result.status === 'ACTIVE' && reloadUser) {
            await reloadUser()
          }
        }
      } catch (error) {
        console.error('Could not load business registration status:', error)

        if (active) {
          setStatus('STATUS_UNAVAILABLE')
        }
      } finally {
        if (active) {
          setLoading(false)
        }
      }
    }

    loadStatus()

    return () => {
      active = false
    }
  }, [])

  const payRegistrationFunding = async () => {
    if (paying || status !== 'APPROVED') return

    try {
      setPaying(true)
      setPaymentError('')
      setPaymentMessage('')

      await loadRazorpayScript()

      // Create the initial funding order through the backend.
      const idempotencyKey =
        window.crypto?.randomUUID?.() ||
        `merchant-initial-${Date.now()}`

      const order = await createWalletTopupOrderApi(
        INITIAL_FUNDING_AMOUNT,
        idempotencyKey
      )

      if (!order?.orderId || !order?.keyId || !order?.amountInPaise) {
        throw new Error('Invalid payment order received from the server.')
      }

      const checkout = new window.Razorpay({
        key: order.keyId,
        amount: order.amountInPaise,
        currency: order.currency || 'INR',
        name: 'LuviaB',
        description: 'Merchant initial wallet funding',
        order_id: order.orderId,

        handler: async response => {
          try {
            const verificationRes = await verifyWalletTopupApi(response)

            setPaymentMessage(
              'Payment verification completed. Checking your merchant account status...'
            )

            // Refresh user auth profile so the new MERCHANT role is picked up
            if (reloadUser) {
              await reloadUser()
            }

            if (verificationRes?.accountStatus === 'ACTIVE') {
              setStatus('ACTIVE')
            } else {
              const result = await getMyBusinessStatusApi()
              setStatus(result.status || 'STATUS_UNAVAILABLE')
            }
          } catch (error) {
            console.error('Payment confirmation/status refresh error:', error)

            setPaymentError(
              'Payment may have succeeded, but account confirmation is pending. Refresh your status before attempting another payment.'
            )
          } finally {
            setPaying(false)
          }
        },

        modal: {
          ondismiss: () => {
            setPaying(false)
          },
        },
      })

      checkout.on('payment.failed', response => {
        setPaymentError(
          response.error?.description ||
          'Payment failed. Please try again.'
        )
        setPaying(false)
      })

      checkout.open()
    } catch (error) {
      console.error('Merchant funding error:', error)

      setPaymentError(
        error.message || 'Unable to initiate payment. Please try again.'
      )

      setPaying(false)
    }
  }

  // Account is active if backend status is ACTIVE, or user role is MERCHANT, or funding status is PAID
  const isActive = status === 'ACTIVE' || isMerchant || user?.merchantFundingStatus === 'PAID'
  const displayStatus = isActive ? 'ACTIVE' : status

  const [label, current] = meta(displayStatus)
  const [nextTitle, nextDescription] = nextStep(displayStatus)

  if (!user?.businessAccount && !isMerchant) {
    return <Navigate to="/account" replace />
  }

  return (
    <div>
      <h1 className="mb-1 text-2xl font-bold">
        Business registration status
      </h1>

      <p className="mb-5 text-sm text-gray-500">
        Track your account verification and merchant activation progress.
      </p>

      <Card className="p-5">
        {loading ? (
          <p className="text-sm text-gray-500">
            Loading status...
          </p>
        ) : (
          <>
            <div className="mb-4 flex items-center justify-between">
              <span className="font-semibold">
                Current status
              </span>

              <Badge s={isActive ? 'Account active' : label} />
            </div>

            <div className="w-full overflow-x-auto px-1 py-3">
              <div className="relative grid min-w-[650px] grid-cols-6">
                <div className="absolute left-[8.3%] right-[8.3%] top-3 h-[2px] bg-[#EAE2EF]" />

                <div
                  className="absolute left-[8.3%] top-3 h-[2px] bg-[#B5245F]"
                  style={{
                    width: `${(current / 5) * 83.4}%`,
                  }}
                />

                {steps.map((step, index) => {
                  const completed = index <= current

                  return (
                    <div
                      key={step}
                      className="relative z-10 flex flex-col items-center text-center"
                    >
                      <div
                        className={`flex h-6 w-6 items-center justify-center rounded-full ${completed
                            ? 'border-2 border-[#B5245F] bg-[#B5245F]'
                            : 'border-2 border-[#EAE2EF] bg-[#F3EFF7]'
                          }`}
                      >
                        {index < current && (
                          <span className="text-xs font-bold text-white">
                            ✓
                          </span>
                        )}
                      </div>

                      <span
                        className={`mt-3 max-w-24 px-1 text-xs font-medium sm:text-sm ${completed
                            ? 'text-[#B5245F]'
                            : 'text-gray-500'
                          }`}
                      >
                        {index + 1}. {step}
                      </span>
                    </div>
                  )
                })}
              </div>
            </div>

            {isActive ? (
              <div className="mt-6 rounded-xl bg-gray-50 p-5">
                <h2 className="font-semibold text-gray-900">
                  Merchant account active
                </h2>

                <p className="mt-2 text-sm text-gray-600">
                  Your merchant account has been activated. You can now
                  access your merchant features.
                </p>
              </div>
            ) : status === 'APPROVED' ? (
              <div className="mt-6 rounded-xl border border-gray-200 bg-white p-5 shadow-2xs">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-gray-100 pb-4">
                  <div>
                    <h2 className="text-base font-bold text-gray-900">
                      Activate Merchant Account
                    </h2>
                    <p className="mt-1 text-xs text-gray-500 max-w-md">
                      Your business application is approved. Complete the one-time initial wallet funding of ₹1,000 to activate your merchant account and access B2B pricing.
                    </p>
                  </div>

                  <div className="shrink-0 rounded-lg bg-pink-50/60 border border-pink-100 px-4 py-2.5 text-right sm:text-right">
                    <span className="block text-[11px] font-medium text-gray-500 uppercase tracking-wider">
                      Initial Deposit
                    </span>
                    <span className="text-lg font-bold text-gray-900">
                      ₹1,000
                    </span>
                  </div>
                </div>

                {paymentError && (
                  <p role="alert" className="mt-3 text-xs text-red-600 bg-red-50 p-2.5 rounded-lg border border-red-100">
                    {paymentError}
                  </p>
                )}

                {paymentMessage && (
                  <p className="mt-3 text-xs text-green-700 bg-green-50 p-2.5 rounded-lg border border-green-100">
                    {paymentMessage}
                  </p>
                )}

                <div className="mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                  <p className="text-[11px] text-gray-400">
                    Secured by Razorpay. 100% credited to your wallet balance.
                  </p>

                  <button
                    type="button"
                    onClick={payRegistrationFunding}
                    disabled={paying}
                    className="inline-flex items-center justify-center rounded-lg bg-primary px-5 py-2.5 text-xs font-semibold text-white shadow-2xs hover:bg-primary/90 transition disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {paying ? 'Processing...' : 'Pay ₹1,000 & Activate'}
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-6 rounded-xl bg-gray-50 p-5">
                <h2 className="font-semibold text-gray-900">
                  What happens next?
                </h2>

                <div className="mt-4 flex gap-3 text-sm text-gray-600">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#B5245F] text-xs font-semibold text-white">
                    {Math.min(current + 1, 6)}
                  </span>

                  <div>
                    <p className="font-semibold text-gray-900">
                      {nextTitle}
                    </p>

                    <p className="mt-1">
                      {nextDescription}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </Card>
    </div>
  )
}
