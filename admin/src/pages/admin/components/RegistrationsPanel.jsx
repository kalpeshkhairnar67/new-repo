import {Badge} from '../../../components/ui'
import {Chip} from './Chip'
import {ATable as Table} from '../../../components/admin'
import {money, regAmount} from '../../../billing'
import {useState} from 'react'

const TypePill = ({k}) => {
  const styles = {
    Merchant: 'bg-indigo-100 text-indigo-700',
    Customer: 'bg-emerald-100 text-emerald-700',
    Buyer: 'bg-blue-100 text-blue-700',
    Competition: 'bg-purple-100 text-purple-700',
  }
  const label = {
    Merchant: 'B2B Merchant',
    Customer: 'B2C Customer',
    Buyer: 'Buyer / User',
    Competition: 'Competition',
  }[k] || k

  return (
    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${styles[k] || 'bg-gray-100 text-gray-700'}`}>
      {label}
    </span>
  )
}

const STATUSES = ['Pending', 'Confirmed', 'Approved', 'Rejected']

// Table supporting Competition, B2B Merchants and B2C Customers
export function RegTable({regs = [], buyers = [], view = 'all', onStatus, empty = 'No registrations.'}) {
  const isMerchant = b =>
    Boolean(b.biz) ||
    b.role === 'MERCHANT' ||
    (Array.isArray(b.roles) && b.roles.map(r => String(r).toUpperCase()).includes('MERCHANT'))

  const comp = view === 'buyer' || view === 'merchant' || view === 'customer'
    ? []
    : regs.map(r => ({kind: 'Competition', r}))

  const buy = view === 'comp'
    ? []
    : buyers
        .filter(b => {
          if (view === 'merchant') return isMerchant(b)
          if (view === 'customer') return !isMerchant(b)
          return true
        })
        .map(b => ({
          kind: isMerchant(b) ? 'Merchant' : 'Customer',
          b,
        }))

  const rows = [...comp, ...buy].map((x, idx) =>
    x.kind === 'Competition'
      ? [
          <TypePill key={`tp-${idx}`} k="Competition" />,
          <span key={`no-${idx}`} className="font-medium text-primary">{x.r.no}</span>,
          x.r.applicant || '-',
          x.r.phone || '-',
          x.r.name,
          x.r.regDate || x.r.date,
          regAmount(x.r) ? money(regAmount(x.r)) : 'Free',
          <Badge key={`st-${idx}`} s={x.r.status} />,
          ...(onStatus
            ? [
                <select
                  key={`sel-${idx}`}
                  aria-label={`Status for ${x.r.no}`}
                  value={STATUSES.includes(x.r.status) ? x.r.status : 'Pending'}
                  onChange={e => onStatus(x.r, e.target.value)}
                  className="rounded-lg border px-2 py-1 text-xs bg-white"
                >
                  {STATUSES.map(s => (
                    <option key={s}>{s}</option>
                  ))}
                </select>,
              ]
            : []),
        ]
      : [
          <TypePill key={`tp-${idx}`} k={x.kind} />,
          '-',
          x.b.name || 'User',
          x.b.phone || '-',
          x.b.biz ? `${x.b.biz} (${x.b.city || 'Business'})` : (x.b.email || 'Retail Buyer'),
          x.b.date || '-',
          '-',
          <Badge key={`st-${idx}`} s={x.b.status || 'Active'} />,
          ...(onStatus ? ['-'] : []),
        ],
  )

  return (
    <Table
      empty={empty}
      head={[
        'Account Type',
        'Reg. No',
        'Name',
        'Mobile',
        'Competition / Business Name',
        'Registered On',
        'Fee',
        'Status',
        ...(onStatus ? ['Update'] : []),
      ]}
      rows={rows}
    />
  )
}

// Registrations Panel with B2B Merchant and B2C Customer breakdowns
export function RegistrationsPanel({regs = [], buyers = []}) {
  const [f, setF] = useState('all')

  const isMerchant = b =>
    Boolean(b.biz) ||
    b.role === 'MERCHANT' ||
    (Array.isArray(b.roles) && b.roles.map(r => String(r).toUpperCase()).includes('MERCHANT'))

  const merchantCount = buyers.filter(isMerchant).length
  const customerCount = buyers.length - merchantCount

  return (
    <div>
      <div className="mb-4 grid gap-3 sm:grid-cols-4">
        <Chip
          on={f === 'all'}
          l="All Registrations"
          v={regs.length + buyers.length}
          sub="Total users & events"
          onClick={() => setF('all')}
        />
        <Chip
          on={f === 'merchant'}
          l="B2B Merchants"
          v={merchantCount}
          sub="Verified business profiles"
          onClick={() => setF('merchant')}
        />
        <Chip
          on={f === 'customer'}
          l="B2C Customers"
          v={customerCount}
          sub="Retail buyers registered"
          onClick={() => setF('customer')}
        />
        <Chip
          on={f === 'comp'}
          l="Competitions"
          v={regs.length}
          sub={`${regs.filter(r => r.status === 'Pending').length} pending approval`}
          onClick={() => setF('comp')}
        />
      </div>
      <RegTable regs={regs} buyers={buyers} view={f} />
    </div>
  )
}
