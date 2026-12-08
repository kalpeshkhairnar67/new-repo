import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Btn, Card, Field } from '../../components/ui'
import { clean, rules } from '../../validate'
import {
  resendBusinessCodeApi,
  startBusinessApi,
  uploadBusinessDocsApi,
  verifyBusinessApi,
} from '../../services/businessService'

const STEPS = [
  'Business details',
  'Upload documents',
  'Email verification',
  'Admin verification',
  'Fund wallet',
  'Account active',
]

const FIELD = {
  name: 'name',
  email: 'email',
  phone: 'phone',
  password: 'pw',
  businessName: 'biz',
  businessType: 'type',
  registrationNo: 'reg',
  country: 'country',
  state: 'state',
  city: 'city',
  address: 'address',
  gstin: 'gstin',
}

function RegistrationTimeline({ currentStep = 0 }) {
  return (
    <div className="w-full overflow-x-auto px-1 py-3">
      <div className="relative grid min-w-[650px] grid-cols-6">
        <div className="absolute left-[8.3%] right-[8.3%] top-3 h-[2px] bg-[#EAE2EF]" />

        <div
          className="absolute left-[8.3%] top-3 h-[2px] bg-[#B5245F] transition-all duration-500"
          style={{
            width: `${(currentStep / 5) * 83.4}%`,
          }}
        />

        {STEPS.map((step, index) => {
          const active = index === currentStep
          const completed = index < currentStep

          return (
            <div
              key={step}
              className="relative z-10 flex flex-col items-center text-center"
            >
              <div
                className={`flex h-6 w-6 items-center justify-center rounded-full transition-all ${active
                  ? 'border-2 border-[#B5245F] bg-[#B5245F] ring-4 ring-[#FCE7F0]'
                  : completed
                    ? 'border-2 border-[#B5245F] bg-[#B5245F]'
                    : 'border-2 border-[#EAE2EF] bg-[#F3EFF7]'
                  }`}
              >
                {completed && (
                  <span className="text-xs font-bold text-white">✓</span>
                )}
              </div>

              <span
                className={`mt-3 max-w-24 px-1 text-xs font-medium sm:text-sm ${active || completed ? 'text-[#B5245F]' : 'text-gray-500'
                  }`}
              >
                {index + 1}. {step}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export function BusinessRegistration() {
  const [f, setF] = useState({
    name: '',
    email: '',
    phone: '',
    biz: '',
    type: 'Salon',
    gstin: '',
    reg: '',
    country: 'India',
    state: '',
    city: '',
    address: '',
    idProofType: 'Aadhaar Card',
    pw: '',
    cpw: '',
  })

  const [files, setFiles] = useState({
    trade: null,
    reg: null,
    id: null,
  })

  const [currentStep, setCurrentStep] = useState(0)
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [token, setToken] = useState('')
  const [verification, setVerification] = useState(null)
  const [code, setCode] = useState('')
  const [emailVerified, setEmailVerified] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [applicationId, setApplicationId] = useState('')

  const set = key => e => {
    const value = e.target.value

    setF(old => ({ ...old, [key]: value }))
    setErrors(old => ({ ...old, [key]: '' }))
    setMessage('')
  }

  const pick = key => e => {
    const file = e.target.files?.[0] || null

    setFiles(old => ({ ...old, [key]: file }))
    setErrors(old => ({ ...old, [key]: '', [`${key}File`]: '' }))
    setMessage('')
  }

  const validateGstin = value => {
    if (!value.trim()) return ''

    return /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(
      value.trim().toUpperCase()
    )
      ? ''
      : 'Enter a valid GSTIN'
  }

  const validateDetails = () => {
    const fieldErrors = clean({
      name: rules.name(f.name, 'Owner / authorised person'),
      email: rules.email(f.email),
      phone: rules.phone(f.phone),
      biz: rules.text(f.biz, 2, 'Business name'),
      type: f.type ? '' : 'Select a business type',
      gstin: validateGstin(f.gstin),
      country: rules.name(f.country, 'Country'),
      state: rules.name(f.state, 'State'),
      city: rules.name(f.city, 'City'),
      address: rules.text(f.address, 10, 'Business address'),
      pw: rules.password(f.pw),
      cpw: rules.confirm(f.cpw, f.pw),
    })

    setErrors(fieldErrors)
    return !Object.values(fieldErrors).some(Boolean)
  }

  const validateDocuments = () => {
    const fieldErrors = clean({
      reg: rules.regno(f.reg),
      trade: rules.file(files.trade),
      id: rules.file(files.id),
    })

    if (files.reg) {
      const registrationFileError = rules.file(files.reg)

      if (registrationFileError) {
        fieldErrors.regFile = registrationFileError
      }
    }

    setErrors(fieldErrors)
    return !Object.values(fieldErrors).some(Boolean)
  }

  const goToDocuments = e => {
    e.preventDefault()
    setMessage('')

    if (!validateDetails()) return

    setCurrentStep(1)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const goToVerification = async e => {
    e.preventDefault()

    if (busy || verification || submitted) return

    if (!validateDocuments()) return

    setBusy(true)
    setMessage('')

    try {
      let applicationToken = token

      // Send business details and upload documents to receive the OTP
      if (!applicationToken) {
        const payload = {
          name: f.name.trim(),
          email: f.email.trim(),
          phone: f.phone.trim(),
          pw: f.pw,
          biz: f.biz.trim(),
          type: f.type,
          reg: f.reg.trim(),
          country: f.country.trim(),
          state: f.state.trim(),
          city: f.city.trim(),
          address: f.address.trim(),
          gstin: f.gstin.trim().toUpperCase(),
          idProofType: f.idProofType,
        }

        const response = await startBusinessApi(payload)

        if (!response?.applicationToken) {
          throw new Error(
            'Could not initiate registration. Please try again.'
          )
        }

        applicationToken = response.applicationToken
        setToken(applicationToken)
      }

      // Upload documents to receive email OTP
      const uploadResponse = await uploadBusinessDocsApi(
        applicationToken,
        files
      )

      setVerification(uploadResponse)
      setCurrentStep(2)
      setCode('')
      setErrors({})
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (error) {
      showError(error)
    } finally {
      setBusy(false)
    }
  }

  const resend = async () => {
    if (!token || busy) return

    setBusy(true)
    setMessage('')

    try {
      setVerification(await resendBusinessCodeApi(token))
      setCode('')
      setErrors(old => ({ ...old, code: '' }))
    } catch (error) {
      setMessage(error.message || 'Could not resend verification code')
    } finally {
      setBusy(false)
    }
  }
  const showError = error => {
    console.error('Business registration API error:', error);

    const fieldErrors = {};

    Object.entries(error?.errors || {}).forEach(([key, value]) => {
      fieldErrors[FIELD[key] || key] = value;
    });

    setErrors(fieldErrors);

    setMessage(
      error?.message ||
      'Something went wrong. Please try again.'
    );
  };
    const [verifyingOtp, setVerifyingOtp] = useState(false)

    const verifyOtpOnly = async e => {
      e?.preventDefault?.()

      if (!/^\d{6}$/.test(code.trim())) {
        setErrors(old => ({
          ...old,
          code: 'Enter the 6-digit verification code',
        }))
        return
      }

      setVerifyingOtp(true)
      setMessage('')

      try {
        const result = await verifyBusinessApi(token, code.trim())

        const returnedId =
          result?.applicationId ??
          result?.id ??
          result?.data?.applicationId ??
          result?.data?.id

        if (returnedId !== undefined && returnedId !== null) {
          setApplicationId(String(returnedId))
        }

        setEmailVerified(true)
        setErrors(old => ({ ...old, code: '' }))
      } catch (error) {
        showError(error)
      } finally {
        setVerifyingOtp(false)
      }
    }

    const finalSubmit = e => {
      e.preventDefault()
      if (!emailVerified) return

      setSubmitted(true)
      setCurrentStep(3)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }

    // No restoreApplication on token: no draft token restore needed
    useEffect(() => {
      // If user is already logged in, we could redirect or handle accordingly
    }, [])

    const fld = (label, key, props = {}) => (
      <Field
        label={label}
        value={f[key] || ''}
        onChange={set(key)}
        error={errors[key]}
        {...props}
      />
    )

    const fileField = (
      label,
      key,
      required = false,
      description = ''
    ) => (
      <div className="rounded-xl border border-dashed border-[#D8C5E8] bg-[#FCFAFE] p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-gray-900">
              {label}{required ? ' *' : ''}
            </p>

            {description && (
              <p className="mt-1 text-xs text-gray-500">{description}</p>
            )}

            {files[key] && (
              <p className="mt-2 text-xs font-medium text-green-700">
                {files[key].name}
              </p>
            )}
          </div>

          <input
            type="file"
            accept=".pdf,.jpg,.jpeg,.png"
            onChange={pick(key)}
            className="max-w-full text-sm text-gray-600 file:mr-3 file:rounded-lg file:border-0 file:bg-[#FCEAF2] file:px-3 file:py-2 file:text-sm file:font-medium file:text-[#B5245F] hover:file:bg-[#F8DCE9]"
          />
        </div>

        {(errors[key] || errors[`${key}File`]) && (
          <p className="mt-2 text-xs text-red-600">
            {errors[key] || errors[`${key}File`]}
          </p>
        )}
      </div>
    )

    const nextSteps = [
      {
        title: 'Business details',
        description: 'Provide your business and authorised person information.',
      },
      {
        title: 'Upload documents',
        description: 'Submit the required business and identity documents.',
      },
      {
        title: 'Email verification',
        description: 'Verify that you own the registered email address.',
      },
      {
        title: 'Admin verification',
        description: 'Our team reviews your business information and documents.',
      },
      {
        title: 'Registration funding',
        description: 'After approval, complete the required ₹1,000 funding.',
      },
      {
        title: 'Account activation',
        description: 'Your merchant account is activated after payment verification.',
      },
    ]

    // APPLICATION SUBMITTED: EMAIL VERIFIED, WAITING FOR ADMIN REVIEW
    if (submitted) {
      return (
        <div className="mx-auto max-w-4xl px-4 py-10">
          <Card className="p-6 sm:p-8">
            <RegistrationTimeline currentStep={3} />

            <div className="py-8 text-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-green-100 text-3xl text-green-700">
                &#10003;
              </div>

              <h1 className="text-2xl font-semibold text-gray-900">
                Application submitted successfully
              </h1>

              <p className="mt-3 text-sm text-gray-600">
                Thank you, {f.name}. Your email has been verified and your
                business application is now awaiting admin verification.
              </p>

              <div className="mx-auto mt-6 max-w-xl rounded-xl border border-[#E9E1EF] bg-[#FCFAFE] p-5 text-left">
                <h2 className="font-semibold text-gray-900">
                  Application status
                </h2>

                {applicationId && (
                  <div className="mt-4 flex items-center justify-between gap-3 border-b border-gray-200 pb-3">
                    <span className="text-sm text-gray-600">Application ID</span>
                    <strong className="break-all text-sm text-gray-900">
                      {applicationId}
                    </strong>
                  </div>
                )}

                <div className="mt-4 space-y-3 text-sm">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-gray-600">Email verification</span>
                    <span className="font-semibold text-green-700">Verified</span>
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <span className="text-gray-600">Business verification</span>
                    <span className="font-semibold text-amber-700">
                      Pending admin review
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <span className="text-gray-600">Registration funding</span>
                    <span className="font-semibold text-gray-500">
                      Not yet available
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <span className="text-gray-600">Merchant account</span>
                    <span className="font-semibold text-gray-500">
                      Not activated
                    </span>
                  </div>
                </div>
              </div>

              <div className="mx-auto mt-6 max-w-xl rounded-xl bg-gray-50 p-5 text-left">
                <h2 className="font-semibold text-gray-900">
                  What happens next?
                </h2>

                <ol className="mt-4 space-y-4 text-sm text-gray-600">
                  <li>
                    <strong>1. Admin verification</strong>
                    <p>
                      Our team will review your business details and documents.
                    </p>
                  </li>

                  <li>
                    <strong>2. Registration funding</strong>
                    <p>
                      After approval, log in and complete the required ₹1,000
                      funding.
                    </p>
                  </li>

                  <li>
                    <strong>3. Account activation</strong>
                    <p>
                      Your merchant account will be activated after payment
                      verification.
                    </p>
                  </li>
                </ol>
              </div>

              <p className="mt-5 text-sm text-gray-500">
                Application updates will be sent to{' '}
                <strong>{f.email}</strong>.
              </p>

              <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
                <Btn to="/login">Log in to your account</Btn>
                <Btn to="/" variant="outline">Back to home</Btn>
              </div>

              <p className="mt-4 text-xs text-gray-500">
                Your account will remain pending until admin approval and
                successful registration funding. Logging in does not activate
                merchant access.
              </p>
            </div>
          </Card>
        </div>
      )
    }

    // MAIN REGISTRATION PAGE
    return (
      <div className="mx-auto max-w-7xl px-4 py-8 sm:py-10">
        <div className="mb-6">
          <p className="mb-2 text-sm text-gray-500">
            <Link to="/" className="hover:text-primary">
              Home
            </Link>
            {' / '}
            Business registration
          </p>

          <h1 className="text-3xl font-semibold text-gray-900">
            Business registration
          </h1>

          <p className="mt-2 text-sm text-gray-500">
            For salons, retailers and distributors. Individual shopper?{' '}
            <Link
              to="/register"
              className="font-semibold text-primary hover:underline"
            >
              Create a personal account
            </Link>.
          </p>
        </div>

        <div className="mb-6 rounded-2xl border border-[#E9E1EF] bg-white p-5 shadow-sm">
          <RegistrationTimeline currentStep={currentStep} />
        </div>

        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_365px]">
          <div className="space-y-6">
            {message && (
              <p
                role="alert"
                className="rounded-lg bg-red-50 p-3 text-sm text-red-600"
              >
                {message}
              </p>
            )}

            {/* STEP 1: BUSINESS DETAILS */}
            {currentStep === 0 && (
              <form onSubmit={goToDocuments} noValidate>
                <Card className="p-5 sm:p-6">
                  <div className="mb-5 flex items-center gap-3">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-sm font-semibold text-white">
                      1
                    </span>
                    <div>
                      <h2 className="text-lg font-semibold text-gray-900">
                        Business details
                      </h2>
                      <p className="text-sm text-gray-500">
                        Enter your business and account information.
                      </p>
                    </div>
                  </div>

                  <div className="grid gap-x-4 gap-y-4 sm:grid-cols-2">
                    {fld('Business name *', 'biz', {
                      placeholder: 'Enter your business name',
                    })}

                    <Field
                      label="Business type *"
                      as="select"
                      value={f.type}
                      onChange={set('type')}
                      error={errors.type}
                    >
                      <option value="Salon">Salon</option>
                      <option value="Retailer">Retailer</option>
                      <option value="Distributor">Distributor</option>
                      <option value="Other">Other</option>
                    </Field>

                    {fld('Owner / authorised person *', 'name', {
                      placeholder: 'Full name',
                      autoComplete: 'name',
                    })}

                    {fld('Mobile number *', 'phone', {
                      placeholder: '+91 98765 43210',
                      inputMode: 'tel',
                      maxLength: 14,
                    })}

                    {fld('Business email *', 'email', {
                      type: 'email',
                      placeholder: 'hello@yourbusiness.com',
                      autoComplete: 'email',
                    })}

                    {fld('GSTIN (optional)', 'gstin', {
                      placeholder: '15-character GSTIN',
                      maxLength: 15,
                      onChange: e => {
                        setF(old => ({
                          ...old,
                          gstin: e.target.value.toUpperCase(),
                        }))
                        setErrors(old => ({ ...old, gstin: '' }))
                        setMessage('')
                      },
                    })}

                    <div className="sm:col-span-2">
                      {fld('Business address *', 'address', {
                        as: 'textarea',
                        rows: 3,
                        placeholder: 'Shop / building, street, area',
                      })}
                    </div>

                    {fld('City *', 'city', {
                      placeholder: 'Enter city',
                      autoComplete: 'address-level2',
                    })}

                    {fld('State *', 'state', {
                      placeholder: 'Enter state',
                      autoComplete: 'address-level1',
                      maxLength: 100,
                    })}

                    {fld('Country *', 'country', {
                      readOnly: true,
                    })}
                  </div>

                  <div className="mt-8 border-t border-gray-100 pt-6">
                    <h3 className="mb-4 text-base font-semibold text-gray-900">
                      Create login
                    </h3>

                    <p className="mb-4 text-sm text-gray-500">
                      Use these credentials to log in to LuviaB and track your
                      business application.
                    </p>

                    <div className="grid gap-x-4 gap-y-4 sm:grid-cols-2">
                      {fld('Password *', 'pw', {
                        type: 'password',
                        autoComplete: 'new-password',
                      })}

                      {fld('Confirm password *', 'cpw', {
                        type: 'password',
                        autoComplete: 'new-password',
                      })}
                    </div>

                    <p className="mt-3 text-xs text-gray-500">
                      Password must contain at least 8 characters, including
                      a letter and a number.
                    </p>
                  </div>

                  <div className="mt-6 flex flex-col justify-between gap-4 border-t border-gray-100 pt-5 sm:flex-row sm:items-center">
                    <p className="text-xs text-gray-500">
                      You will upload your business documents in the next step.
                    </p>

                    <Btn type="submit">
                      Next
                    </Btn>
                  </div>
                </Card>
              </form>
            )}

            {/* STEP 2: DOCUMENT UPLOAD */}
            {currentStep === 1 && (
              <form onSubmit={goToVerification} noValidate>
                <Card className="p-5 sm:p-6">
                  <div className="mb-5 flex items-center gap-3">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-sm font-semibold text-white">
                      2
                    </span>
                    <div>
                      <h2 className="text-lg font-semibold text-gray-900">
                        Upload business documents
                      </h2>
                      <p className="text-sm text-gray-500">
                        Upload clear copies for admin verification.
                      </p>
                    </div>
                  </div>

                  <div className="space-y-4">
                    {fld('Business registration number *', 'reg', {
                      placeholder: 'e.g. UDYAM-MH-26-0012345',
                    })}

                    {fileField(
                      'Registration certificate',
                      'reg',
                      false,
                      'Optional · PDF, JPG or PNG · Maximum 5 MB'
                    )}

                    {fileField(
                      'Trade licence',
                      'trade',
                      true,
                      'Valid municipal / shop licence · PDF, JPG or PNG · Maximum 5 MB'
                    )}

                    <Field
                      label="ID proof type *"
                      as="select"
                      value={f.idProofType}
                      onChange={set('idProofType')}
                    >
                      <option value="Aadhaar Card">Aadhaar Card</option>
                      <option value="PAN Card">PAN Card</option>
                      <option value="Passport">Passport</option>
                      <option value="Driving Licence">Driving Licence</option>
                    </Field>

                    {fileField(
                      'ID proof of authorised person',
                      'id',
                      true,
                      'Clear photo, all corners visible · PDF, JPG or PNG · Maximum 5 MB'
                    )}
                  </div>

                  <p className="mt-4 text-xs text-gray-500">
                    Please ensure that all document details are readable.
                    You can submit updated documents later if the admin requests
                    corrections.
                  </p>

                  <div className="mt-6 flex flex-col justify-between gap-4 border-t border-gray-100 pt-5 sm:flex-row sm:items-center">
                    <button
                      type="button"
                      onClick={() => {
                        setCurrentStep(0)
                        setMessage('')
                        window.scrollTo({ top: 0, behavior: 'smooth' })
                      }}
                      className="text-sm font-semibold text-primary hover:underline"
                    >
                      Back to business details
                    </button>

                    <Btn type="submit" disabled={busy}>
                      {busy ? 'Uploading & Sending Code...' : 'Next'}
                    </Btn>
                  </div>
                </Card>
              </form>
            )}

            {/* STEP 3: EMAIL VERIFICATION */}
            {currentStep === 2 && verification && (
              <Card className="p-5 sm:p-6">
                <div className="mb-5 flex items-center gap-3">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-sm font-semibold text-white">
                    3
                  </span>
                  <div>
                    <h2 className="text-lg font-semibold text-gray-900">
                      Verify your email address
                    </h2>
                    <p className="text-sm text-gray-500">
                      Confirm that you own the email address used for registration.
                    </p>
                  </div>
                </div>

                <p className="text-sm text-gray-600">
                  We sent a six-digit verification code to{' '}
                  <strong>{verification.email || f.email}</strong>. Check your inbox and spam folder.
                </p>

                {verification.demoCode && (
                  <p className="mt-2 text-xs text-gray-500">
                    Demo code: {verification.demoCode}
                  </p>
                )}

                    <form onSubmit={finalSubmit} noValidate>
                      <div className="mt-5 max-w-md">
                        <div className="flex items-end gap-3">
                          <div className="flex-1">
                            <Field
                              label="Verification code *"
                              inputMode="numeric"
                              maxLength={6}
                              autoComplete="one-time-code"
                              disabled={emailVerified}
                              value={code}
                              onChange={e => {
                                setCode(
                                  e.target.value.replace(/\D/g, '').slice(0, 6)
                                )
                                setErrors(old => ({ ...old, code: '' }))
                              }}
                              error={errors.code}
                            />
                          </div>

                          <button
                            type="button"
                            onClick={verifyOtpOnly}
                            disabled={emailVerified || verifyingOtp || code.trim().length !== 6}
                            className={`mb-[2px] h-[46px] rounded-lg px-4 text-sm font-semibold transition-all ${emailVerified
                                ? 'border border-[#F5D7E5] bg-[#FDF2F7] text-[#B5245F] opacity-90 cursor-default'
                                : 'bg-[#B5245F] text-white hover:bg-[#941B4C] disabled:cursor-not-allowed disabled:opacity-50'
                              }`}
                          >
                            {emailVerified ? 'Verified' : verifyingOtp ? 'Checking...' : 'Verify'}
                          </button>
                        </div>
                      </div>

                        {!emailVerified && (
                          <button
                            type="button"
                            onClick={resend}
                            disabled={busy || verifyingOtp}
                            className="mt-3 text-sm font-medium text-primary underline disabled:opacity-60"
                          >
                            Resend code
                          </button>
                        )}

                        <div className="mt-6 border-t border-gray-100 pt-5">
                          <Btn
                            type="submit"
                            disabled={!emailVerified || busy}
                          >
                            Submit Application
                          </Btn>
                        </div>
                    </form>
                  </Card>
          )}
                </div>

                {/* RIGHT SIDE INFORMATION */}
                <aside className="space-y-5 lg:sticky lg:top-24">
                  <Card className="p-5">
                    <h2 className="text-lg font-semibold text-gray-900">
                      Registration process
                    </h2>

                    <div className="mt-5 space-y-5">
                      {nextSteps.map((item, index) => (
                        <div key={item.title} className="relative flex gap-3">
                          <div className="flex flex-col items-center">
                            <span
                              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 ${index < currentStep
                                ? 'border-[#B5245F] bg-[#B5245F]'
                                : index === currentStep
                                  ? 'border-[#F5D7E5] bg-[#B5245F] ring-4 ring-[#FCE7F0]'
                                  : 'border-[#E9E1EF] bg-[#F3EFF7]'
                                }`}
                            >
                              {index < currentStep && (
                                <span className="text-xs font-bold text-white">✓</span>
                              )}
                            </span>

                            {index !== nextSteps.length - 1 && (
                              <span className="mt-1 min-h-8 w-px flex-1 bg-[#E9E1EF]" />
                            )}
                          </div>

                          <div className="pb-2">
                            <h3 className="text-sm font-semibold text-gray-900">
                              {item.title}
                            </h3>
                            <p className="mt-1 text-sm leading-6 text-gray-500">
                              {item.description}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </Card>

                  <Card className="border border-[#F5DDA8] bg-[#FFF8E8] p-5">
                    <h3 className="text-sm font-semibold text-[#80520A]">
                      Important information
                    </h3>

                    <p className="mt-2 text-sm leading-6 text-[#80520A]">
                      Email verification does not mean your business is approved.
                      Your merchant account remains pending until admin approval
                      and successful verification of the required registration funding.
                    </p>
                  </Card>

                  <p className="px-1 text-xs leading-5 text-gray-500">
                    Already have a LuviaB account?{' '}
                    <Link
                      to="/login"
                      className="font-semibold text-primary hover:underline"
                    >
                      Log in
                    </Link>{' '}
                    using your existing account.
                  </p>
                </aside>
              </div>
    </div>
          )
}
