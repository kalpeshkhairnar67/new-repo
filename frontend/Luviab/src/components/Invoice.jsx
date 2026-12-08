import { A } from '../assets'
import { Badge, Btn } from './ui'
import { Icon } from './admin'
import { money, printInvoice } from '../billing'
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { api } from '../api'

const Row = ({ l, v, b, c = '' }) => (
  <div className={`flex justify-between gap-6 ${b ? 'font-bold' : ''} ${c}`}>
    <span className={b ? '' : 'text-gray-600'}>{l}</span>
    <span>{v}</span>
  </div>
)

export function InvoiceModal({ order, onClose, mode = 'buyer' }) {
  const [invoiceData, setInvoiceData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const orderNum = order?.orderNumber || order?.id

  useEffect(() => {
    // If order has full snapshot already passed (e.g. from Checkout or Orders), use it as fallback immediately
    if (order && (order.items || order.total || order.totalAmount)) {
      setInvoiceData(prev => prev || {
        invoiceNumber: order.orderNumber ? `INV-${order.orderNumber}` : (order.id ? `INV-${order.id}` : 'INV'),
        orderNumber: order.orderNumber || order.id,
        invoiceDate: order.placedAt || order.createdAt || order.date,
        orderStatus: order.orderStatus || order.status || 'PENDING',
        paymentStatus: order.paymentStatus || (order.paid ? 'PAID' : 'PENDING'),
        paymentMethod: order.paymentMethod || order.method || 'ONLINE',
        paymentReference: order.razorpayPaymentId || order.ref || '-',
        buyerName: order.shippingName || order.customer || 'Customer',
        buyerPhone: order.shippingPhone || order.phone || '',
        buyerEmail: order.shippingEmail || order.email || '',
        buyerGstin: order.buyerGstin || '',
        shippingAddressLine1: order.shippingAddressLine1 || order.address || '',
        shippingCity: order.shippingCity || '',
        shippingState: order.shippingState || '',
        shippingPostalCode: order.shippingPostalCode || '',
        shippingCountry: order.shippingCountry || 'India',
        mrpTotal: Number(order.mrpTotal ?? 0),
        productDiscountAmount: Number(order.productDiscountAmount ?? 0),
        subtotal: Number(order.subtotal ?? (Number(order.mrpTotal ?? 0) - Number(order.productDiscountAmount ?? 0))),
        couponCode: order.couponCode,
        couponDiscountAmount: Number(order.couponDiscountAmount ?? 0),
        shippingCharge: Number(order.shippingCharge ?? 0),
        freeShipping: Boolean(order.freeShipping),
        walletAmountUsed: Number(order.walletAmountUsed ?? 0),
        taxableAmount: Number(order.taxableAmount ?? order.total ?? 0),
        cgstAmount: Number(order.cgstAmount ?? 0),
        sgstAmount: Number(order.sgstAmount ?? 0),
        igstAmount: Number(order.igstAmount ?? 0),
        taxAmount: Number(order.taxAmount ?? 0),
        totalAmount: Number(order.totalAmount ?? order.total ?? 0),
        items: (order.items || []).map(i => ({
          itemId: i.id,
          productName: i.productName || i.name || 'Product',
          variantName: i.variantName || i.sizeLabel || i.size,
          hsnCode: i.hsnCode || '330499',
          quantity: i.quantity || i.q || 1,
          unitPrice: Number(i.unitPrice || i.price || 0),
          taxableAmount: Number(i.taxableAmount || (i.unitPrice || i.price || 0) * (i.quantity || i.q || 1)),
          lineTotal: Number(i.lineTotal || (i.unitPrice || i.price || 0) * (i.quantity || i.q || 1)),
        })),
      })
    }

    if (!orderNum) {
      setLoading(false)
      return
    }

    setLoading(true)
    const endpoint = mode === 'admin'
      ? `/api/admin/orders/${encodeURIComponent(orderNum)}/invoice`
      : `/api/customer/orders/${encodeURIComponent(orderNum)}/invoice`

    api(endpoint)
      .then(res => {
        setInvoiceData(res)
        setError('')
      })
      .catch(e => {
        // If customer invoice endpoint has an issue, do not block the user if snapshot exists
        if (order && (order.items || order.total || order.totalAmount)) {
          setError('')
        } else {
          setError(e.message || 'Could not load official tax invoice')
        }
      })
      .finally(() => setLoading(false))
  }, [orderNum, mode, order])

  useEffect(() => {
    const k = e => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', k)
    return () => document.removeEventListener('keydown', k)
  }, [onClose])

  const admin = mode === 'admin'
  const invNo = invoiceData?.invoiceNumber || `INV-${orderNum}`

  const sellerLegal = invoiceData?.sellerLegalName || 'Laviab Cosmetics Private Limited'
  const sellerAddr = invoiceData?.sellerAddress || 'Plot No. 42, Hinjawadi Phase 1, Pune, Maharashtra, 411057, India'
  const sellerGstin = invoiceData?.sellerGstin || ''

  const buyerName = invoiceData?.buyerName || order?.customer || order?.shippingName || 'Customer'
  const buyerPhone = invoiceData?.buyerPhone || order?.phone || order?.shippingPhone
  const buyerEmail = invoiceData?.buyerEmail || order?.email || order?.shippingEmail
  const buyerGstin = invoiceData?.buyerGstin
  const shippingAddress = invoiceData
    ? [
      invoiceData.shippingAddressLine1,
      invoiceData.shippingAddressLine2,
      invoiceData.shippingLandmark,
      invoiceData.shippingCity,
      invoiceData.shippingState,
      invoiceData.shippingPostalCode,
      invoiceData.shippingCountry,
    ].filter(Boolean).join(', ')
    : order?.address

  const status = invoiceData?.orderStatus || order?.status || 'PENDING'
  const paymentStatus = invoiceData?.paymentStatus || (order?.paid ? 'PAID' : 'PENDING')
  const paymentMethod = invoiceData?.paymentMethod || order?.paymentMethod || order?.method || 'WALLET'
  const rawPayRef = invoiceData?.paymentReference || order?.razorpayPaymentId || order?.ref
  const walletTxRef = invoiceData?.walletTransactionReference || order?.walletTransactionReference
  const paymentRef = rawPayRef && rawPayRef !== '-' && rawPayRef !== 'null' ? rawPayRef : ''

  const items = invoiceData?.items || (order?.items || []).map(i => ({
    itemId: i.id,
    productName: i.name,
    variantName: i.size,
    hsnCode: '330499',
    quantity: i.q || i.quantity || 1,
    unitPrice: i.price || i.unitPrice || 0,
    lineTotal: (i.price || i.unitPrice || 0) * (i.q || i.quantity || 1),
  }))

  const rawDate = invoiceData?.invoiceDate || order?.placedAt || order?.createdAt || order?.date
  const formatDateTime = dt => {
    if (!dt) return '-'
    const d = new Date(dt)
    if (isNaN(d.getTime())) return String(dt)
    const datePart = d.toLocaleDateString('en-GB', {day: '2-digit', month: 'short', year: 'numeric'})
    const timePart = d.toLocaleTimeString('en-US', {hour: 'numeric', minute: '2-digit', hour12: true}).toLowerCase()
    return `${datePart}, ${timePart}`
  }
  const formattedDateTime = formatDateTime(rawDate)

  const mrpTotal = Number(invoiceData?.mrpTotal ?? order?.mrpTotal ?? 0)
  const productDiscount = Number(invoiceData?.productDiscountAmount ?? order?.productDiscountAmount ?? 0)
  const subtotal = Number(invoiceData?.subtotal ?? order?.subtotal ?? (mrpTotal - productDiscount))
  const couponDiscount = Number(invoiceData?.couponDiscountAmount ?? order?.couponDiscountAmount ?? 0)
  const couponCode = invoiceData?.couponCode || order?.couponCode
  const shippingCharge = Number(invoiceData?.shippingCharge ?? order?.shippingCharge ?? 0)
  const taxableAmount = Number(invoiceData?.taxableAmount ?? order?.taxableAmount ?? subtotal)
  const cgstAmount = Number(invoiceData?.cgstAmount ?? order?.cgstAmount ?? 0)
  const sgstAmount = Number(invoiceData?.sgstAmount ?? order?.sgstAmount ?? 0)
  const igstAmount = Number(invoiceData?.igstAmount ?? order?.igstAmount ?? 0)
  const taxAmount = Number(invoiceData?.taxAmount ?? order?.taxAmount ?? 0)
  const walletAmountUsed = Number(invoiceData?.walletAmountUsed ?? order?.walletAmountUsed ?? 0)
  const totalAmount = Number(invoiceData?.totalAmount ?? order?.totalAmount ?? order?.total ?? 0)
  const amountPaidOnline = Math.max(0, totalAmount - walletAmountUsed)

  // Razorpay Gateway Fee deductions (Visible ONLY to Admin)
  const gatewayFee = Number(invoiceData?.paymentGatewayFee ?? 0)
  const gatewayTax = Number(invoiceData?.paymentGatewayTax ?? 0)
  const netSettlement = Number(invoiceData?.netSettlementAmount ?? (totalAmount - (gatewayFee + gatewayTax)))

  return createPortal(
    <div
      className="invoice-overlay fixed inset-0 z-[60] flex items-start justify-center overflow-y-auto bg-black/50 p-4"
      onMouseDown={e => e.target === e.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Invoice ${invNo}`}
        className="invoice-dialog my-6 w-full max-w-3xl rounded-2xl bg-white shadow-2xl"
      >
        <div className="invoice-toolbar flex items-center justify-between gap-3 border-b px-5 py-3">
          <div className="text-sm font-semibold text-[#2a1245]">
            Tax Invoice {invNo}
          </div>
          <div className="flex items-center gap-2">
            <Btn type="button" onClick={() => printInvoice(invNo)}>
              Download PDF / Print
            </Btn>
            <button
              type="button"
              aria-label="Close invoice"
              onClick={onClose}
              className="rounded-full p-2 text-gray-400 hover:bg-gray-100"
            >
              <Icon n="x" />
            </button>
          </div>
        </div>

        {loading ? (
          <div className="py-20 text-center text-sm text-gray-500">Loading official invoice from server...</div>
        ) : error ? (
          <div className="p-8 text-center text-sm text-rose-600">{error}</div>
        ) : (
          <div id="invoice-print" className="p-6 sm:p-8">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-primary pb-5">
              <div>
                <div className="flex items-center gap-3">
                  <img src={A.emblem} alt="" className="h-14 w-auto" />
                  <span className="font-serif text-3xl font-semibold text-[#2a1245]">
                    LuviaB<span className="text-secondary">.ae</span>
                  </span>
                </div>
                <div className="mt-2 text-xs leading-relaxed text-gray-600">
                  <div className="font-semibold text-gray-800">{sellerLegal}</div>
                  <div>{sellerAddr}</div>
                  {sellerGstin && (
                    <div>
                      Seller GSTIN: <b>{sellerGstin}</b>
                    </div>
                  )}
                  {invoiceData?.sellerPan && <div>PAN: {invoiceData.sellerPan}</div>}
                </div>
              </div>
              <div className="text-right text-sm">
                <h2 className="text-2xl font-bold text-primary">TAX INVOICE</h2>
                <div className="mt-1 font-semibold">Invoice No: {invNo}</div>
                <div className="text-gray-500">Order: {orderNum}</div>
                <div className="text-gray-500">
                  Date: {formattedDateTime}
                </div>
                <div className="mt-1">
                  <Badge s={status} />
                </div>
              </div>
            </div>

            <div className="mt-5 grid gap-4 text-sm sm:grid-cols-2">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-gray-500">Billed & Shipped To</div>
                <div className="mt-1 font-semibold text-gray-900">{buyerName}</div>
                {shippingAddress && <div className="text-gray-600 text-xs mt-0.5">{shippingAddress}</div>}
                {buyerPhone && <div className="text-gray-600 text-xs mt-0.5">Phone: {buyerPhone}</div>}
                {buyerEmail && <div className="text-gray-600 text-xs mt-0.5">Email: {buyerEmail}</div>}
                {buyerGstin && (
                  <div className="mt-1 text-xs font-medium text-gray-800">
                    Buyer GSTIN: <b>{buyerGstin}</b>
                  </div>
                )}
              </div>
              <div className="sm:text-right">
                <div className="text-xs font-semibold uppercase tracking-wider text-gray-500">Payment Information</div>
                <div className="mt-1">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${paymentStatus === 'PAID'
                        ? 'bg-green-100 text-green-700'
                        : status === 'CANCELLED'
                          ? 'bg-red-100 text-red-700'
                          : 'bg-amber-100 text-amber-700'
                      }`}
                  >
                    {paymentStatus}
                  </span>
                </div>
                <div className="mt-1 text-gray-600 text-xs">Method: {paymentMethod}</div>
                {paymentRef && <div className="text-gray-600 text-xs">Online Payment Ref: {paymentRef}</div>}
                {walletTxRef && <div className="text-gray-600 text-xs">Wallet Tx Ref: {walletTxRef}</div>}
              </div>
            </div>

            <div className="mt-6 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-pink-50 text-xs text-gray-600">
                  <tr>
                    <th className="px-3 py-2 font-semibold">Item & Description</th>
                    <th className="px-3 py-2 font-semibold">HSN</th>
                    <th className="px-3 py-2 text-right font-semibold">Qty</th>
                    <th className="px-3 py-2 text-right font-semibold">Rate</th>
                    <th className="px-3 py-2 text-right font-semibold">Taxable</th>
                    <th className="px-3 py-2 text-right font-semibold">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((l, i) => (
                    <tr key={i} className="border-b border-gray-100">
                      <td className="px-3 py-2.5 font-medium">
                        {l.productName}
                        {l.variantName && l.variantName !== 'Standard' && (
                          <span className="block text-xs font-normal text-gray-500">Size: {l.variantName}</span>
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-xs text-gray-500">{l.hsnCode || '330499'}</td>
                      <td className="px-3 py-2.5 text-right">{l.quantity}</td>
                      <td className="px-3 py-2.5 text-right">{money(l.unitPrice)}</td>
                      <td className="px-3 py-2.5 text-right text-gray-600">{money(l.taxableAmount ?? l.lineTotal)}</td>
                      <td className="px-3 py-2.5 text-right font-medium">{money(l.lineTotal)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="ml-auto mt-4 w-full max-w-sm space-y-1.5 text-sm">
              {mrpTotal > 0 && <Row l="MRP total" v={money(mrpTotal)} />}
              {productDiscount > 0 && (
                <Row l="Product discount" v={`- ${money(productDiscount)}`} c="text-emerald-600" />
              )}
              {couponDiscount > 0 && (
                <Row
                  l={`Coupon discount ${couponCode ? `(${couponCode})` : ''}`}
                  v={`- ${money(couponDiscount)}`}
                  c="text-emerald-600 font-medium"
                />
              )}
              <Row l="Subtotal" v={money(subtotal)} />
              <Row l="Taxable amount" v={money(taxableAmount)} />
              {cgstAmount > 0 && <Row l="CGST (9%)" v={money(cgstAmount)} />}
              {sgstAmount > 0 && <Row l="SGST (9%)" v={money(sgstAmount)} />}
              {igstAmount > 0 && <Row l="IGST (18%)" v={money(igstAmount)} />}
              <Row l="Total GST" v={money(taxAmount)} />
              <Row
                l="Delivery charges"
                v={shippingCharge > 0 ? money(shippingCharge) : 'FREE'}
                c={shippingCharge === 0 ? 'text-emerald-700 font-medium' : ''}
              />
              <div className="border-t-2 border-primary pt-2 text-base">
                <Row l="Invoice Total" v={<span className="text-primary font-bold">{money(totalAmount)}</span>} b />
              </div>
              {walletAmountUsed > 0 && amountPaidOnline > 0 && (
                <div className="space-y-1 pt-1.5 text-xs border-t border-gray-100">
                  <Row l="Paid via LuviaB Wallet" v={money(walletAmountUsed)} />
                  <Row
                    l={paymentMethod === 'COD' ? 'Payable on Delivery (COD)' : 'Paid Online'}
                    v={money(amountPaidOnline)}
                  />
                </div>
              )}
            </div>

            {invoiceData?.totalAmountInWords && (
              <div className="mt-3 text-xs text-gray-500 italic">
                Amount in words: {invoiceData.totalAmountInWords}
              </div>
            )}

            <p className="mt-6 border-t pt-4 text-center text-xs text-gray-500">
              This is a system generated official GST tax invoice &middot; info@laviab.ae
            </p>
          </div>
        )}
      </div>
    </div>,
    document.body,
  )
}
