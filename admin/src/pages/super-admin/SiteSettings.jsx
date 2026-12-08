import {Btn, Card, Field} from '../../components/ui'
import {PageHead} from '../../components/admin'
import {clean, rules} from '../../validate'
import {useAuth} from '../../auth'
import {useState} from 'react'
export function SiteSettings() {
  const {settings, saveSettings} = useAuth()
  const [f, setF] = useState({
    gst: String(settings.gst),
    upi: settings.upi,
    payee: settings.payee,
    gstin: settings.gstin || '',
    legal: settings.legal || 'LuviaB.ae',
    saddr: settings.saddr || '',
  })
  const [er, setEr] = useState({})
  const set = k => e => {
    setF({...f, [k]: e.target.value})
    if (er[k]) setEr({...er, [k]: ''})
  }
  const submit = e => {
    e.preventDefault()
    const r = clean({
      gst: rules.num(f.gst, 0, 28, 'GST rate'),
      upi: /^[\w.\-]{2,256}@[A-Za-z]{2,64}$/.test(f.upi.trim())
        ? ''
        : 'Enter a valid UPI ID, e.g. name@bank',
      payee: rules.text(f.payee, 2, 'Payee name'),
    })
    setEr(r)
    if (Object.keys(r).length) return
    saveSettings({
      ...settings,
      gst: Number(f.gst),
      upi: f.upi.trim(),
      payee: f.payee.trim(),
      gstin: f.gstin.trim().toUpperCase(),
      legal: f.legal.trim(),
      saddr: f.saddr.trim(),
    })
  }
  return (
    <div className="max-w-xl">
      <PageHead icon="cog" title="Settings" sub="Tax and payment details used at checkout." />
      <Card className="rounded-2xl p-5 shadow-sm">
        <form noValidate onSubmit={submit}>
          <Field
            label="GST rate (%) *"
            inputMode="numeric"
            value={f.gst}
            onChange={set('gst')}
            error={er.gst}
          />
          <Field
            label="UPI ID for QR payments *"
            value={f.upi}
            onChange={set('upi')}
            error={er.upi}
          />
          <Field
            label="Payee name shown in the UPI app *"
            value={f.payee}
            onChange={set('payee')}
            error={er.payee}
          />
          <Field label="Business name on invoice" value={f.legal} onChange={set('legal')} />
          <Field label="Business address on invoice" value={f.saddr} onChange={set('saddr')} />
          <Field
            label="GSTIN (replace the sample number with your real GSTIN)"
            value={f.gstin}
            onChange={set('gstin')}
          />
          <Btn type="submit">Save settings</Btn>
        </form>
      </Card>
    </div>
  )
}
