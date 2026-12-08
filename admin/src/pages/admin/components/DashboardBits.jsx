import {CardDetail} from '../../../components/admin'
import {InvoiceModal} from '../../../components/Invoice'
import {Link} from 'react-router-dom'
import {detailFor} from './detailFor'
import {useAuth} from '../../../auth'
import {useState, useEffect} from 'react'
import {api} from '../../../api'
import {getAdminOrdersApi} from '../../../services/orderService'

export const CardHead = ({title, to, link = 'View all'}) => (
  <div className="mb-3 flex items-center justify-between">
    <div className="text-base font-semibold text-[#2a1245]">{title}</div>
    {to && (
      <Link to={to} className="text-sm font-medium text-primary hover:underline">
        {link} &rarr;
      </Link>
    )}
  </div>
)

export function useDashboard(full = false) {
  const c = useAuth()
  const [sel, setSel] = useState('')
  const [inv, setInv] = useState(null)
  const [products, setProducts] = useState([])
  const [liveOrders, setLiveOrders] = useState([])

  useEffect(() => {
    api('/api/store/products')
      .then(result => setProducts(Object.values(result?.patch || {})))
      .catch(() => setProducts([]))

    getAdminOrdersApi()
      .then(res => {
        const mapped = (Array.isArray(res) ? res : []).map(o => ({
          id: o.orderNumber,
          customer: o.shippingName || 'Customer',
          phone: o.shippingPhone || '',
          email: o.shippingEmail || '',
          address: [o.shippingAddressLine1, o.shippingCity, o.shippingState].filter(Boolean).join(', '),
          date: o.placedAt ? new Date(o.placedAt).toLocaleDateString('en-GB', {day: '2-digit', month: 'short', year: 'numeric'}) : '',
          rawDate: o.placedAt || o.createdAt,
          total: Number(o.totalAmount || 0),
          status: o.orderStatus || 'PENDING',
          paid: o.paymentStatus === 'PAID',
          method: o.paymentMethod || 'ONLINE',
          ref: o.razorpayPaymentId || o.razorpayOrderId || '',
          items: (o.items || []).map(i => ({
            id: i.productId,
            name: i.productName,
            q: i.quantity,
            price: Number(i.unitPrice || 0),
            size: i.sizeLabel || i.variantName || 'Standard',
          })),
        }))
        setLiveOrders(mapped)
      })
      .catch(() => setLiveOrders([]))
  }, [])

  const toggle = k => setSel(s => (s === k ? '' : k))

  // Provide backend liveOrders for orders calculation
  const d = sel ? detailFor(sel, {...c, orders: liveOrders, products, sup: true, setInv, full}) : null

  const detail = d && (
    <CardDetail title={d.title} sub={d.sub} onClose={() => setSel('')}>
      {d.node}
    </CardDetail>
  )

  return {
    c: {...c, orders: liveOrders},
    sel,
    toggle,
    detail,
    invoice: inv && <InvoiceModal mode="admin" order={inv} onClose={() => setInv(null)} />,
  }
}

export const Hint = () => (
  <p className="-mt-3 mb-5 text-center text-xs text-gray-500">
    Click a card to see its table right here.
  </p>
)
