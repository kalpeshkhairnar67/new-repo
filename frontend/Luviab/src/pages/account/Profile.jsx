
import {useEffect, useRef, useState} from 'react'
import {Badge, Btn, Card, Field} from '../../components/ui'
import {clean, rules} from '../../validate'
import {useAuth} from '../../auth'
import {resolveUploadUrl} from '../../api'
import {removeAvatarApi, uploadAvatarApi} from '../../services/authService'
import {
  getAddresses,
  createAddress,
  updateAddress,
  deleteAddress,
  setDefaultAddress,
} from '../../services/addressService'

const emptyAddress = {
  fullName: '',
  phone: '',
  addressLine1: '',
  addressLine2: '',
  landmark: '',
  city: '',
  state: '',
  postalCode: '',
  country: 'India',
  addressType: 'HOME',
  defaultAddress: false,
}

const Row = ({label, value}) => (
  <div className="flex flex-col gap-1 border-b border-gray-100 py-3 last:border-0 sm:flex-row sm:items-center sm:justify-between">
    <span className="text-sm text-gray-500">{label}</span>
    <span className="text-sm font-medium text-gray-900 sm:text-right">
      {value || 'Not provided'}
    </span>
  </div>
)

const formatDate = value => {
  if (!value) return '—'
  const date = new Date(value.length === 10 ? `${value}T00:00:00` : value)
  return Number.isNaN(date.getTime())
    ? String(value)
    : date.toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
}

function AddressForm({initial, onSave, onCancel, saving}) {
  const [form, setForm] = useState({...emptyAddress, ...initial})
  const [error, setError] = useState('')

  const change = key => e => {
    const value = e.target.value
    setForm(old => ({...old, [key]: value}))
  }

  const submit = async e => {
    e.preventDefault()
    setError('')

    if (
      !form.fullName.trim() ||
      !form.phone.trim() ||
      !form.addressLine1.trim() ||
      !form.city.trim() ||
      !form.country.trim()
    ) {
      setError('Please complete all required fields.')
      return
    }

    if (!form.postalCode.trim()) {
      setError('Postal code is required.')
      return
    }

    await onSave(form, setError)
  }

  return (
    <form onSubmit={submit} className="mt-4 space-y-3">
      <div className="grid gap-x-4 sm:grid-cols-2">
        <Field
          label="Full name *"
          value={form.fullName}
          onChange={change('fullName')}
        />
        <Field
          label="Mobile number *"
          value={form.phone}
          onChange={change('phone')}
        />
        <Field
          label="Address line 1 *"
          value={form.addressLine1}
          onChange={change('addressLine1')}
        />
        <Field
          label="Address line 2"
          value={form.addressLine2}
          onChange={change('addressLine2')}
        />
        <Field
          label="Landmark"
          value={form.landmark}
          onChange={change('landmark')}
        />
        <Field
          label="City *"
          value={form.city}
          onChange={change('city')}
        />
        <Field
          label="State"
          value={form.state}
          onChange={change('state')}
        />
        <Field
          label="Postal code *"
          value={form.postalCode}
          onChange={change('postalCode')}
        />
        <Field
          label="Country *"
          value={form.country}
          onChange={change('country')}
        />
        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">
            Address type
          </label>
          <select
            value={form.addressType}
            onChange={change('addressType')}
            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm"
          >
            <option value="HOME">Home</option>
            <option value="WORK">Work</option>
            <option value="OTHER">Other</option>
          </select>
        </div>
      </div>

      <label className="flex items-center gap-2 text-sm text-gray-700">
        <input
          type="checkbox"
          checked={Boolean(form.defaultAddress)}
          onChange={e =>
            setForm(old => ({
              ...old,
              defaultAddress: e.target.checked,
            }))
          }
        />
        Set as default address
      </label>

      {error && (
        <p className="text-sm text-red-600">{error}</p>
      )}

      <div className="flex flex-wrap gap-2">
        <Btn type="submit" disabled={saving}>
          {saving ? 'Saving...' : 'Save address'}
        </Btn>
        <Btn type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Btn>
      </div>
    </form>
  )
}

