import {Btn, Card, Field, Stepper} from '../../components/ui'
import {Link, useNavigate, useLocation, useSearchParams} from 'react-router-dom'
import {clean, rules} from '../../validate'
import {
  getCompetitionsApi,
  createCompetitionRegistrationApi,
  verifyCompetitionPaymentApi,
  failCompetitionPaymentApi,
} from '../../services/competitionService'
import {getWalletApi} from '../../services/walletService'
import {openRazorpayCheckout} from '../../utils/razorpayCheckout'
import {rs} from '../../utils/format'
import {useAuth} from '../../auth'
import {useEffect, useMemo, useState} from 'react'
import {hasRegisteredForCompetition} from '../../competitionRegistrations'

const inputClass =
  'w-full rounded-xl border border-gray-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-primary'

const labelClass = 'mb-1.5 block text-sm font-medium text-gray-700'

export function CompetitionRegister() {
  const {addReg, user, regs} = useAuth()
  const go = useNavigate()
  const location = useLocation()
  const [sp, setSp] = useSearchParams()
  const compParam = sp.get('c') || ''

  const [comps, setComps] = useState([])
  const [s, setS] = useState(0)
  const [busy, setBusy] = useState(false)
  const [paymentError, setPaymentError] = useState('')

  // Wallet state
  const [walletBalance, setWalletBalance] = useState(0)
  const [walletLoading, setWalletLoading] = useState(false)
  const [walletError, setWalletError] = useState('')

  const [f, setF] = useState({
    type: 'Individual',
    comp: compParam,
    name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    terms: false,
    paymentMethod: 'RAZORPAY',
    useWallet: false,
  })
  const [er, setEr] = useState({})
  const [res, setRes] = useState(null)
  const [completedThisVisit, setCompletedThisVisit] = useState(false)

  // Redirect to login if user is not authenticated
  useEffect(() => {
    if (!user) {
      go(`/login?next=${encodeURIComponent(location.pathname + location.search)}`, {replace: true})
    }
  }, [user, go, location])

  // Sync comp if search params change or load
  useEffect(() => {
    const cId = sp.get('c')
    if (cId) {
      setF(prev => ({...prev, comp: String(cId)}))
    }
  }, [sp])

  // Sync user details into form once user is loaded
  useEffect(() => {
    if (user) {
      setF(prev => ({
        ...prev,
        name: prev.name || user.name || '',
        email: prev.email || user.email || '',
        phone: prev.phone || user.phone || '',
      }))
    }
  }, [user])

  useEffect(() => {
    let active = true
    getCompetitionsApi()
      .then(data => {
        if (active && Array.isArray(data) && data.length > 0) {
          setComps(data)
        }
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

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

  const c = comps.find(x => String(x.id) === String(f.comp))
  const total = Number(c?.fee || 0)

  // Auto-deduct max wallet balance if useWallet is checked
  const walletAmountToUse = f.useWallet && walletBalance > 0
    ? Math.min(walletBalance, total)
    : 0

  const amountDue = Math.max(total - walletAmountToUse, 0)
  const effectivePaymentMethod =
    total === 0
      ? 'FREE'
      : walletAmountToUse >= total
        ? 'WALLET'
        : walletAmountToUse > 0
          ? 'WALLET_RAZORPAY'
          : 'RAZORPAY'

  const alreadyRegistered = hasRegisteredForCompetition(regs, user, c)

  const set = k => e => {
    setF({...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value})
    if (er[k]) setEr({...er, [k]: ''})
    setPaymentError('')
  }

  const v = [
    () =>
      clean({
        name: rules.name(f.name, 'Full name'),
        email: rules.email(f.email),
        phone: rules.phone(f.phone),
        inst: f.type === 'Institute' ? rules.text(f.inst, 3, 'Institute name') : '',
      }),
    () =>
      clean({
        comp: f.comp ? '' : 'Please select a competition',
        terms: f.terms ? '' : 'You must accept the terms and conditions',
      }),
    () => {
      const errors = {}
      if (f.useWallet && walletBalance <= 0) {
        errors.useWallet = 'Zero balance available in wallet'
      }
      return errors
    },
  ]

  const blur = k => () => {
    const r = v[s]()
    setEr(x => ({...x, [k]: r[k] || ''}))
  }

  const next = () => {
    const r = v[s]()
    setEr(r)
    if (Object.keys(r).length) return
    setS(s + 1)
  }

  const submitPayment = async () => {
    const r = v[2]()
    setEr(r)
    if (Object.keys(r).length) return

    try {
      setBusy(true)
      setPaymentError('')

      const request = {
        competitionId: Number(c.id),
        applicantName: f.name.trim(),
        email: f.email.trim(),
        phone: f.phone.trim(),
        registrationType: f.type,
        instituteName: f.type === 'Institute' ? f.inst?.trim() : null,
        termsAccepted: Boolean(f.terms),
        paymentMethod: effectivePaymentMethod,
        walletAmount: effectivePaymentMethod === 'WALLET_RAZORPAY' ? walletAmountToUse : null,
      }

      const reg = await createCompetitionRegistrationApi(request)

      if (reg.razorpayOrderId && reg.razorpayAmount > 0) {
        try {
          const payment = await openRazorpayCheckout({
            key: reg.razorpayKeyId,
            orderId: reg.razorpayOrderId,
            amount: reg.razorpayAmount,
            name: 'LuviaB',
            description: `${c.name} registration`,
            prefill: {
              name: reg.applicantName,
              email: reg.email,
              contact: reg.phone,
            },
          })

          const verified = await verifyCompetitionPaymentApi(reg.registrationNo, {
            razorpayOrderId: payment.razorpay_order_id,
            razorpayPaymentId: payment.razorpay_payment_id,
            razorpaySignature: payment.razorpay_signature,
          })

          finishRegistration(verified, payment.razorpay_payment_id)
        } catch (paymentErr) {
          try {
            await failCompetitionPaymentApi(reg.registrationNo)
          } catch {}
          throw paymentErr
        }
      } else {
        finishRegistration(reg, null)
      }
    } catch (err) {
      setPaymentError(err.message || 'Could not complete registration payment')
    } finally {
      setBusy(false)
    }
  }

  const finishRegistration = (savedRegistration, paymentId) => {
    const amount = Number(savedRegistration.amount ?? c.fee)
    const no = savedRegistration.registrationNo
    const noPayment = amount === 0 || savedRegistration.paymentMethod === 'FREE'
    const method = savedRegistration.paymentMethod === 'WALLET'
      ? 'LuviaB Wallet'
      : savedRegistration.paymentMethod === 'WALLET_RAZORPAY'
        ? 'Wallet + Razorpay'
        : noPayment
          ? 'Free'
          : 'Razorpay'

    setRes({no, method, ref: paymentId, amount, noPayment})
    setCompletedThisVisit(true)
    addReg({
      no,
      type: 'Competition',
      competitionId: c.id,
      amount,
      regDate: new Date().toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }),
      ref: paymentId || '',
      name: c.name,
      applicant: f.name,
      phone: f.phone,
      email: f.email,
      date: c.formattedDate || c.date || c.eventDate || '',
      status: 'Confirmed',
    })
    setS(3)
  }

  if (!user) {
    return null
  }

  return (
    <div className="mx-auto max-w-xl px-4 py-10">
      <Card className="p-6">
        <h1 className="mb-4 text-xl font-semibold">Register for Competition</h1>
        {alreadyRegistered && !completedThisVisit ? (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-center">
            <h2 className="text-lg font-semibold text-amber-900">You have already registered for this competition.</h2>
            <p className="mt-2 text-sm text-amber-800">You can view your registration in your profile.</p>
            <div className="mt-4 flex justify-center gap-2">
              <Btn to="/account/registrations">My registrations</Btn>
              <Btn variant="s" to="/competitions">More competitions</Btn>
            </div>
          </div>
        ) : <>
        <Stepper steps={['Personal Info', 'Details', 'Payment', 'Confirmation']} cur={s} />

        {s === 0 && (
          <form
            noValidate
            onSubmit={e => {
              e.preventDefault()
              next()
            }}
          >
            <div className="mb-3 flex gap-5 text-sm">
              {['Individual', 'Institute'].map(t => (
                <label key={t}>
                  <input
                    type="radio"
                    checked={f.type === t}
                    onChange={() => setF({...f, type: t})}
                  />{' '}
                  {t}
                </label>
              ))}
            </div>
            <Field
              label="Full name *"
              value={f.name || ''}
              onChange={set('name')}
              onBlur={blur('name')}
              error={er.name}
            />
            <Field
              label="Email *"
              type="email"
              value={f.email || ''}
              onChange={set('email')}
              onBlur={blur('email')}
              error={er.email}
            />
            <Field
              label="Mobile number *"
              placeholder="98765 43210"
              inputMode="tel"
              maxLength={14}
              value={f.phone || ''}
              onChange={set('phone')}
              onBlur={blur('phone')}
              error={er.phone}
            />
            {f.type === 'Institute' && (
              <Field
                label="Institute name *"
                value={f.inst || ''}
                onChange={set('inst')}
                onBlur={blur('inst')}
                error={er.inst}
              />
            )}
            <div className="flex justify-end">
              <Btn type="submit">Next</Btn>
            </div>
          </form>
        )}

        {s === 1 && (
          <form
            noValidate
            onSubmit={e => {
              e.preventDefault()
              next()
            }}
          >
            {c ? (
              <div className="mb-4 rounded-xl border border-pink-200 bg-pink-50/70 p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-primary">Selected Competition</span>
                  <button
                    type="button"
                    onClick={() => {
                      setF(prev => ({...prev, comp: ''}))
                      setSp({})
                    }}
                    className="text-xs font-medium text-gray-500 underline hover:text-primary"
                  >
                    Change
                  </button>
                </div>
                <div className="mt-1 text-lg font-bold text-[#2a1245]">{c.name}</div>
                <div className="mt-1 text-xs text-gray-600">
                  {c.formattedDate || c.date || c.eventDate}{c.eventTime || c.time ? ` at ${c.eventTime || c.time}` : ''} &bull; {c.venue}
                </div>
                <div className="mt-2 text-sm font-semibold text-primary">
                  Registration Fee: {Number(c.fee) > 0 ? rs(c.fee) : 'Free'}
                </div>
              </div>
            ) : (
              <Field
                label="Competition *"
                as="select"
                value={String(f.comp || '')}
                onChange={set('comp')}
                error={er.comp}
              >
                <option value="">Select competition</option>
                {comps.map(x => (
                  <option key={x.id} value={String(x.id)}>
                    {x.name} — {Number(x.fee) > 0 ? rs(x.fee) : 'Free'}
                  </option>
                ))}
              </Field>
            )}
            <label className="text-sm">
              <input type="checkbox" checked={f.terms} onChange={set('terms')} /> I agree to the{' '}
              <Link to="/page/terms" target="_blank" className="text-primary underline">
                Terms and Conditions
              </Link>
            </label>
            {er.terms && <div className="mt-1 text-xs text-red-600">{er.terms}</div>}
            <div className="mt-4 flex justify-between">
              <Btn type="button" variant="s" onClick={() => setS(0)}>
                Back
              </Btn>
              <Btn type="submit">Proceed to Payment</Btn>
            </div>
          </form>
        )}

        {s === 2 && (
          <div className="space-y-4">
            <div className="rounded-xl border p-4">
              {/* Price & Deductions Breakdown */}
              <div className="rounded-2xl border border-gray-200 bg-gray-50/70 p-4 space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Registration fee ({c.name})</span>
                  <strong className="text-gray-900">{rs(total)}</strong>
                </div>

                {walletAmountToUse > 0 && (
                  <div className="flex justify-between text-sm text-green-700 font-medium">
                    <span>Wallet balance deduction</span>
                    <strong>-{rs(walletAmountToUse)}</strong>
                  </div>
                )}

                <div className="mt-2 flex justify-between border-t border-gray-200 pt-2 text-base font-bold text-gray-900">
                  <span>Payable amount</span>
                  <span className="text-primary">{rs(amountDue)}</span>
                </div>
              </div>

              {total > 0 && (
                <div className="mt-5 space-y-4">
                  {/* Wallet Option: Apply / Remove Wallet Balance */}
                  {user && (
                    <div
                      className={`rounded-2xl border p-4 transition ${
                        f.useWallet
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
                          checked={f.useWallet}
                          disabled={walletLoading || walletBalance <= 0}
                          onChange={e => {
                            const checked = e.target.checked
                            setF(prev => ({...prev, useWallet: checked}))
                            setEr(prev => ({...prev, useWallet: ''}))
                          }}
                          className="mt-1 h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary accent-primary"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-sm font-semibold text-gray-900">
                              Use LuviaB Wallet
                            </span>
                            <span className="text-sm font-bold text-gray-900">
                              Available: {rs(walletBalance)}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-gray-500 leading-relaxed">
                            {walletLoading
                              ? 'Checking your wallet balance...'
                              : walletBalance <= 0
                                ? 'Zero balance in wallet.'
                                : f.useWallet
                                  ? walletAmountToUse >= total
                                    ? 'Fully covered using your wallet balance'
                                    : `${rs(walletAmountToUse)} applied from wallet. Remaining ${rs(amountDue)} to be paid online.`
                                  : `Apply up to ${rs(Math.min(walletBalance, total))} from your wallet balance`}
                          </p>
                        </div>
                      </label>
                      {er.useWallet && (
                        <p className="mt-1 text-xs text-red-600">{er.useWallet}</p>
                      )}
                    </div>
                  )}

                  {walletError && (
                    <p className="text-xs text-amber-700">
                      {walletError}. You can still pay online.
                    </p>
                  )}

                  {/* Payment Method Details */}
                  {amountDue > 0 ? (
                    <div>
                      <h3 className="mb-2 text-sm font-semibold text-gray-900">
                        {walletAmountToUse > 0 ? `Pay remaining ${rs(amountDue)} via:` : 'Payment method'}
                      </h3>
                      <div className="rounded-2xl border border-primary bg-pink-50/40 p-4 ring-1 ring-primary flex items-start gap-3">
                        <input
                          type="radio"
                          name="compPaymentMethod"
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
                  This competition is free to join. No payment required.
                </p>
              )}
            </div>

            {paymentError && (
              <div className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
                {paymentError}
              </div>
            )}

            <div className="flex justify-between items-center pt-2">
              <Btn type="button" variant="s" onClick={() => setS(1)} disabled={busy}>
                Back
              </Btn>
              <Btn type="button" onClick={submitPayment} disabled={busy || !c} className="px-6 py-2.5">
                {busy
                  ? 'Processing...'
                  : total === 0
                    ? 'Confirm Free Registration'
                    : amountDue === 0
                      ? 'Confirm Registration'
                      : `Pay ${rs(amountDue)} and Register`}
              </Btn>
            </div>
          </div>
        )}

        {s === 3 && res && (
          <div className="text-center">
            <div className="mx-auto mb-2 flex h-14 w-14 items-center justify-center rounded-full bg-green-100 text-3xl text-green-600">
              &#10003;
            </div>
            <div className="text-xl font-semibold text-accent">
              {res.noPayment ? 'Registration submitted' : 'Payment received'}
            </div>
            <div className="mx-auto mt-4 max-w-sm rounded-lg border p-4 text-left text-sm space-y-2">
              <div className="flex justify-between">
                <span className="text-gray-500">Registration no</span>
                <b>{res.no}</b>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Competition</span>
                <b>{c.name}</b>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">{res.noPayment ? 'Amount' : 'Amount paid'}</span>
                <b>{rs(res.amount)}</b>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Payment</span>
                <b>{res.method}</b>
              </div>
              {!res.noPayment && res.ref && <div className="flex justify-between">
                <span className="text-gray-500">Payment ID</span>
                <b>{res.ref}</b>
              </div>}
            </div>
            <p className="mt-4 text-sm text-gray-600">
              {res.noPayment
                ? 'Your registration is awaiting admin review.'
                : 'Payment was verified and your registration is confirmed.'}
            </p>
            <div className="mt-5 flex justify-center gap-2">
              <Btn to="/account/registrations">My registrations</Btn>
              <Btn variant="s" to="/competitions">
                More competitions
              </Btn>
            </div>
          </div>
        )}
        </>}
      </Card>
    </div>
  )
}
