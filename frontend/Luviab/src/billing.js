import {products, sizeOf, competitions} from './data'
export const money = n => {
  const v = Math.round(Number(n) * 100) / 100
  return (
    '\u20b9' +
    v.toLocaleString('en-IN', {
      minimumFractionDigits: Number.isInteger(v) ? 0 : 2,
      maximumFractionDigits: 2,
    })
  )
}
export function printInvoice(invoiceNumber) {
  const previousTitle = document.title
  const fileName = String(invoiceNumber || 'Invoice').replace(
    /[\\/:*?"<>|]+/g,
    '-',
  )
  const restore = () => {
    document.title = previousTitle
    document.body.classList.remove('printing-invoice')
  }

  document.title = fileName
  document.body.classList.add('printing-invoice')
  window.addEventListener('afterprint', restore, {once: true})
  window.print()
}
// One invoice per order. Line rates come from the order itself (price at time of purchase).
export function invoiceOf(o, gstDefault = 18) {
  if (o.orderNumber && Array.isArray(o.items)) {
    const lines = o.items.map(i => ({
      id: i.productId ?? i.id,
      name: i.productName || `Product #${i.productId ?? i.id ?? ''}`,
      img: null,
      size: [i.variantName, i.sizeLabel].filter(Boolean).join(' · '),
      hsnCode: i.hsnCode,
      q: Number(i.quantity || 0),
      rate: Number(i.unitPrice || 0),
      amount: Number(i.lineTotal ?? i.lineSubtotal ?? 0),
    }))
    const productDiscount = Number(o.productDiscountAmount || 0)
    const couponDiscount = Number(o.couponDiscountAmount || 0)

    return {
      no: `INV-${o.orderNumber}`,
      order: o,
      backend: true,
      isGstInvoice: Boolean(o.buyerGstin),
      lines,
      sub: Number(o.mrpTotal ?? o.subtotal ?? 0),
      productDiscount,
      couponDiscount,
      discount: productDiscount + couponDiscount,
      subtotal: Number(o.subtotal || 0),
      taxable: Number(o.taxableAmount || 0),
      gstAmt: Number(o.taxAmount || 0),
      cgst: Number(o.cgstAmount || 0),
      sgst: Number(o.sgstAmount || 0),
      igst: Number(o.igstAmount || 0),
      shipping: Number(o.shippingCharge || 0),
      total: Number(o.totalAmount || 0),
    }
  }

  const gst = o.gst ?? gstDefault
  const lines = o.items.map(i => {
    const p = products.find(x => x.id === i.id)
    const rate = i.price ?? (p ? sizeOf(p, i.size).price : 0)
    return {
      id: i.id,
      name: p ? p.name : `Product #${i.id}`,
      img: p && p.img,
      size: i.size || '',
      hsnCode: '',
      q: i.q,
      rate,
      amount: rate * i.q,
    }
  })
  const sub = lines.reduce((a, l) => a + l.amount, 0)
  const discount = o.discount || 0,
    shipping = o.shipping || 0
  const taxable = sub - discount
  const gstAmt = +((taxable * gst) / 100).toFixed(2)
  const cgst = +(gstAmt / 2).toFixed(2)
  return {
    no: 'INV-' + String(o.id).replace(/\D/g, ''),
    order: o,
    gst,
    lines,
    sub,
    discount,
    shipping,
    taxable,
    gstAmt,
    cgst,
    sgst: +(gstAmt - cgst).toFixed(2),
    igst: 0,
    backend: false,
    isGstInvoice: false,
    total: +(taxable + gstAmt + shipping).toFixed(2),
  }
}
// Product-wise billing: how much each product has been billed (cancelled orders are not billed).
export function productBilling(orders, gstDefault = 18) {
  const m = new Map()
  orders
    .filter(o => o.status !== 'Cancelled')
    .forEach(o => {
      const inv = invoiceOf(o, gstDefault)
      inv.lines.forEach(l => {
        const r = m.get(l.id) || {
          id: l.id,
          name: l.name,
          img: l.img,
          orders: new Set(),
          units: 0,
          sub: 0,
          gst: 0,
          total: 0,
        }
        const g = +((l.amount * inv.gst) / 100).toFixed(2)
        r.orders.add(o.id)
        r.units += l.q
        r.sub += l.amount
        r.gst += g
        r.total += l.amount + g
        m.set(l.id, r)
      })
    })
  return [...m.values()].map(r => ({...r, orders: r.orders.size})).sort((a, b) => b.total - a.total)
}
export const billedTotal = (orders, gstDefault = 18) =>
  orders
    .filter(o => o.status !== 'Cancelled')
    .reduce((a, o) => a + invoiceOf(o, gstDefault).total, 0)
// Competition fee of a registration (older saved registrations get the fee from the competition list)
export const regAmount = r =>
  r.amount ??
  (r.type === 'Competition' ? (competitions.find(c => c.name === r.name) || {}).fee || 0 : 0)
// A competition fee counts as revenue once the registration is Confirmed or Approved
export const regCounts = r =>
  r.type === 'Competition' && ['Confirmed', 'Approved'].includes(r.status) && regAmount(r) > 0
const ts = d => {
  const t = Date.parse(d)
  return isNaN(t) ? 0 : t
}
// All money received: product orders (incl. GST, cancelled excluded) + competition fees
export function revenueRows(orders, regs, gstDefault = 18) {
  const a = orders
    .filter(o => o.status !== 'Cancelled')
    .map(o => ({
      kind: 'Product',
      date: o.date,
      ts: ts(o.date),
      ref: o.id,
      who: o.customer || 'Customer',
      detail: o.items
        .map(i => {
          const p = products.find(x => x.id === i.id)
          return `${p ? p.name : 'Product'} \u00d7 ${i.q}`
        })
        .join(', '),
      amount: invoiceOf(o, gstDefault).total,
      status: o.status,
      order: o,
    }))
  const b = regs
    .filter(regCounts)
    .map(r => ({
      kind: 'Competition',
      date: r.regDate || r.date,
      ts: ts(r.regDate || r.date),
      ref: r.no,
      who: r.applicant || '-',
      detail: r.name,
      amount: regAmount(r),
      status: r.status,
    }))
  return [...a, ...b].sort((x, y) => y.ts - x.ts)
}
