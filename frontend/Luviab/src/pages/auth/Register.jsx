import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Btn, Card, Field } from '../../components/ui'
import { GoogleAuthButton } from '../../components/auth/GoogleAuthButton'
import { clean, rules } from '../../validate'
import { registerApi } from '../../services/authService'

export function Register() {
  const go = useNavigate()
  const [f, setF] = useState({ name: '', email: '', phone: '', pw: '', cpw: '' })
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const set = key => e => { setF(old => ({ ...old, [key]: e.target.value })); setErrors(old => ({ ...old, [key]: '' })); setMessage('') }
  const submit = async e => {
    e.preventDefault()
    const next = clean({ name: rules.name(f.name, 'Full name'), email: rules.email(f.email), phone: rules.phone(f.phone), pw: rules.password(f.pw), cpw: rules.confirm(f.cpw, f.pw) })
    setErrors(next)
    if (Object.keys(next).length) return
    setBusy(true)
    try {
      await registerApi({ name: f.name.trim(), email: f.email.trim(), phone: f.phone.trim(), password: f.pw })
      go('/login')
    } catch (error) { setMessage(error.message || 'Could not create your account') } finally { setBusy(false) }
  }
  return <div className="mx-auto max-w-xl px-4 py-10"><Card className="p-6 sm:p-7">
    <h1 className="mb-1 text-2xl font-semibold">Create your account</h1>
    <p className="mb-5 text-sm text-gray-500">Create a LuviaB shopping account.</p>
    <form noValidate onSubmit={submit}>
      <Field label="Full name *" value={f.name} onChange={set('name')} error={errors.name} />
      <div className="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
        <Field label="Email *" type="email" value={f.email} onChange={set('email')} error={errors.email} />
        <Field label="Mobile number *" value={f.phone} onChange={set('phone')} error={errors.phone} />
      </div>
      <div className="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
        <Field label="Password *" type="password" value={f.pw} onChange={set('pw')} error={errors.pw} />
        <Field label="Confirm password *" type="password" value={f.cpw} onChange={set('cpw')} error={errors.cpw} />
      </div>
      {message && <p role="alert" className="mb-3 text-sm text-red-600">{message}</p>}
      <Btn className="w-full" type="submit" disabled={busy}>{busy ? 'Creating account...' : 'Create account'}</Btn>
    </form>
    <GoogleAuthButton
      text="signup_with"
      label="Sign up with Google"
      disabled={busy}
      onBusyChange={setBusy}
    />
    <p className="mt-4 text-sm text-gray-500">Need a business account? <Link to="/business-registration" className="text-primary">Start business registration</Link></p>
    <p className="mt-2 text-sm text-gray-500">Already registered? <Link to="/login" className="text-primary">Login</Link></p>
  </Card></div>
}
