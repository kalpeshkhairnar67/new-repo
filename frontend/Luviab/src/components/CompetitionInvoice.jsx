import { A } from '../assets'
import { Badge, Btn } from './ui'
import { Icon } from './admin'
import { money, printInvoice } from '../billing'
import { useEffect } from 'react'
import { createPortal } from 'react-dom'

const Row = ({ l, v, b, c = '' }) => (
  <div className={`flex justify-between gap-6 ${b ? 'font-bold' : ''} ${c}`}>
    <span className={b ? '' : 'text-gray-600'}>{l}</span>
    <span>{v}</span>
  </div>
)

export function CompetitionInvoiceModal({ registration, onClose }) {
  useEffect(() => {
    const k = e => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', k)
    return () => document.removeEventListener('keydown', k)
  }, [onClose])

  if (!registration) return null

  const regNo = registration.no || registration.registrationNo || 'REG'
  const invNo = `INV-COMP-${regNo}`

  const sellerLegal = 'Laviab Cosmetics Private Limited'
  const sellerAddr = 'Plot No. 42, Hinjawadi Phase 1, Pune, Maharashtra, 411057, India'
  const sellerGstin = '27AAACL1234F1Z5'

  const applicantName = registration.name || registration.applicantName || 'Applicant'
  const applicantEmail = registration.email || '-'
  const applicantPhone = registration.phone || '-'
  const institute = registration.instituteName || registration.institute || '-'
  const compType = registration.type || registration.registrationType || 'Competition Entry'
  const compName = registration.compName || registration.competitionName || registration.name || 'Bridal & Makeup Competition'

  const rawDate = registration.regDate || registration.date || registration.registeredAt || new Date()
  const formatDateTime = dt => {
    if (!dt) return '-'
    const d = new Date(dt)
    if (isNaN(d.getTime())) return String(dt)
    const datePart = d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
    const timePart = d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true }).toLowerCase()
    return `${datePart}, ${timePart}`
  }
  const formattedDateTime = formatDateTime(rawDate)

  const amount = Number(registration.amount || 0)
  const paymentRef = registration.ref || registration.paymentId || registration.razorpayPaymentId || '-'
  const status = registration.status || (registration.ref ? 'CONFIRMED' : 'PENDING')
  const paymentStatus = registration.ref || status === 'CONFIRMED' || status === 'PAID' ? 'PAID' : 'PENDING'

  return createPortal(
    <div
      className="invoice-overlay fixed inset-0 z-[60] flex items-start justify-center overflow-y-auto bg-black/50 p-4"
      onMouseDown={e => e.target === e.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Receipt ${invNo}`}
        className="invoice-dialog my-6 w-full max-w-3xl rounded-2xl bg-white shadow-2xl"
      >
        <div className="invoice-toolbar flex items-center justify-between gap-3 border-b px-5 py-3">
          <div className="text-sm font-semibold text-[#2a1245]">
            Payment Receipt {invNo}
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

        <div id="invoice-print" className="p-6 sm:p-8">
          {/* Header */}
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
                <div>
                  GSTIN: <b>{sellerGstin}</b> &bull; PAN: <b>AAACL1234F</b>
                </div>
              </div>
            </div>
            <div className="text-right text-sm">
              <h2 className="text-2xl font-bold text-primary">PAYMENT RECEIPT</h2>
              <div className="mt-1 font-semibold">Receipt No: {invNo}</div>
              <div className="text-gray-500">Reg No: {regNo}</div>
              <div className="text-gray-500">Date: {formattedDateTime}</div>
              <div className="mt-1">
                <Badge s={status} />
              </div>
            </div>
          </div>

          {/* Participant & Payment Details */}
          <div className="mt-5 grid gap-4 text-sm sm:grid-cols-2">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                Registered Participant
              </div>
              <div className="mt-1 font-semibold text-gray-900">{applicantName}</div>
              {applicantEmail && <div className="mt-0.5 text-xs text-gray-600">Email: {applicantEmail}</div>}
              {applicantPhone && <div className="mt-0.5 text-xs text-gray-600">Phone: {applicantPhone}</div>}
              {institute !== '-' && (
                <div className="mt-0.5 text-xs text-gray-600">Institute / Academy: {institute}</div>
              )}
            </div>
            <div className="sm:text-right">
              <div className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                Payment Summary
              </div>
              <div className="mt-1">
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                    paymentStatus === 'PAID'
                      ? 'bg-green-100 text-green-700'
                      : 'bg-amber-100 text-amber-700'
                  }`}
                >
                  {paymentStatus}
                </span>
              </div>
              <div className="mt-1 text-xs text-gray-600">
                Payment Method: <b>{registration.ref ? 'Online (Razorpay)' : 'Digital Payment'}</b>
              </div>
              <div className="text-xs text-gray-600">
                Transaction ID: <span className="font-mono">{paymentRef}</span>
              </div>
            </div>
          </div>

          {/* Line item table */}
          <div className="mt-6 overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b bg-gray-50 text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                  <th className="py-2.5 pl-3">Item & Description</th>
                  <th className="py-2.5 text-center">Registration Type</th>
                  <th className="py-2.5 pr-3 text-right">Fee (₹)</th>
                </tr>
              </thead>
              <tbody className="divide-y text-gray-700">
                <tr>
                  <td className="py-3.5 pl-3">
                    <div className="font-semibold text-gray-900">{compName}</div>
                    <div className="text-xs text-gray-500">Participant registration fee & entry pass (Taxes included)</div>
                  </td>
                  <td className="py-3.5 text-center font-medium">{compType}</td>
                  <td className="py-3.5 pr-3 text-right font-semibold text-gray-900">
                    {money(amount)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Summary */}
          <div className="mt-6 flex flex-col justify-end gap-2 border-t pt-4 text-xs sm:text-sm sm:flex-row">
            <div className="w-full sm:max-w-xs space-y-2">
              <Row l="Registration Fee" v={money(amount)} />
              <Row l="Taxes (GST)" v="Inclusive" />
              <div className="my-1 border-t pt-1" />
              <Row l="Total Amount Paid" v={money(amount)} b c="text-base text-primary font-bold" />
            </div>
          </div>

          {/* Footer note */}
          <div className="mt-8 border-t pt-4 text-center text-xs text-gray-500">
            This is an electronically generated official receipt and registration confirmation.
            <br />
            For inquiries or schedule assistance, contact support@luviab.com or call +91 98765 43210.
          </div>
        </div>
      </div>
    </div>,
    document.body
  )
}
