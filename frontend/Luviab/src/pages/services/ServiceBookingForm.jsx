
import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams, useNavigate, useLocation } from 'react-router-dom'
import { Card, Btn, Stepper } from '../../components/ui'
import { useAuth } from '../../auth'
import { getWalletApi } from '../../services/walletService'
import {
  getActiveServicesForBookingApi,
  createServiceBookingApi,
  verifyServiceBookingPaymentApi,
  failServiceBookingPaymentApi,
} from '../../services/serviceRegistrationService'
import { openRazorpayCheckout } from '../../utils/razorpayCheckout'

const inputClass =
  'w-full rounded-xl border border-gray-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-primary'

const labelClass = 'mb-1.5 block text-sm font-medium text-gray-700'

function InputField({ label, value, onChange, error, ...props }) {
  return (
    <div>
      <label className={labelClass}>{label}</label>
      <input
        className={inputClass}
        value={value ?? ''}
        onChange={onChange}
        {...props}
      />
      {error && (
        <p className="mt-1 text-xs text-red-600">{error}</p>
      )}
    </div>
  )
}

const money = value =>
  `₹${Number(value || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`

const today = () => {
  const date = new Date()
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function ServiceBookingForm() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const requestedServiceId = searchParams.get('s') || ''

  // Redirect to login if user is not authenticated
  useEffect(() => {
    if (!user) {
      navigate(`/login?next=${encodeURIComponent(location.pathname + location.search)}`, { replace: true })
    }
  }, [user, navigate, location])

  const [services, setServices] = useState([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [result, setResult] = useState(null)
  const [step, setStep] = useState(0)
  const [walletBalance, setWalletBalance] = useState(0)
  const [walletLoading, setWalletLoading] = useState(false)
  const [walletError, setWalletError] = useState('')
  const [walletDraft, setWalletDraft] = useState('')

  const [form, setForm] = useState({
    serviceId: requestedServiceId,
    customerName: '',
    customerEmail: '',
    customerPhone: '',
    serviceDate: '',
    serviceTime: '',
    quantity: '1',
    customerNote: '',
    paymentMethod: 'RAZORPAY',
    walletAmount: '',
  })

  useEffect(() => {
    let active = true

    const load = async () => {
      try {
        setLoading(true)
        setError('')

        const data = await getActiveServicesForBookingApi()

        if (active) {
          setServices(
            (data || []).filter(
              item => item.status === 'ACTIVE',
            ),
          )
        }
      } catch (err) {
        if (active) {
          setError(err.message || 'Could not load services')
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    load()

    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    setForm(prev => ({ ...prev, serviceId: requestedServiceId }))
  }, [requestedServiceId])

  useEffect(() => {
    setForm(prev => ({
      ...prev,
      customerName: prev.customerName || user?.name || '',
      customerEmail: prev.customerEmail || user?.email || '',
      customerPhone: prev.customerPhone || user?.phone || '',
    }))
  }, [user])

  useEffect(() => {
    if (!user) {
      setWalletBalance(0)
      setWalletError('')
      setWalletLoading(false)
      return
    }

    let active = true
    setWalletLoading(true)
    setWalletError('')

    getWalletApi()
      .then(wallet => {
        if (active) {
          setWalletBalance(Number(wallet?.spendableBalance || 0))
        }
      })
      .catch(err => {
        if (active) {
          setWalletBalance(0)
          setWalletError(err.message || 'Wallet balance is unavailable')
        }
      })
      .finally(() => {
        if (active) setWalletLoading(false)
      })

    return () => {
      active = false
    }
  }, [user?.id])

  const selectedService = useMemo(
    () =>
      services.find(
        item => String(item.id) === String(form.serviceId),
      ),
    [services, form.serviceId],
  )

  const fixedPrice =
    selectedService?.pricingType === 'FIXED'

  const total = useMemo(
    () =>
      Number(selectedService?.price || 0) *
      Number(form.quantity || 1),
    [selectedService, form.quantity],
  )
  const walletAmountToUse = form.paymentMethod === 'WALLET'
    ? Math.min(walletBalance, total)
    : form.paymentMethod === 'WALLET_RAZORPAY'
      ? Math.min(walletBalance, Math.max(0, total))
      : 0
  const amountDue = Math.max(total - walletAmountToUse, 0)

  const set = key => event => {
    let value = event.target.value
    if (key === 'walletAmount') {
      const maxVal = Math.min(walletBalance, Math.max(0, total - 0.01))
      const num = Number(value)
      if (!isNaN(num) && num > maxVal) {
        value = String(maxVal)
      }
    }
    setForm(prev => ({
      ...prev,
      [key]: value,
    }))

    setFieldErrors(prev => ({
      ...prev,
      [key]: '',
    }))

    setError('')
  }

  const validate = () => {
    const errors = {}

    if (step === 0) {
      if (!form.serviceId) {
        errors.serviceId = 'Please select a service'
      }

      if (!form.customerName.trim()) {
        errors.customerName = 'Full name is required'
      }

      if (
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.customerEmail)
      ) {
        errors.customerEmail = 'Enter a valid email address'
      }

      if (!/^[0-9+\-\s()]{8,30}$/.test(form.customerPhone.trim())) {
        errors.customerPhone = 'Enter a valid phone number'
      }

      const quantity = Number(form.quantity)

      if (!Number.isInteger(quantity) || quantity < 1 || quantity > 20) {
        errors.quantity = 'Enter a quantity between 1 and 20'
      }
    } else if (step === 1) {
      if (!form.serviceDate) {
        errors.serviceDate = 'Please select a service date'
      } else if (form.serviceDate < today()) {
        errors.serviceDate = 'Date cannot be in the past'
      }
    } else if (step === 2) {
      if (form.paymentMethod === 'WALLET' && walletBalance < total) {
        errors.paymentMethod = 'Your wallet balance is not enough to cover the full amount'
      }
      if (form.paymentMethod === 'WALLET_RAZORPAY') {
        const enteredVal = Number(form.walletAmount)
        if (isNaN(enteredVal) || enteredVal <= 0) {
          errors.walletAmount = 'Enter a wallet contribution greater than zero'
        } else if (enteredVal > walletBalance) {
          errors.walletAmount = `Cannot exceed available wallet balance of ${money(walletBalance)}`
        } else if (enteredVal >= total) {
          errors.walletAmount = `Must be less than the total booking amount (${money(total)})`
        }
      }
    }

    return errors
  }

  const submit = async event => {
    event.preventDefault()

    if (!user) {
      setError('Please sign in to book a service.')
      return
    }

    const errors = validate()
    setFieldErrors(errors)

    if (Object.keys(errors).length) return

    if (!selectedService || !fixedPrice) {
      setError(
        'This service requires a custom quote. Online booking is not available for this pricing type yet.',
      )
      return
    }

    try {
      setBusy(true)
      setError('')

      const request = {
        serviceId: Number(form.serviceId),
        customerName: form.customerName.trim(),
        customerEmail: form.customerEmail.trim(),
        customerPhone: form.customerPhone.trim(),
        serviceDate: form.serviceDate,
        serviceTime: form.serviceTime || null,
        quantity: Number(form.quantity),
        customerNote: form.customerNote.trim() || null,
        paymentMethod: form.paymentMethod,
        walletAmount:
          walletAmountToUse > 0 && walletAmountToUse < total
            ? walletAmountToUse
            : null,
      }

      const booking = await createServiceBookingApi(request)

      if (booking.paymentStatus === 'PENDING') {
        try {
          const payment = await openRazorpayCheckout({
            key: booking.razorpayKeyId,
            orderId: booking.razorpayOrderId,
            amount: booking.razorpayAmount,
            name: 'LuviaB',
            description: `Service booking ${booking.registrationNo}`,
            prefill: {
              name: booking.customerName,
              email: booking.customerEmail,
              contact: booking.customerPhone,
            },
          })

          const verified =
            await verifyServiceBookingPaymentApi(
              booking.registrationNo,
              payment,
            )

          setResult(verified)
          setStep(3)
        } catch (paymentError) {
          try {
            await failServiceBookingPaymentApi(
              booking.registrationNo,
            )
          } catch {
            // Preserve the original payment error.
          }

          throw paymentError
        }
      } else {
        setResult(booking)
        setStep(3)
      }
    } catch (err) {
      setError(err.message || 'Could not complete service booking')
    } finally {
      setBusy(false)
    }
  }

  if (!user) {
    return null
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-xl px-4 py-10">
        <Card className="p-8 text-center">
          Loading services...
        </Card>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-xl px-4 py-10">
      <Card className="p-6">
        <h1 className="mb-2 text-2xl font-semibold">
          Book a Service
        </h1>
        <Stepper steps={['Service details', 'Appointment', 'Payment', 'Confirmation']} cur={step} />

        {error && (
          <div className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {step === 3 && result ? (
          <div className="text-center pt-2">
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-green-100 text-3xl text-green-600">
              ✓
            </div>
            <h2 className="text-xl font-semibold text-accent">
              Booking Confirmed
            </h2>
            <div className="mx-auto mt-4 max-w-sm rounded-xl border border-gray-100 bg-gray-50 p-4 text-left text-sm space-y-2">
              <div className="flex justify-between">
                <span className="text-gray-500">Booking reference</span>
                <b>{result.registrationNo}</b>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Service</span>
                <b>{result.serviceName}</b>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Appointment</span>
                <b>{result.serviceDate}{result.serviceTime ? ` at ${result.serviceTime}` : ''}</b>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Payment</span>
                <b className="capitalize text-emerald-700">{result.paymentStatus?.toLowerCase()}</b>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Booking status</span>
                <b>{result.registrationStatus}</b>
              </div>
            </div>
            <p className="mt-4 text-sm text-gray-600">
              Your appointment has been registered successfully.
            </p>
            <div className="mt-5 flex justify-center gap-2">
              <Btn to="/account/registrations">My bookings</Btn>
              <Btn variant="s" to="/services">
                More services
              </Btn>
            </div>
          </div>
        ) : (
          <form onSubmit={event => {
            if (step < 2) {
              event.preventDefault()
              const errors = validate()
              setFieldErrors(errors)
              if (Object.keys(errors).length === 0) {
                setStep(current => current + 1)
                window.scrollTo({ top: 0, behavior: 'smooth' })
              }
              return
            }
            submit(event)
          }} className="space-y-4" noValidate>
            {/* STEP 0: SERVICE & PARTICIPANT INFO */}
            <div hidden={step !== 0} className="space-y-4">
              {requestedServiceId && selectedService ? (
                <div className="rounded-xl border border-pink-200 bg-pink-50/70 p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-primary">Selected Service</span>
                    <Link
                      to="/services"
                      className="text-xs font-medium text-gray-500 underline hover:text-primary"
                    >
                      Change
                    </Link>
                  </div>
                  <div className="mt-1 text-lg font-bold text-[#2a1245]">{selectedService.name}</div>
                  {selectedService.shortDescription && (
                    <div className="mt-1 text-xs text-gray-600 line-clamp-2">
                      {selectedService.shortDescription}
                    </div>
                  )}
                  <div className="mt-2 flex flex-wrap items-center gap-4 text-xs">
                    <span className="font-semibold text-primary text-sm">
                      {selectedService.pricingType === 'FIXED'
                        ? money(selectedService.price)
                        : selectedService.pricingType === 'STARTING_FROM'
                          ? `Starting from ${money(selectedService.price)}`
                          : 'Custom quote'}
                    </span>
                    {selectedService.duration && (
                      <span className="text-gray-500">⏱ {selectedService.duration} mins</span>
                    )}
                  </div>
                </div>
              ) : (
                <div>
                  <label className={labelClass}>Service *</label>
                  <select
                    className={inputClass}
                    value={form.serviceId}
                    onChange={set('serviceId')}
                  >
                    <option value="">Select service</option>
                    {services.map(item => (
                      <option key={item.id} value={item.id}>
                        {item.name} — {money(item.price)}
                      </option>
                    ))}
                  </select>
                  {fieldErrors.serviceId && (
                    <p className="mt-1 text-xs text-red-600">
                      {fieldErrors.serviceId}
                    </p>
                  )}
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <InputField
                  label="Full name *"
                  value={form.customerName}
                  onChange={set('customerName')}
                  error={fieldErrors.customerName}
                  autoComplete="name"
                />

                <InputField
                  label="Email *"
                  type="email"
                  value={form.customerEmail}
                  onChange={set('customerEmail')}
                  error={fieldErrors.customerEmail}
                  autoComplete="email"
                />

                <InputField
                  label="Mobile number *"
                  type="tel"
                  value={form.customerPhone}
                  onChange={set('customerPhone')}
                  error={fieldErrors.customerPhone}
                  autoComplete="tel"
                />

                <InputField
                  label="Quantity / Persons *"
                  type="number"
                  min="1"
                  max="20"
                  value={form.quantity}
                  onChange={set('quantity')}
                  error={fieldErrors.quantity}
                />
              </div>
            </div>

            {/* STEP 1: APPOINTMENT DATE & REQUIREMENTS */}
            <div hidden={step !== 1} className="space-y-4">
              {selectedService && (
                <div className="rounded-xl border border-gray-100 bg-gray-50 p-3.5 text-xs text-gray-600 space-y-1">
                  <p><strong className="text-gray-800">Service:</strong> {selectedService.name}</p>
                  <p><strong className="text-gray-800">Booking for:</strong> {form.quantity} {Number(form.quantity) > 1 ? 'persons' : 'person'}</p>
                  {selectedService.bookingInstructions && (
                    <p className="pt-1 text-gray-500 italic">“{selectedService.bookingInstructions}”</p>
                  )}
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <InputField
                  label="Preferred date *"
                  type="date"
                  min={today()}
                  value={form.serviceDate}
                  onChange={set('serviceDate')}
                  error={fieldErrors.serviceDate}
                />

                <InputField
                  label="Preferred time (Optional)"
                  type="time"
                  value={form.serviceTime}
                  onChange={set('serviceTime')}
                />
              </div>

              <div>
                <label className={labelClass}>
                  Additional requirements (Optional)
                </label>

                <textarea
                  className={inputClass}
                  rows="3"
                  maxLength="2000"
                  value={form.customerNote}
                  onChange={set('customerNote')}
                  placeholder="Tell us any special requirements, allergies, or requests..."
                />
              </div>
            </div>

            {selectedService && fixedPrice && (
              <div hidden={step !== 2} className="rounded-xl border p-4">
                <div className="flex justify-between text-sm">
                  <span>Price per service</span>
                  <strong>{money(selectedService.price)}</strong>
                </div>

                <div className="mt-2 flex justify-between text-sm">
                  <span>Quantity</span>
                  <strong>{form.quantity}</strong>
                </div>

                <div className="mt-3 flex justify-between border-t pt-3">
                  <span className="font-semibold">Total</span>
                  <strong className="text-lg">
                    {money(total)}
                  </strong>
                </div>

                {walletAmountToUse > 0 && (
                  <>
                    <div className="flex justify-between text-sm text-gray-600">
                      <span>Wallet applied</span>
                      <strong>-{money(walletAmountToUse)}</strong>
                    </div>
                    <div className="flex justify-between text-sm font-semibold text-gray-900">
                      <span>Amount due</span>
                      <strong>{money(amountDue)}</strong>
                    </div>
                  </>
                )}

                {total > 0 && (
                  <div className="mt-5 space-y-4">
                    {user && (
                      <label
                        className={`flex items-start gap-3 rounded-2xl border p-4 transition ${walletBalance > 0 && !walletLoading
                            ? 'cursor-pointer'
                            : 'cursor-not-allowed opacity-60'
                          } ${form.paymentMethod !== 'RAZORPAY'
                            ? 'border-primary bg-pink-50/40 ring-1 ring-primary'
                            : 'border-gray-200 bg-white hover:border-gray-300'
                          }`}
                      >
                        <input
                          type="checkbox"
                          checked={form.paymentMethod !== 'RAZORPAY'}
                          disabled={walletLoading || walletBalance <= 0}
                          onChange={e => {
                            const checked = e.target.checked
                            setForm(prev => ({
                              ...prev,
                              paymentMethod: checked
                                ? walletBalance >= total ? 'WALLET' : 'WALLET_RAZORPAY'
                                : 'RAZORPAY',
                              walletAmount: checked ? String(Math.min(walletBalance, total)) : '',
                            }))
                            setFieldErrors(prev => ({ ...prev, walletAmount: '', paymentMethod: '' }))
                          }}
                          className="mt-1 h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary accent-primary"
                        />
                        <span className="flex-1">
                          <span className="flex flex-wrap items-center justify-between gap-2 font-medium text-gray-900">
                            <span className="text-sm font-semibold">Use LuviaB Wallet</span>
                            <span className="text-sm font-bold text-gray-900">
                              Available: {money(walletBalance)}
                            </span>
                          </span>
                          <span className="mt-1 block text-xs text-gray-500">
                            {walletLoading
                              ? 'Checking your wallet balance...'
                              : walletBalance <= 0
                                ? 'Zero balance in wallet.'
                                : form.paymentMethod !== 'RAZORPAY'
                                  ? `Applying ${money(walletAmountToUse)} from wallet.${amountDue > 0 ? ` Remaining ${money(amountDue)} will be paid online.` : ' Fully covered by wallet.'}`
                                  : `Automatically apply up to ${money(Math.min(walletBalance, total))} towards this booking`}
                          </span>
                        </span>
                      </label>
                    )}

                    {walletError && (
                      <p className="text-xs text-amber-700">
                        Wallet balance could not be loaded. You can still pay online.
                      </p>
                    )}

                    <div>
                      <h2 className="mb-2 text-sm font-semibold text-gray-900">
                        {amountDue === 0 ? 'Payment method' : `Pay remaining ${money(amountDue)} via:`}
                      </h2>

                      {amountDue > 0 ? (
                        <div className="rounded-2xl border border-primary bg-pink-50/40 p-4 ring-1 ring-primary flex items-start gap-3">
                          <input
                            type="radio"
                            name="servicePaymentMethod"
                            checked={true}
                            readOnly
                            className="mt-1 accent-primary"
                          />
                          <div className="flex-1">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-sm font-semibold text-gray-900">Pay Online</span>
                              <span className="text-xs font-semibold text-gray-500">
                                Cards, UPI, Netbanking & Wallets
                              </span>
                            </div>
                            <p className="mt-1 text-xs text-gray-500">
                              Secure checkout with UPI, cards and net banking
                            </p>
                          </div>
                        </div>
                      ) : (
                        <div className="rounded-2xl border border-green-200 bg-green-50/60 p-4 text-xs font-medium text-green-800">
                          Your booking is fully covered by your wallet balance! No additional payment required.
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {selectedService && !fixedPrice && (
              <div hidden={step !== 2} className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
                This service uses a quote-based or starting price.
                Online booking is not enabled for this pricing type yet.
              </div>
            )}

            {step > 0 && <Btn type="button" variant="s" onClick={() => setStep(current => current - 1)}>Back</Btn>}
            <Btn
              type="submit"
              disabled={
                busy ||
                !user ||
                !selectedService ||
                !fixedPrice
              }
              className="w-full py-3"
            >
              {step < 2 ? 'Next' : busy
                ? 'Processing...'
                : !user
                  ? 'Sign in to book'
                  : total === 0
                    ? 'Confirm Free Booking'
                    : form.paymentMethod !== 'RAZORPAY' && amountDue === 0
                      ? 'Confirm Booking'
                      : `Pay ${money(amountDue)} and Book`}
            </Btn>
          </form>
        )}
      </Card>
    </div>
  )
}