export function Profile() {
  const {user, updateAccount, reloadUser, notify} = useAuth()
  const avatarInputRef = useRef(null)
  const [pendingAvatarFile, setPendingAvatarFile] = useState(null)
  const [pendingAvatarPreview, setPendingAvatarPreview] = useState('')
  const [pendingAvatarRemove, setPendingAvatarRemove] = useState(false)
  const [savingProfile, setSavingProfile] = useState(false)
  const isBusiness = Boolean(
    user.businessAccount || user.roles?.includes('MERCHANT'),
  )
  const isMerchant = Boolean(user.roles?.includes('MERCHANT'))

  const [editing, setEditing] = useState(false)
  const [errors, setErrors] = useState({})
  const [f, setF] = useState({
    name: user.name || '',
    phone: user.phone || '',
    gstin: user.gstin || '',
  })

  const [addresses, setAddresses] = useState([])
  const [addressLoading, setAddressLoading] = useState(true)
  const [addressError, setAddressError] = useState('')
  const [addressForm, setAddressForm] = useState(null)
  const [savingAddress, setSavingAddress] = useState(false)

  const loadAddresses = async () => {
    try {
      setAddressError('')
      const data = await getAddresses()
      setAddresses(Array.isArray(data) ? data : [])
    } catch (e) {
      setAddressError(e.message || 'Unable to load addresses.')
    } finally {
      setAddressLoading(false)
    }
  }

  useEffect(() => {
    loadAddresses()
  }, [])

  const set = key => e => {
    setF(old => ({...old, [key]: e.target.value}))
    setErrors(old => ({...old, [key]: ''}))
  }

  useEffect(() => {
    return () => {
      if (pendingAvatarPreview) URL.revokeObjectURL(pendingAvatarPreview)
    }
  }, [pendingAvatarPreview])

  const clearPendingAvatar = () => {
    if (pendingAvatarPreview) URL.revokeObjectURL(pendingAvatarPreview)
    setPendingAvatarFile(null)
    setPendingAvatarPreview('')
    setPendingAvatarRemove(false)
  }

  const save = async e => {
    e.preventDefault()

    const next = clean({
      name: rules.name(f.name, 'Full name'),
      phone: rules.phone(f.phone),
    })
    if (
      isMerchant &&
      f.gstin.trim() &&
      !/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/i.test(f.gstin.trim())
    ) {
      next.gstin = 'Enter a valid 15-character GSTIN.'
    }

    setErrors(next)

    if (Object.keys(next).length) return

    setSavingProfile(true)
    try {
      const message = await updateAccount(f)
      if (message) {
        setErrors({form: message})
        return
      }
      if (pendingAvatarFile) {
        await uploadAvatarApi(pendingAvatarFile)
        await reloadUser?.()
      } else if (pendingAvatarRemove && user.avatarUrl) {
        await removeAvatarApi()
        await reloadUser?.()
      }
      clearPendingAvatar()
      setEditing(false)
    } catch (err) {
      setErrors({form: err?.message || 'Could not update profile photo.'})
    } finally {
      setSavingProfile(false)
    }
  }

  const saveAddress = async (form, setFormError) => {
    setSavingAddress(true)

    try {
      if (addressForm?.id) {
        await updateAddress(addressForm.id, form)
      } else {
        await createAddress(form)
      }

      setAddressForm(null)
      await loadAddresses()
    } catch (e) {
      setFormError(e.message || 'Unable to save address.')
    } finally {
      setSavingAddress(false)
    }
  }

  const makeDefault = async id => {
    try {
      setAddressError('')
      await setDefaultAddress(id)
      await loadAddresses()
    } catch (e) {
      setAddressError(e.message || 'Unable to update default address.')
    }
  }

  const removeAddress = async id => {
    if (!window.confirm('Are you sure you want to delete this address?')) {
      return
    }

    try {
      setAddressError('')
      await deleteAddress(id)
      await loadAddresses()
    } catch (e) {
      setAddressError(e.message || 'Unable to delete address.')
    }
  }

  const addressText = address =>
    [
      address.addressLine1,
      address.addressLine2,
      address.landmark,
      address.city,
      address.state,
      address.postalCode,
      address.country,
    ]
      .filter(Boolean)
      .join(', ')

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          My Profile
        </h1>
        <p className="mt-1 text-sm text-gray-500">
          Manage your LuviaB account information and preferences.
        </p>
      </div>

      <Card className="overflow-hidden">
        <div className="flex flex-col gap-4 bg-gradient-to-r from-[#fff1f6] to-white p-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary text-2xl font-semibold uppercase text-white">
              {pendingAvatarPreview ? (
                <img
                  src={pendingAvatarPreview}
                  alt={user.name || 'Profile'}
                  className="h-full w-full object-cover"
                />
              ) : !pendingAvatarRemove && user.avatarUrl ? (
                <img
                  src={resolveUploadUrl(user.avatarUrl)}
                  alt={user.name || 'Profile'}
                  className="h-full w-full object-cover"
                  referrerPolicy="no-referrer"
                />
              ) : (
                user.avatarInitials || (user.name || '?')[0]
              )}
            </div>
            <div>
              <h2 className="text-xl font-semibold text-gray-900">
                {user.name}
              </h2>
              <p className="text-sm text-gray-500">{user.email}</p>
              <p className="mt-1 text-xs font-medium text-primary">
                {isBusiness ? 'Business account' : 'Customer account'}
              </p>
              {editing && (
                /^https?:\/\//i.test(String(user.avatarUrl || '').trim()) ? (
                  <p className="mt-2 text-[11px] text-gray-500">
                    Profile photo synced from Google
                  </p>
                ) : (
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <input
                    ref={avatarInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={e => {
                      const file = e.target.files?.[0]
                      e.target.value = ''
                      if (!file) return
                      if (file.size > 2 * 1024 * 1024) {
                        setErrors(old => ({...old, form: 'Profile image must be 2 MB or smaller.'}))
                        return
                      }
                      if (pendingAvatarPreview) URL.revokeObjectURL(pendingAvatarPreview)
                      setPendingAvatarFile(file)
                      setPendingAvatarPreview(URL.createObjectURL(file))
                      setPendingAvatarRemove(false)
                      setErrors(old => ({...old, form: ''}))
                    }}
                  />
                  <button
                    type="button"
                    disabled={savingProfile}
                    onClick={() => avatarInputRef.current?.click()}
                    className="rounded-lg border border-gray-300 bg-white px-2.5 py-1 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                  >
                    {pendingAvatarPreview || (!pendingAvatarRemove && user.avatarUrl)
                      ? 'Change photo'
                      : 'Upload photo'}
                  </button>
                  {(pendingAvatarPreview || (!pendingAvatarRemove && user.avatarUrl)) && (
                    <button
                      type="button"
                      disabled={savingProfile}
                      onClick={() => {
                        if (pendingAvatarPreview) URL.revokeObjectURL(pendingAvatarPreview)
                        setPendingAvatarFile(null)
                        setPendingAvatarPreview('')
                        setPendingAvatarRemove(true)
                      }}
                      className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                    >
                      Remove
                    </button>
                  )}
                  {(pendingAvatarFile || pendingAvatarRemove) && (
                    <span className="text-[11px] text-amber-700">
                      Click &quot;Save changes&quot; below to apply
                    </span>
                  )}
                </div>
                )
              )}
            </div>
          </div>

          {!editing && (
            <Btn
              type="button"
              onClick={() => setEditing(true)}
              variant="outline"
            >
              Edit profile
            </Btn>
          )}
        </div>
      </Card>

      <Card className="p-5">
        <div className="mb-3">
          <h2 className="font-semibold text-gray-900">
            Personal information
          </h2>
          <p className="mt-1 text-xs text-gray-500">
            Your basic account and contact details.
          </p>
        </div>

        {editing ? (
          <form onSubmit={save} noValidate>
            <Field
              label="Full name *"
              value={f.name}
              onChange={set('name')}
              error={errors.name}
            />
            <Field label="Email" value={user.email} disabled />
            <Field
              label="Mobile number *"
              value={f.phone}
              onChange={set('phone')}
              error={errors.phone}
            />
            {isMerchant && (
              <div className="mt-4">
                <Field
                  label="GSTIN (optional)"
                  value={f.gstin}
                  onChange={set('gstin')}
                  error={errors.gstin}
                  placeholder="15-character GSTIN"
                  maxLength={15}
                />
                <p className="mt-1 text-xs text-gray-500">
                  Add your GSTIN to receive a GST invoice for future orders.
                </p>
              </div>
            )}

            {errors.form && (
              <p className="mt-2 text-sm text-red-600">
                {errors.form}
              </p>
            )}

            <div className="mt-4 flex gap-2">
              <Btn type="submit" disabled={savingProfile}>
                {savingProfile ? 'Saving...' : 'Save changes'}
              </Btn>
              <Btn
                type="button"
                variant="outline"
                disabled={savingProfile}
                onClick={() => {
                  setF({
                    name: user.name || '',
                    phone: user.phone || '',
                    gstin: user.gstin || '',
                  })
                  clearPendingAvatar()
                  setErrors({})
                  setEditing(false)
                }}
              >
                Cancel
              </Btn>
            </div>
          </form>
        ) : (
          <div>
            <Row label="Full name" value={user.name} />
            <Row label="Email" value={user.email} />
            <Row label="Mobile number" value={user.phone} />
            {isMerchant && (
              <>
                {user.businessName && (
                  <Row label="Business name" value={user.businessName} />
                )}
                {user.address && (
                  <Row label="Registered address" value={user.address} />
                )}
                <Row label="GSTIN" value={user.gstin} />
              </>
            )}
          </div>
        )}
      </Card>

      {isMerchant && !user.gstin && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <p className="font-semibold">Want a GST invoice?</p>
          <p className="mt-1">
            Add your GSTIN using <b>Edit profile</b>. It is optional and will
            be saved with orders placed after you add it.
          </p>
          {!editing && (
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="mt-2 font-semibold underline"
            >
              Add GSTIN
            </button>
          )}
        </div>
      )}

      <Card className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-semibold text-gray-900">
              My Addresses
            </h2>
            <p className="mt-1 text-xs text-gray-500">
              Manage your saved delivery addresses.
            </p>
          </div>

          {!addressForm && (
            <Btn
              type="button"
              onClick={() => setAddressForm({})}
            >
              Add new address
            </Btn>
          )}
        </div>

        {addressError && (
          <p className="mt-3 text-sm text-red-600">
            {addressError}
          </p>
        )}

        {addressLoading ? (
          <p className="mt-5 text-sm text-gray-500">
            Loading your addresses...
          </p>
        ) : (
          <div className="mt-4 space-y-3">
            {addresses.length === 0 && !addressForm && (
              <div className="rounded-xl border border-dashed border-gray-300 p-6 text-center">
                <p className="font-medium text-gray-700">
                  No saved addresses yet
                </p>
                <p className="mt-1 text-sm text-gray-500">
                  Add an address to make checkout faster.
                </p>
              </div>
            )}

            {addresses.map(address => (
              <div
                key={address.id}
                className="rounded-xl border border-gray-200 p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-gray-900">
                      {address.fullName}
                    </span>
                    <span className="rounded-full bg-gray-100 px-2 py-1 text-xs text-gray-600">
                      {address.addressType}
                    </span>
                    {address.defaultAddress && (
                      <span className="rounded-full bg-green-50 px-2 py-1 text-xs font-medium text-green-700">
                        Default
                      </span>
                    )}
                  </div>
                  <span className="text-sm text-gray-500">
                    {address.phone}
                  </span>
                </div>

                <p className="mt-2 text-sm leading-6 text-gray-600">
                  {addressText(address)}
                </p>

                <div className="mt-3 flex flex-wrap gap-3 text-sm">
                  <button
                    type="button"
                    className="font-medium text-primary"
                    onClick={() => setAddressForm(address)}
                  >
                    Edit
                  </button>

                  {!address.defaultAddress && (
                    <button
                      type="button"
                      className="font-medium text-primary"
                      onClick={() => makeDefault(address.id)}
                    >
                      Set as default
                    </button>
                  )}

                  <button
                    type="button"
                    className="font-medium text-red-600"
                    onClick={() => removeAddress(address.id)}
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {addressForm && (
          <div className="mt-5 border-t border-gray-100 pt-4">
            <h3 className="font-semibold text-gray-900">
              {addressForm.id ? 'Edit address' : 'Add new address'}
            </h3>

            <AddressForm
              key={addressForm.id || 'new-address'}
              initial={addressForm}
              onSave={saveAddress}
              onCancel={() => setAddressForm(null)}
              saving={savingAddress}
            />
          </div>
        )}
      </Card>

      {isBusiness && (
        <Card className="p-5">
          <h2 className="font-semibold text-gray-900">
            Business information
          </h2>
          <div className="mt-2">
            <Row label="Business name" value={user.businessName} />
            <Row label="Business type" value={user.businessType} />
            <Row label="City" value={user.city} />
            <Row label="Country" value={user.country} />
          </div>
        </Card>
      )}
    </div>
  )
}