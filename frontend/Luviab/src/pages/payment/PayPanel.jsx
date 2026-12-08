import {Btn, Field} from '../../components/ui'
import {PAYEE as PAYEE0, UPI_ID as UPI0} from '../../config'
import QRCode from 'qrcode'
import {rs} from '../../utils/format'
import {rules} from '../../validate'
import {useAuth} from '../../auth'
import {useEffect, useState} from 'react'
const apps = [
  ['UPI', 'Any UPI app', 'bg-indigo-100 text-indigo-700'],
  ['Google Pay', 'Scan with Google Pay', 'bg-blue-100 text-blue-700'],
  ['PhonePe', 'Scan with PhonePe', 'bg-purple-100 text-purple-700'],
]

export function PayPanel({amount, note, onPaid, method}) {
  const {settings} = useAuth()
  const UPI_ID = (settings && settings.upi) || UPI0,
    PAYEE = (settings && settings.payee) || PAYEE0
  const [m0, setM] = useState('')
  const m = method || m0
  const [qr, setQr] = useState('')
  const [left, setLeft] = useState(300)
  const [nonce, setNonce] = useState(0)
  const [ref, setRef] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const upi = `upi://pay?pa=${UPI_ID}&pn=${encodeURIComponent(PAYEE)}&am=${amount}&cu=INR&tn=${encodeURIComponent(note)}`
  useEffect(() => {
    if (!m) return
    let alive = true
    QRCode.toDataURL(upi, {width: 260, margin: 1, color: {dark: '#1b1440', light: '#ffffff'}}).then(
      u => alive && setQr(u),
    )
    setLeft(300)
    const t = setInterval(() => setLeft(x => (x > 0 ? x - 1 : 0)), 1000)
    return () => {
      alive = false
      clearInterval(t)
    }
  }, [m, upi, nonce])
  const pay = () => {
    if (left === 0) return setErr('This QR has expired. Generate a new QR to pay.')
    const x = rules.upiref(ref)
    setErr(x)
    if (x) return
    let used = []
    try {
      used = JSON.parse(localStorage.getItem('lv_refs') || '[]')
    } catch (e) {}
    if (used.includes(ref.trim())) {
      setErr('This reference number has already been used for another payment')
      return
    }
    try {
      localStorage.setItem('lv_refs', JSON.stringify([...used, ref.trim()]))
    } catch (e) {}
    setBusy(true)
    setTimeout(() => onPaid({method: m, ref: ref.trim()}), 2500)
  }
  const mm = String(Math.floor(left / 60)).padStart(2, '0'),
    ss = String(left % 60).padStart(2, '0')
  return (
    <div>
      <div className={`mb-2 text-sm font-medium ${method ? 'hidden' : ''}`}>
        Choose payment method
      </div>
      <div className={`grid gap-2 sm:grid-cols-3 ${method ? 'hidden' : ''}`}>
        {apps.map(([n, d, c]) => (
          <button
            type="button"
            key={n}
            onClick={() => {
              setM(n)
              setErr('')
              setRef('')
            }}
            className={`rounded-xl border-2 p-3 text-left transition ${m === n ? 'border-primary bg-pink-50' : 'border-gray-200 hover:border-pink-300'}`}
          >
            <span className={`inline-block rounded px-2 py-0.5 text-xs font-bold ${c}`}>{n}</span>
            <div className="mt-1 text-xs text-gray-500">{d}</div>
          </button>
        ))}
      </div>
      {!m && (
        <p className="mt-3 text-sm text-gray-500">Select a payment method to see the QR code.</p>
      )}
      {m && (
        <>
          <div className="mt-4 rounded-xl border bg-gray-50 p-4 text-center">
            <div className="text-sm text-gray-600">
              Scan this QR with {m === 'UPI' ? 'any UPI app' : m} and pay
            </div>
            <div className="text-2xl font-bold text-primary">{rs(amount)}</div>
            {left > 0 ? (
              <img
                src={qr}
                alt="UPI payment QR code"
                className="mx-auto my-3 h-52 w-52 rounded-lg bg-white p-2 shadow"
              />
            ) : (
              <div className="mx-auto my-3 flex h-52 w-52 items-center justify-center rounded-lg border bg-white text-sm text-gray-500">
                QR expired
              </div>
            )}
            <div className="text-xs text-gray-500">
              Pay to <b>{UPI_ID}</b> ({PAYEE})
            </div>
            <div className="mt-1 text-xs text-gray-500">
              {left > 0 ? (
                `QR valid for ${mm}:${ss}`
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setErr('')
                    setNonce(n => n + 1)
                  }}
                  className="font-semibold text-primary underline"
                >
                  Generate new QR
                </button>
              )}
            </div>
            <a
              href={upi}
              className="mt-3 inline-block text-sm font-semibold text-primary underline sm:hidden"
            >
              Open {m === 'UPI' ? 'UPI app' : m} on this phone
            </a>
          </div>
          <div className="mt-4">
            <Field
              label="UPI reference / transaction ID (12 digits) *"
              inputMode="numeric"
              value={ref}
              onChange={e => {
                setRef(e.target.value.replace(/\D/g, '').slice(0, 12))
                setErr('')
              }}
              error={err}
            />
            <p className="-mt-2 mb-3 text-xs text-gray-500">
              After paying, enter the 12-digit reference number shown in your app.
            </p>
            <Btn type="button" onClick={pay} disabled={busy} className="w-full py-3">
              {busy ? 'Verifying payment...' : `I have paid ${rs(amount)}`}
            </Btn>
          </div>
        </>
      )}
    </div>
  )
}
