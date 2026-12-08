import {Avatar} from './Avatar'
import {Btn, Field} from '../ui'
import {Icon} from '../admin'
import {clean, rules} from '../../validate'
import {roleName} from './PanelShell'
import {useAuth} from '../../auth'
import {useEffect, useState} from 'react'
export function EditProfile({onClose}) {
  const {user, updateAccount} = useAuth()
  const [f, setF] = useState({
    name: user.name,
    phone: user.phone || '',
    current: '',
    next: '',
    confirm: '',
  })
  const [er, setEr] = useState({})
  const set = k => e => {
    setF({...f, [k]: e.target.value})
    if (er[k]) setEr({...er, [k]: ''})
  }
  useEffect(() => {
    const k = e => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', k)
    return () => document.removeEventListener('keydown', k)
  }, [])
  const submit = async e => {
    e.preventDefault()
    const pw = f.current || f.next || f.confirm
    const r = clean({
      name: rules.name(f.name, 'Name'),
      phone: f.phone.trim() ? rules.phone(f.phone) : '',
      current: pw ? rules.req(f.current, 'Current password') : '',
      next: pw ? rules.password(f.next) : '',
      confirm: pw ? rules.confirm(f.confirm, f.next) : '',
    })
    setEr(r)
    if (Object.keys(r).length) return
    const m = await updateAccount({
      name: f.name.trim(),
      phone: f.phone.trim(),
      current: f.current,
      next: pw ? f.next : '',
    })
    if (m) {
      setEr({current: m})
      return
    }
    onClose()
  }
  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-black/50 p-4"
      onMouseDown={e => e.target === e.currentTarget && onClose()}
    >
      <form
        noValidate
        onSubmit={submit}
        role="dialog"
        aria-modal="true"
        aria-label="Edit profile"
        className="my-8 w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl"
      >
        <div className="mb-5 flex items-center gap-4">
          <Avatar user={user} className="h-14 w-14 text-lg" />
          <div className="min-w-0 flex-1">
            <div className="text-lg font-semibold text-[#2a1245]">Edit profile</div>
            <div className="truncate text-sm text-gray-500">
              {user.email} &middot; {roleName(user)}
            </div>
          </div>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="rounded-full p-2 text-gray-400 hover:bg-gray-100"
          >
            <Icon n="x" />
          </button>
        </div>
        <div className="grid gap-x-4 sm:grid-cols-2">
          <Field label="Full name *" value={f.name} onChange={set('name')} error={er.name} />
          <Field
            label="Mobile number"
            placeholder="98765 43210"
            inputMode="tel"
            maxLength={14}
            value={f.phone}
            onChange={set('phone')}
            error={er.phone}
          />
        </div>
        <Field label="Email (cannot be changed)" value={user.email} disabled />
        <div className="mb-3 mt-1 border-t pt-4 text-sm font-semibold">
          Change password <span className="font-normal text-gray-400">(optional)</span>
        </div>
        <Field
          label="Current password"
          type="password"
          autoComplete="current-password"
          value={f.current}
          onChange={set('current')}
          error={er.current}
        />
        <div className="grid gap-x-4 sm:grid-cols-2">
          <Field
            label="New password"
            type="password"
            autoComplete="new-password"
            value={f.next}
            onChange={set('next')}
            error={er.next}
          />
          <Field
            label="Confirm new password"
            type="password"
            autoComplete="new-password"
            value={f.confirm}
            onChange={set('confirm')}
            error={er.confirm}
          />
        </div>
        <div className="mt-2 flex justify-end gap-2">
          <Btn type="button" variant="s" onClick={onClose}>
            Cancel
          </Btn>
          <Btn type="submit">Save changes</Btn>
        </div>
      </form>
    </div>
  )
}
