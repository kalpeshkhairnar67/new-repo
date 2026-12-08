import { useEffect, useState } from 'react'
import { PageHead } from '../../components/admin'
import { Btn, Card } from '../../components/ui'
import { getStoreSettingsApi, updateStoreSettingsApi } from '../../services/storeSettingsService'
import { useAuth } from '../../auth'

const TAB_ITEMS = [
  ['seller', 'Seller & Invoice Details'],
  ['shipping', 'Checkout & Shipping'],
  ['tax', 'Tax & HSN Rates'],
]

const EMPTY_FORM = {
  sellerLegalName: '',
  sellerTradeName: '',
  sellerAddress: '',
  sellerGstin: '',
  sellerPan: '',
  sellerEmail: '',
  sellerPhone: '',
  sellerState: '',
  sellerStateCode: '',
  shippingEnabled: true,
  standardShippingCharge: '50.00',
  taxInclusive: true,
  taxSellerState: '',
  defaultTaxRatePercent: '0.00',
  shippingTaxRatePercent: '0.00',
  defaultHsn: '330499',
}

export function AdminStoreSettings() {
  const { notify } = useAuth()
  const [tab, setTab] = useState('seller')
  const [form, setForm] = useState(EMPTY_FORM)
  const [hsnRows, setHsnRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    getStoreSettingsApi()
      .then(data => {
        if (!active || !data) return
        setForm({
          sellerLegalName: data.sellerLegalName || '',
          sellerTradeName: data.sellerTradeName || '',
          sellerAddress: data.sellerAddress || '',
          sellerGstin: data.sellerGstin || '',
          sellerPan: data.sellerPan || '',
          sellerEmail: data.sellerEmail || '',
          sellerPhone: data.sellerPhone || '',
          sellerState: data.sellerState || '',
          sellerStateCode: data.sellerStateCode || '',
          shippingEnabled: Boolean(data.shippingEnabled),
          standardShippingCharge: String(data.standardShippingCharge ?? '0.00'),
          taxInclusive: Boolean(data.taxInclusive),
          taxSellerState: data.taxSellerState || '',
          defaultTaxRatePercent: String(data.defaultTaxRatePercent ?? '0.00'),
          shippingTaxRatePercent: String(data.shippingTaxRatePercent ?? '0.00'),
          defaultHsn: data.defaultHsn || '330499',
        })
        const entries = Object.entries(data.hsnRates || {}).map(([code, rate]) => ({
          code,
          rate: String(rate ?? '0.00'),
        }))
        setHsnRows(entries)
      })
      .catch(err => {
        if (active) setError(err.message || 'Could not load store settings')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const setField = (key, value) => setForm(prev => ({ ...prev, [key]: value }))

  const updateHsnRow = (index, key, value) => {
    setHsnRows(prev => prev.map((row, i) => (i === index ? { ...row, [key]: value } : row)))
  }

  const addHsnRow = () => {
    setHsnRows(prev => [...prev, { code: '', rate: '' }])
  }

  const removeHsnRow = index => {
    setHsnRows(prev => prev.filter((_, i) => i !== index))
  }

  const handleSave = async e => {
    e.preventDefault()
    setError('')

    const hsnRates = {}
    for (const row of hsnRows) {
      const code = row.code.trim()
      if (!code && !row.rate.trim()) continue
      if (!code) {
        setError('Please enter an HSN code for every HSN rate row or remove empty rows.')
        setTab('tax')
        return
      }
      const parsed = Number(row.rate)
      if (Number.isNaN(parsed) || parsed < 0 || parsed > 100) {
        setError(`Invalid tax rate for HSN ${code}. Must be between 0 and 100.`)
        setTab('tax')
        return
      }
      hsnRates[code] = parsed
    }

    try {
      setSaving(true)
      const payload = {
        ...form,
        standardShippingCharge: Number(form.standardShippingCharge || 0),
        defaultTaxRatePercent: Number(form.defaultTaxRatePercent || 0),
        shippingTaxRatePercent: Number(form.shippingTaxRatePercent || 0),
        hsnRates,
      }
      const saved = await updateStoreSettingsApi(payload)
      const entries = Object.entries(saved.hsnRates || {}).map(([code, rate]) => ({
        code,
        rate: String(rate ?? '0.00'),
      }))
      setHsnRows(entries)
      notify('Store settings updated')
    } catch (err) {
      setError(err.message || 'Failed to save store settings')
    } finally {
      setSaving(false)
    }
  }

  const inputClass =
    'mt-1 w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-ink focus:border-primary focus:outline-none'
  const labelClass = 'block text-xs font-semibold uppercase tracking-wide text-gray-500'

  if (loading) {
    return (
      <div>
        <PageHead title="Store Settings" sub="Configure invoice, shipping, and GST tax rules" />
        <Card className="p-6 text-sm text-gray-500">Loading store settings...</Card>
      </div>
    )
  }

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <PageHead
        title="Store Settings"
        sub="Manage seller invoice details, checkout shipping charges, and GST / HSN tax rates"
        right={
          <Btn type="submit" disabled={saving}>
            {saving ? 'Saving...' : 'Save Settings'}
          </Btn>
        }
      />

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="flex flex-wrap gap-2 border-b border-gray-200 pb-3">
        {TAB_ITEMS.map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
              tab === key
                ? 'bg-primary text-white shadow-sm'
                : 'bg-white text-gray-600 hover:bg-pink-50 hover:text-primary'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'seller' && (
        <Card className="grid gap-5 p-6 sm:grid-cols-2">
          <div>
            <label className={labelClass}>Seller Legal Name</label>
            <input
              required
              className={inputClass}
              value={form.sellerLegalName}
              onChange={e => setField('sellerLegalName', e.target.value)}
            />
          </div>
          <div>
            <label className={labelClass}>Seller Trade Name</label>
            <input
              required
              className={inputClass}
              value={form.sellerTradeName}
              onChange={e => setField('sellerTradeName', e.target.value)}
            />
          </div>
          <div className="sm:col-span-2">
            <label className={labelClass}>Seller Registered Address</label>
            <textarea
              required
              rows={2}
              className={inputClass}
              value={form.sellerAddress}
              onChange={e => setField('sellerAddress', e.target.value)}
            />
          </div>
          <div>
            <label className={labelClass}>GSTIN</label>
            <input
              required
              className={inputClass}
              value={form.sellerGstin}
              onChange={e => setField('sellerGstin', e.target.value.toUpperCase())}
            />
          </div>
          <div>
            <label className={labelClass}>PAN</label>
            <input
              required
              className={inputClass}
              value={form.sellerPan}
              onChange={e => setField('sellerPan', e.target.value.toUpperCase())}
            />
          </div>
          <div>
            <label className={labelClass}>Support / Invoice Email</label>
            <input
              required
              type="email"
              className={inputClass}
              value={form.sellerEmail}
              onChange={e => setField('sellerEmail', e.target.value)}
            />
          </div>
          <div>
            <label className={labelClass}>Support / Invoice Phone</label>
            <input
              required
              className={inputClass}
              value={form.sellerPhone}
              onChange={e => setField('sellerPhone', e.target.value)}
            />
          </div>
          <div>
            <label className={labelClass}>Seller State</label>
            <input
              required
              className={inputClass}
              value={form.sellerState}
              onChange={e => setField('sellerState', e.target.value)}
            />
          </div>
          <div>
            <label className={labelClass}>Seller State Code</label>
            <input
              required
              className={inputClass}
              value={form.sellerStateCode}
              onChange={e => setField('sellerStateCode', e.target.value)}
            />
          </div>
        </Card>
      )}

      {tab === 'shipping' && (
        <Card className="space-y-5 p-6">
          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-gray-200 p-4">
            <div>
              <div className="text-sm font-semibold text-ink">Enable Shipping Charges</div>
              <div className="text-xs text-gray-500">
                When enabled, standard shipping applies to orders containing non-free-delivery products.
              </div>
            </div>
            <input
              type="checkbox"
              className="h-5 w-5 accent-primary"
              checked={form.shippingEnabled}
              onChange={e => setField('shippingEnabled', e.target.checked)}
            />
          </label>

          <div className="max-w-sm">
            <label className={labelClass}>Standard Shipping Charge (INR)</label>
            <input
              required
              type="number"
              min="0"
              step="0.01"
              className={inputClass}
              value={form.standardShippingCharge}
              onChange={e => setField('standardShippingCharge', e.target.value)}
            />
          </div>
        </Card>
      )}

      {tab === 'tax' && (
        <div className="space-y-6">
          <Card className="grid gap-5 p-6 sm:grid-cols-2">
            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-gray-200 p-4 sm:col-span-2">
              <div>
                <div className="text-sm font-semibold text-ink">Prices are GST Inclusive</div>
                <div className="text-xs text-gray-500">
                  Product MRP and selling prices already include GST (tax is extracted for invoices).
                </div>
              </div>
              <input
                type="checkbox"
                className="h-5 w-5 accent-primary"
                checked={form.taxInclusive}
                onChange={e => setField('taxInclusive', e.target.checked)}
              />
            </label>

            <div>
              <label className={labelClass}>Tax Seller State (Intra-state CGST/SGST vs IGST)</label>
              <input
                required
                className={inputClass}
                value={form.taxSellerState}
                onChange={e => setField('taxSellerState', e.target.value)}
              />
            </div>

            <div>
              <label className={labelClass}>Default Fallback HSN Code</label>
              <input
                required
                className={inputClass}
                value={form.defaultHsn}
                onChange={e => setField('defaultHsn', e.target.value)}
              />
            </div>

            <div>
              <label className={labelClass}>Default Product Tax Rate (%)</label>
              <input
                required
                type="number"
                min="0"
                max="100"
                step="0.01"
                className={inputClass}
                value={form.defaultTaxRatePercent}
                onChange={e => setField('defaultTaxRatePercent', e.target.value)}
              />
            </div>

            <div>
              <label className={labelClass}>Shipping Tax Rate (%)</label>
              <input
                required
                type="number"
                min="0"
                max="100"
                step="0.01"
                className={inputClass}
                value={form.shippingTaxRatePercent}
                onChange={e => setField('shippingTaxRatePercent', e.target.value)}
              />
            </div>
          </Card>

          <Card className="space-y-4 p-6">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-semibold text-ink">HSN-Specific GST Rates</h3>
                <p className="text-xs text-gray-500">
                  Add custom GST percentages per HSN code. Products without a matching HSN use the default tax rate.
                </p>
              </div>
              <button
                type="button"
                onClick={addHsnRow}
                className="rounded-xl border border-primary px-3.5 py-2 text-xs font-semibold text-primary hover:bg-pink-50"
              >
                + Add HSN Rate
              </button>
            </div>

            {hsnRows.length === 0 ? (
              <p className="rounded-xl border border-dashed border-gray-200 p-4 text-center text-sm text-gray-500">
                No HSN overrides configured. All products will use the default tax rate ({form.defaultTaxRatePercent}%).
              </p>
            ) : (
              <div className="space-y-3">
                {hsnRows.map((row, index) => (
                  <div key={index} className="grid grid-cols-12 items-end gap-3">
                    <div className="col-span-5">
                      <label className={labelClass}>HSN Code</label>
                      <input
                        placeholder="e.g. 3304"
                        className={inputClass}
                        value={row.code}
                        onChange={e => updateHsnRow(index, 'code', e.target.value)}
                      />
                    </div>
                    <div className="col-span-5">
                      <label className={labelClass}>GST Rate (%)</label>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        step="0.01"
                        placeholder="e.g. 18.00"
                        className={inputClass}
                        value={row.rate}
                        onChange={e => updateHsnRow(index, 'rate', e.target.value)}
                      />
                    </div>
                    <div className="col-span-2">
                      <button
                        type="button"
                        onClick={() => removeHsnRow(index)}
                        className="w-full rounded-xl border border-red-200 px-3 py-2.5 text-xs font-semibold text-red-600 hover:bg-red-50"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}
    </form>
  )
}
