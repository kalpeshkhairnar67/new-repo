import { Card } from '../../components/ui'
import { InvoiceModal } from '../../components/Invoice'
import { PageHead } from '../../components/admin'
import { RevenuePanel } from './components/RevenuePanel'
import { useAuth } from '../../auth'
import { useState } from 'react'

// Payments received. Two kinds: product order payments and competition registration payments.
// Click a box to see only that kind.
export function AdminPayments() {
  const { orders, regs, settings } = useAuth()
  const [inv, setInv] = useState(null)
  return (
    <div>
      <PageHead
        icon="card"
        title="Payments"
        sub="Payments for product orders and for competition registrations. Click a box to see only that kind."
      />
      <Card className="rounded-2xl p-4 shadow-sm">
        <RevenuePanel orders={orders} regs={regs} gst={settings.gst} onInvoice={setInv} />
      </Card>
      {inv && <InvoiceModal mode="admin" order={inv} onClose={() => setInv(null)} />}
    </div>
  )
}