import { Badge, Btn, Card, Field } from '../../components/ui'
import { PageHead, SearchBox, ATable as Table, match } from '../../components/admin'
import { clean, rules } from '../../validate'
import { useAuth } from '../../auth'
import { useState } from 'react'
export function AdminAccounts() {
  const { admins, createAdmin, toggleAdmin, updateAdmin, removeAdmin } = useAuth()
  const [f, setF] = useState({ name: '', email: '', phone: '', password: '', confirm: '' })
  const [er, setEr] = useState({})
  const [ok, setOk] = useState('')
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const [edit, setEdit] = useState(null)
  const [ef, setEf] = useState({ name: '', phone: '', password: '' })
  const [eer, setEer] = useState({})
  const startEdit = a => {
    setOk('')
    setEer({})
    setEf({ name: a.name, phone: a.phone || '', password: '' })
    setEdit(a)
  }
  const saveEdit = async e => {
    e.preventDefault()
    const r = clean({
      name: rules.name(ef.name, 'Name'),
      phone: ef.phone.trim() ? rules.phone(ef.phone) : '',
      password: ef.password ? rules.password(ef.password) : '',
    })
    setEer(r)
    if (Object.keys(r).length) return
    const m = await updateAdmin(edit, ef)
    if (m) {
      setEer({ name: m })
      return
    }
    setOk(`Account updated for ${edit.email}`)
    setEdit(null)
  }
  const del = async a => {
    if (!window.confirm(`Delete admin ${a.email}? This cannot be undone.`)) return
    const m = await removeAdmin(a)
    setOk(m || `Admin ${a.email} deleted`)
  }
  const set = k => e => {
    setF({ ...f, [k]: e.target.value })
    if (er[k]) setEr({ ...er, [k]: '' })
    setOk('')
  }
  const submit = async e => {
    e.preventDefault()
    const r = clean({
      name: rules.name(f.name, 'Name'),
      email: rules.email(f.email),
      phone: f.phone.trim() ? rules.phone(f.phone) : '',
      password: rules.password(f.password),
      confirm: rules.confirm(f.confirm, f.password),
    })
    setEr(r)
    if (Object.keys(r).length) return
    const m = await createAdmin(f)
    if (m) {
      setEr({ email: m })
      return
    }
    setOk(`Admin account created for ${f.email}`)
    setOpen(false)
    setF({ name: '', email: '', phone: '', password: '', confirm: '' })
  }
  const all = admins.map(a => ({
    ...a,
    fixed: a.role === 'super',
    role: a.role === 'super' ? 'Super admin' : 'Admin',
  }))
  const list = all.filter(a => match(q, [a.name, a.email], [a.phone]))
  return (
    <div>
      <PageHead
        icon="users"
        title="Admin accounts"
        sub="Create and manage who can sign in to the admin panel."
        right={
          <Btn
            type="button"
            onClick={() => {
              setOk('')
              setOpen(true)
            }}
          >
            + Add admin
          </Btn>
        }
      />
      {ok && (
        <p className="mb-4 rounded-lg bg-green-50 px-4 py-2 text-sm text-green-700">{ok}</p>
      )}
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
          <Card className="w-full max-w-2xl rounded-2xl p-5 shadow-xl">
            <div className="mb-3 flex items-center justify-between">
              <div className="text-base font-semibold text-[#2a1245]">Add admin</div>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setOpen(false)}
                className="text-xl leading-none text-gray-400 hover:text-gray-700"
              >
                &times;
              </button>
            </div>
            <form noValidate onSubmit={submit}>
              <div className="grid gap-x-4 sm:grid-cols-2">
                <Field label="Full name *" value={f.name} onChange={set('name')} error={er.name} />
                <Field
                  label="Email *"
                  type="email"
                  value={f.email}
                  onChange={set('email')}
                  error={er.email}
                />
                <Field
                  label="Mobile number"
                  placeholder="98765 43210"
                  inputMode="tel"
                  maxLength={14}
                  value={f.phone}
                  onChange={set('phone')}
                  error={er.phone}
                />
                <div className="hidden sm:block" />
                <Field
                  label="Password *"
                  type="password"
                  autoComplete="new-password"
                  value={f.password}
                  onChange={set('password')}
                  error={er.password}
                />
                <Field
                  label="Confirm password *"
                  type="password"
                  autoComplete="new-password"
                  value={f.confirm}
                  onChange={set('confirm')}
                  error={er.confirm}
                />
              </div>
              <div className="flex gap-2">
                <Btn type="submit">Create admin</Btn>
                <Btn type="button" variant="s" onClick={() => setOpen(false)}>
                  Cancel
                </Btn>
              </div>
            </form>
          </Card>
        </div>
      )}
      {edit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
          <Card className="w-full max-w-xl rounded-2xl p-5 shadow-xl">
            <div className="mb-3 flex items-center justify-between">
              <div className="text-base font-semibold text-[#2a1245]">Edit admin</div>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setEdit(null)}
                className="text-xl leading-none text-gray-400 hover:text-gray-700"
              >
                &times;
              </button>
            </div>
            <form noValidate onSubmit={saveEdit}>
              <p className="mb-3 text-sm text-gray-500">{edit.email}</p>
              <div className="grid gap-x-4 sm:grid-cols-2">
                <Field label="Full name *" value={ef.name} onChange={e => setEf({ ...ef, name: e.target.value })} error={eer.name} />
                <Field label="Mobile number" inputMode="tel" maxLength={14} value={ef.phone} onChange={e => setEf({ ...ef, phone: e.target.value })} error={eer.phone} />
                <Field
                  label="New password (leave blank to keep)"
                  type="password"
                  autoComplete="new-password"
                  value={ef.password}
                  onChange={e => setEf({ ...ef, password: e.target.value })}
                  error={eer.password}
                />
              </div>
              <div className="flex gap-2">
                <Btn type="submit">Save changes</Btn>
                <Btn type="button" variant="s" onClick={() => setEdit(null)}>
                  Cancel
                </Btn>
              </div>
            </form>
          </Card>
        </div>
      )}
      <SearchBox
        className="mb-4 max-w-xl"
        value={q}
        onChange={setQ}
        placeholder="Search by name or mobile number..."
      />
      <Card className="rounded-2xl p-4 shadow-sm">
        <Table
          empty="No accounts match your search."
          head={['Name', 'Email', 'Mobile', 'Role', 'Status', 'Action']}
          rows={list.map(a => [
            <span className="font-medium">{a.name}</span>,
            a.email,
            a.phone || '-',
            a.role,
            <Badge s={a.active === false ? 'Disabled' : 'Active'} />,
            a.fixed ? (
              '-'
            ) : (
              <span className="flex gap-3">
                <button className="font-medium text-primary hover:underline" onClick={() => startEdit(a)}>
                  Edit
                </button>
                <button className="font-medium text-amber-600 hover:underline" onClick={() => toggleAdmin(a)}>
                  {a.active === false ? 'Enable' : 'Disable'}
                </button>
                <button className="font-medium text-red-600 hover:underline" onClick={() => del(a)}>
                  Delete
                </button>
              </span>
            ),
          ])}
        />
      </Card>
    </div>
  )
}