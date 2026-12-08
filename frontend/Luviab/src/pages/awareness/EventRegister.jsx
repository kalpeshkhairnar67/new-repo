import {useEffect, useMemo, useState} from 'react'
import {Link, useSearchParams, useNavigate, useLocation} from 'react-router-dom'
import {Card, Btn, Stepper} from '../../components/ui'
import {useAuth} from '../../auth'
import {getWalletApi} from '../../services/walletService'
import {
  getOpenEventsApi,
  registerForEventApi,
  verifyEventRegistrationPaymentApi,
  failEventRegistrationPaymentApi,
} from '../../services/eventRegistrationService'
import {openRazorpayCheckout} from '../../utils/razorpayCheckout'

const inputClass =
  'w-full rounded-xl border border-gray-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-primary'

const labelClass = 'mb-1.5 block text-sm font-medium text-gray-700'

function InputField({
  label,
  value,
  onChange,
  error,
  ...props
}) {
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

export function EventRegister() {
  const {user} = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams, setSearchParams] = useSearchParams()
  const requestedEventId = searchParams.get('e') || ''

  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [result, setResult] = useState(null)
  const [step, setStep] = useState(0)

  // Wallet state
  const [walletBalance, setWalletBalance] = useState(0)
  const [walletLoading, setWalletLoading] = useState(false)
  const [walletError, setWalletError] = useState('')

  const [form, setForm] = useState({
    eventId: requestedEventId,
    participantName: user?.name || '',
    participantEmail: user?.email || '',
    participantPhone: user?.phone || '',
    participationRole: 'Participant',
    participantCount: '1',
    customerNote: '',
    termsAccepted: false,
    useWallet: false,
  })

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!user) {
      navigate(`/login?next=${encodeURIComponent(location.pathname + location.search)}`, {replace: true})
    }
  }, [user, navigate, location])

  useEffect(() => {
    let active = true

    const load = async () => {
      try {
        setLoading(true)
        setError('')

        const data = await getOpenEventsApi()

        if (active) {
          setEvents(data || [])
        }
      } catch (err) {
        if (active) {
          setError(err.message || 'Could not load open events')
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
    if (requestedEventId) {
      setForm(prev => ({...prev, eventId: requestedEventId}))
    }
  }, [requestedEventId])

  useEffect(() => {
    if (user) {
      setForm(prev => ({
        ...prev,
        participantName: prev.participantName || user.name || '',
        participantEmail: prev.participantEmail || user.email || '',
        participantPhone: prev.participantPhone || user.phone || '',
      }))
    }
  }, [user])

  useEffect(() => {
    if (!user) {
      setWalletBalance(0)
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
          setWalletError(err.message || 'Wallet balance could not be loaded')
        }
      })
      .finally(() => {
        if (active) setWalletLoading(false)
      })

    return () => {
      active = false
    }
  }, [user?.id])

  const selectedEvent = useMemo(
    () => events.find(x => String(x.id) === String(form.eventId)),
    [events, form.eventId],
  )

  const total = useMemo(
    () =>
      Number(selectedEvent?.fee || 0) *
      Number(form.participantCount || 1),
    [selectedEvent, form.participantCount],
  )

  const walletAmountToUse =
    form.useWallet && walletBalance > 0
      ? Math.min(walletBalance, total)
      : 0

  const amountDue = Math.max(total - walletAmountToUse, 0)

  const effectivePaymentMethod =
    total === 0
      ? 'RAZORPAY'
      : walletAmountToUse >= total
        ? 'WALLET'
        : walletAmountToUse > 0
          ? 'WALLET_RAZORPAY'
          : 'RAZORPAY'

  const set = key => event => {
    let value =
      event.target.type === 'checkbox'
        ? event.target.checked
        : event.target.value

    setForm(prev => ({...prev, [key]: value}))
    setFieldErrors(prev => ({...prev, [key]: ''}))
    setError('')
  }

  const validate = () => {
    const errors = {}

    if (step === 0) {
      if (!form.eventId) errors.eventId = 'Please select an event'

      if (!form.participantName.trim()) {
        errors.participantName = 'Full name is required'
      }

      if (
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.participantEmail)
      ) {
        errors.participantEmail = 'Enter a valid email address'
      }

      if (!/^[0-9+\-\s()]{8,30}$/.test(form.participantPhone.trim())) {
        errors.participantPhone = 'Enter a valid phone number'
      }

      const count = Number(form.participantCount)
      if (!Number.isInteger(count) || count < 1 || count > 20) {
        errors.participantCount = 'Enter a number between 1 and 20'
      }
    } else if (step === 1) {
      if (!form.termsAccepted) {
        errors.termsAccepted = 'Please accept the terms and conditions'
      }
    } else if (step === 2) {
      if (form.useWallet && walletBalance <= 0) {
        errors.useWallet = 'Zero balance available in wallet'
      }
    }

    return errors
  }

  const handleNext = () => {
    const errors = validate()
    setFieldErrors(errors)
    if (Object.keys(errors).length === 0) {
      setStep(prev => prev + 1)
      window.scrollTo({top: 0, behavior: 'smooth'})
    }
  }

  const handleBack = () => {
    setStep(prev => Math.max(0, prev - 1))
    window.scrollTo({top: 0, behavior: 'smooth'})
  }

  const submit = async event => {
    event.preventDefault()

    const errors = validate()
    setFieldErrors(errors)
    if (Object.keys(errors).length) return

    try {
      setBusy(true)
      setError('')

      const request = {
        eventId: Number(form.eventId),
        participantName: form.participantName.trim(),
        participantEmail: form.participantEmail.trim(),
        participantPhone: form.participantPhone.trim(),
        participationRole: form.participationRole,
        participantCount: Number(form.participantCount),
        termsAccepted: form.termsAccepted,
        customerNote: form.customerNote.trim() || null,
        paymentMethod: effectivePaymentMethod,
        walletAmount:
          effectivePaymentMethod === 'WALLET_RAZORPAY'
            ? walletAmountToUse
            : null,
      }

      const registration = await registerForEventApi(request)

      if (registration.paymentStatus === 'PENDING') {
        try {
          const payment = await openRazorpayCheckout({
            key: registration.razorpayKeyId,
            orderId: registration.razorpayOrderId,
            amount: registration.razorpayAmount,
            name: 'LuviaB',
            description: `Event registration ${registration.registrationNo}`,
            prefill: {
              name: registration.participantName,
              email: registration.participantEmail,
              contact: registration.participantPhone,
            },
          })

          const verified =
            await verifyEventRegistrationPaymentApi(
              registration.registrationNo,
              payment,
            )

          setResult(verified)
          setStep(3)
        } catch (paymentError) {
          try {
            await failEventRegistrationPaymentApi(
              registration.registrationNo,
            )
          } catch {
            // Preserve the original payment error
          }
          throw paymentError
        }
      } else {
        setResult(registration)
        setStep(3)
      }
    } catch (err) {
      setError(err.message || 'Could not complete registration')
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
        <Card className="p-8 text-center text-gray-500">Loading open events...</Card>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-xl px-4 py-10">
      <Card className="p-6">
        <h1 className="mb-2 text-2xl font-semibold">
          Register for Event
        </h1>
        <Stepper steps={['Participant Info', 'Event Details', 'Payment', 'Confirmation']} cur={step} />

        {error && (
          <div className="my-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {step === 3 && result ? (
          <div className="text-center pt-2">
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-green-100 text-3xl text-green-600">
              ✓
            </div>
            <h2 className="text-xl font-semibold text-accent">
              Registration Successful
            </h2>

            <div className="mx-auto my-4 max-w-sm rounded-xl border border-gray-100 bg-gray-50 p-4 text-left text-sm space-y-2">
              <div className="flex justify-between">
                <span className="text-gray-500">Registration no</span>
                <b>{result.registrationNo}</b>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Event</span>
                <b>{result.eventTitle}</b>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Payment</span>
                <b className="capitalize text-emerald-700">{result.paymentStatus?.toLowerCase()}</b>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Registration status</span>
                <b>{result.registrationStatus}</b>
              </div>
            </div>

            <p className="mt-4 text-sm text-gray-600">
              You are successfully registered for the event.
            </p>

            <div className="mt-5 flex justify-center gap-2">
              <Btn to="/account/registrations">My registrations</Btn>
              <Btn variant="s" to="/awareness">
                More events
              </Btn>
            </div>
          </div>
        ) : (
          <form
          onSubmit={event => {
            event.preventDefault()
            if (step < 2) handleNext()
            else submit(event)
          }}
          className="mt-6 space-y-4"
          noValidate
        >
          {/* STEP 0: PARTICIPANT & EVENT SELECTION */}
          <div hidden={step !== 0} className="space-y-4">
            {requestedEventId && selectedEvent ? (
              <div className="rounded-xl border border-pink-200 bg-pink-50/70 p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-primary">Selected Event</span>
                  <button
                    type="button"
                    onClick={() => setSearchParams({})}
                    className="text-xs font-medium text-gray-500 underline hover:text-primary"
                  >
                    Change
                  </button>
                </div>
                <div className="mt-1 text-lg font-bold text-[#2a1245]">{selectedEvent.title}</div>
                <div className="mt-1 text-xs text-gray-600">
                  {selectedEvent.startDate}
                  {selectedEvent.venue ? ` · ${selectedEvent.venue}` : ''}
                  {selectedEvent.city ? `, ${selectedEvent.city}` : ''}
                </div>
                <div className="mt-2 text-sm font-semibold text-primary">
                  Fee per participant: {Number(selectedEvent.fee) > 0 ? money(selectedEvent.fee) : 'Free'}
                </div>
              </div>
            ) : (
              <div>
                <label className={labelClass}>Event *</label>
                <select
                  className={inputClass}
                  value={form.eventId}
                  onChange={set('eventId')}
                >
                  <option value="">Select event</option>
                  {events.map(item => (
                    <option key={`${item.contentType}-${item.id}`} value={item.id}>
                      {item.title} — {Number(item.fee) > 0 ? money(item.fee) : 'Free'}
                    </option>
                  ))}
                </select>
                {fieldErrors.eventId && (
                  <p className="mt-1 text-xs text-red-600">
                    {fieldErrors.eventId}
                  </p>
                )}
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <InputField
                label="Full name *"
                value={form.participantName}
                onChange={set('participantName')}
                error={fieldErrors.participantName}
                autoComplete="name"
              />

              <InputField
                label="Email *"
                type="email"
                value={form.participantEmail}
                onChange={set('participantEmail')}
                error={fieldErrors.participantEmail}
                autoComplete="email"
              />

              <InputField
                label="Mobile number *"
                type="tel"
                value={form.participantPhone}
                onChange={set('participantPhone')}
                error={fieldErrors.participantPhone}
                autoComplete="tel"
              />

              <div>
                <label className={labelClass}>Joining as</label>
                <select
                  className={inputClass}
                  value={form.participationRole}
                  onChange={set('participationRole')}
                >
                  <option>Participant</option>
                  <option>Volunteer</option>
                  <option>Organization</option>
                </select>
              </div>
            </div>

            <InputField
              label="Number of people *"
              type="number"
              min="1"
              max="20"
              value={form.participantCount}
              onChange={set('participantCount')}
              error={fieldErrors.participantCount}
            />
          </div>

          {/* STEP 1: EVENT DETAILS, NOTES & TERMS */}
          <div hidden={step !== 1} className="space-y-4">
            {selectedEvent && (
              <div className="rounded-xl border border-gray-100 bg-gray-50 p-4 text-xs text-gray-600 space-y-1">
                <p><strong className="text-gray-800">Event:</strong> {selectedEvent.title}</p>
                <p><strong className="text-gray-800">Date:</strong> {selectedEvent.startDate} {selectedEvent.endDate ? `to ${selectedEvent.endDate}` : ''}</p>
                {selectedEvent.venue && <p><strong className="text-gray-800">Venue:</strong> {selectedEvent.venue}, {selectedEvent.city}</p>}
                <p className="mt-2 text-sm font-semibold text-gray-900">
                  Total participants: {form.participantCount}
                </p>
              </div>
            )}

            <div>
              <label className={labelClass}>Additional note</label>
              <textarea
                className={inputClass}
                rows="3"
                maxLength="2000"
                value={form.customerNote}
                onChange={set('customerNote')}
                placeholder="Any additional information"
              />
            </div>

            <div className="pt-2">
              <label className="flex items-start gap-2 text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.termsAccepted}
                  onChange={set('termsAccepted')}
                  className="mt-1"
                />
                <span>
                  I agree to the{' '}
                  <Link
                    to="/page/terms"
                    target="_blank"
                    className="text-primary underline"
                  >
                    Terms and Conditions
                  </Link>
                </span>
              </label>

              {fieldErrors.termsAccepted && (
                <p className="mt-1 text-xs text-red-600">
                  {fieldErrors.termsAccepted}
                </p>
              )}
            </div>
          </div>

          {/* STEP 2: SUMMARY & PAYMENT */}
          <div hidden={step !== 2} className="space-y-4">
            {selectedEvent && (
              <div className="rounded-xl border p-4">
                <div className="flex justify-between text-sm">
                  <span>Registration fee ({money(selectedEvent.fee)} × {form.participantCount})</span>
                  <strong>{money(total)}</strong>
                </div>

                {walletAmountToUse > 0 && (
                  <div className="mt-2 flex justify-between text-sm text-green-700 font-medium">
                    <span>Wallet balance deduction</span>
                    <strong>-{money(walletAmountToUse)}</strong>
                  </div>
                )}

                <div className="mt-2 flex justify-between border-t border-gray-200 pt-2 text-base font-bold text-gray-900">
                  <span>Payable amount</span>
                  <span className="text-primary">{money(amountDue)}</span>
                </div>

                {total > 0 && (
                  <div className="mt-5 space-y-4">
                    {user && (
                      <div
                        className={`rounded-2xl border p-4 transition ${
                          form.useWallet
                            ? 'border-primary bg-pink-50/40 ring-1 ring-primary'
                            : 'border-gray-200 bg-white hover:border-gray-300'
                        }`}
                      >
                        <label
                          className={`flex items-start gap-3 ${
                            walletBalance > 0 && !walletLoading
                              ? 'cursor-pointer'
                              : 'cursor-not-allowed opacity-75'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={form.useWallet}
                            disabled={walletLoading || walletBalance <= 0}
                            onChange={e => {
                              const checked = e.target.checked
                              setForm(prev => ({...prev, useWallet: checked}))
                              setFieldErrors(prev => ({...prev, useWallet: ''}))
                            }}
                            className="mt-1 h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary accent-primary"
                          />
                          <div className="flex-1 min-w-0">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-sm font-semibold text-gray-900">
                                Use LuviaB Wallet
                              </span>
                              <span className="text-sm font-bold text-gray-900">
                                Available: {money(walletBalance)}
                              </span>
                            </div>
                            <p className="mt-1 text-xs text-gray-500 leading-relaxed">
                              {walletLoading
                                ? 'Checking your wallet balance...'
                                : walletBalance <= 0
                                  ? 'Zero balance in wallet.'
                                  : form.useWallet
                                    ? walletAmountToUse >= total
                                      ? 'Fully covered using your wallet balance'
                                      : `${money(walletAmountToUse)} applied from wallet. Remaining ${money(amountDue)} to be paid online.`
                                    : `Apply up to ${money(Math.min(walletBalance, total))} from your wallet balance`}
                            </p>
                          </div>
                        </label>
                        {fieldErrors.useWallet && (
                          <p className="mt-1 text-xs text-red-600">{fieldErrors.useWallet}</p>
                        )}
                      </div>
                    )}

                    {walletError && (
                      <p className="text-xs text-amber-700">
                        {walletError}. You can still pay online.
                      </p>
                    )}

                    {amountDue > 0 ? (
                      <div>
                        <h3 className="mb-2 text-sm font-semibold text-gray-900">
                          {walletAmountToUse > 0 ? `Pay remaining ${money(amountDue)} via:` : 'Payment method'}
                        </h3>
                        <div className="rounded-2xl border border-primary bg-pink-50/40 p-4 ring-1 ring-primary flex items-start gap-3">
                          <input
                            type="radio"
                            name="eventPaymentMethod"
                            checked={true}
                            readOnly
                            className="mt-1 accent-primary"
                          />
                          <div className="flex-1 min-w-0">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-sm font-semibold text-gray-900">Pay Online</span>
                              <span className="text-xs font-semibold text-gray-500">
                                Cards, UPI, Netbanking & Wallets
                              </span>
                            </div>
                            <p className="mt-1 text-xs text-gray-500">
                              Instant, secure online checkout via Razorpay
                            </p>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="rounded-2xl border border-green-200 bg-green-50/60 p-4 text-xs font-medium text-green-800">
                        Your registration fee is fully covered by your wallet balance!
                      </div>
                    )}
                  </div>
                )}

                {total === 0 && (
                  <p className="mt-2 text-sm text-green-700">
                    This event is free to join. No payment required.
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Stepper buttons */}
          <div className="flex items-center justify-between gap-3 pt-4">
            {step > 0 ? (
              <Btn type="button" variant="s" onClick={handleBack} disabled={busy}>
                Back
              </Btn>
            ) : <div />}

            <Btn
              type="submit"
              disabled={busy || !selectedEvent}
              className="px-6 py-2.5"
            >
              {step < 2
                ? 'Next'
                : busy
                  ? 'Processing...'
                  : total === 0
                    ? 'Confirm Free Registration'
                    : amountDue === 0
                      ? 'Confirm Registration'
                      : `Pay ${money(amountDue)} and Register`}
            </Btn>
          </div>
        </form>
        )}
      </Card>
    </div>
  )
}
