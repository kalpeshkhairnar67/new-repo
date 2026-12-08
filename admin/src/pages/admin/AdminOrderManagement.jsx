import { useSearchParams } from 'react-router-dom'
import { PageHead } from '../../components/admin'
import { AdminOrders } from './AdminOrders'
import { AdminCancellations } from './AdminCancellations'
import { AdminReturns } from './AdminReturns'
import { AdminRefunds } from './AdminRefunds'
import { AdminReplacements } from './AdminReplacements'

const ORDER_TABS = [
  ['ORDERS', 'Orders'],
  ['CANCELLATIONS', 'Cancellations'],
  ['RETURNS', 'Returns'],
  ['REFUNDS', 'Refunds'],
  ['REPLACEMENTS', 'Replacements'],
]

export function AdminOrderManagement() {
  const [searchParams, setSearchParams] = useSearchParams()
  const rawTab = (searchParams.get('tab') || 'ORDERS').toUpperCase()
  const activeTab = ORDER_TABS.some(([key]) => key === rawTab) ? rawTab : 'ORDERS'

  const setActiveTab = key => {
    setSearchParams(prev => {
      const next = new URLSearchParams(prev)
      if (key === 'ORDERS') {
        next.delete('tab')
      } else {
        next.set('tab', key)
      }
      return next
    })
  }

  return (
    <div className="space-y-5">
      <PageHead
        icon="cart"
        title="Order Management"
        sub="Manage customer orders, cancellations, returns, refunds and replacements."
      />

      <div className="border-b border-gray-200">
        <div className="flex flex-wrap gap-6">
          {ORDER_TABS.map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setActiveTab(key)}
              className={`border-b-2 px-2 py-3 text-sm font-medium transition ${
                activeTab === key
                  ? 'border-primary text-primary'
                  : 'border-transparent text-gray-500 hover:text-gray-800'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {activeTab === 'ORDERS' && <AdminOrders embedded />}
      {activeTab === 'CANCELLATIONS' && <AdminCancellations embedded />}
      {activeTab === 'RETURNS' && <AdminReturns embedded />}
      {activeTab === 'REFUNDS' && <AdminRefunds embedded />}
      {activeTab === 'REPLACEMENTS' && <AdminReplacements embedded />}
    </div>
  )
}

export default AdminOrderManagement
