import {Btn, Card, Field} from '../../components/ui'
import {useNavigate} from 'react-router-dom'
import {Logo} from '../../components/layout/Logo'
import {clean, rules} from '../../validate'
import {home, useAuth} from '../../auth'
import {useState} from 'react'
export function Login() {
  const {login} = useAuth()
  const go = useNavigate()
  const [f, setF] = useState({email: '', pw: ''})
  const [er, setEr] = useState({})
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)
  const check = x => clean({email: rules.email(x.email), pw: x.pw ? '' : 'Password is required'})
  const set = k => e => {
    setF({...f, [k]: e.target.value})
    if (er[k]) setEr({...er, [k]: ''})
  }
  const blur = k => () => setEr(x => ({...x, [k]: check(f)[k] || ''}))
  const submit = async e => {
    e.preventDefault()
    const r = check(f)
    setEr(r)
    if (Object.keys(r).length) return
    setBusy(true)
    try {
      const u = await login(f.email, f.pw)
      go(home(u))
    } catch (x) {
      setEr({pw: x.message})
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <Card className="p-6">
        <div className="mb-4 flex justify-center">
          <Logo />
        </div>
        <h1 className="mb-1 text-2xl font-semibold">Login</h1>
        <p className="mb-5 text-sm text-gray-500">Log in to the LuviaB admin panel.</p>
        <form onSubmit={submit} noValidate>
          <Field
            label="Email"
            type="email"
            autoComplete="email"
            value={f.email}
            onChange={set('email')}
            onBlur={blur('email')}
            error={er.email}
          />
          <Field
            label="Password"
            type={show ? 'text' : 'password'}
            autoComplete="current-password"
            value={f.pw}
            onChange={set('pw')}
            onBlur={blur('pw')}
            error={er.pw}
          />
          <label className="-mt-1 mb-4 block text-xs text-gray-500">
            <input type="checkbox" checked={show} onChange={e => setShow(e.target.checked)} /> Show
            password
          </label>
          <Btn className="w-full" type="submit" disabled={busy}>
            {busy ? 'Please wait...' : 'Login'}
          </Btn>
        </form>
      </Card>
    </div>
  )
}
