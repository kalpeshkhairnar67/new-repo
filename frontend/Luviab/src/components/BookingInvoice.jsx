import {useCallback, useEffect, useState} from 'react'
import {createPortal} from 'react-dom'
import {getEventRegistrationInvoiceApi} from '../services/eventRegistrationService'
import {getServiceBookingInvoiceApi} from '../services/serviceRegistrationService'
import {printInvoice, money} from '../billing'
import {Badge, Btn} from './ui'
import {Icon} from './admin'
import {A} from '../assets'

const formatDate = value => {
  if (!value) return '—'
  const dateOnly = value.length === 10
  const date = new Date(dateOnly ? `${value}T00:00:00` : value)
  if (Number.isNaN(date.getTime())) return String(value)
  return dateOnly
    ? date.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
    : date.toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      })
}

const paymentMethodLabel = method => ({
  RAZORPAY: 'Online payment',
  WALLET: 'LuviaB Wallet',
  WALLET_RAZORPAY: 'LuviaB Wallet + online payment',
  FREE: 'No payment required',
}[method] || method || '—')

export function BookingInvoice({registrationNumber, kind, onClose}) {
  const [invoice, setInvoice] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadInvoice = useCallback(async () => {
    setLoading(true)
    setError('')
    setInvoice(null)
    try {
      const getInvoice = kind === 'service'
        ? getServiceBookingInvoiceApi
        : getEventRegistrationInvoiceApi
      const data = await getInvoice(registrationNumber)
      setInvoice(data)
    } catch (requestError) {
      setError(requestError.message || 'Unable to load the invoice.')
    } finally {
      setLoading(false)
    }
  }, [kind, registrationNumber])

  useEffect(() => {
    loadInvoice()
  }, [loadInvoice])

  useEffect(() => {
    const handleKeyDown = event => {
      if (event.key === 'Escape') onClose()
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  const invoiceNumber = invoice?.invoiceNumber || 'Booking invoice'

  return createPortal(
    <div
      className="invoice-overlay fixed inset-0 z-[60] flex items-start justify-center overflow-y-auto bg-black/50 p-4"
      onMouseDown={event => event.target === event.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={invoiceNumber}
        className="invoice-dialog my-6 w-full max-w-3xl rounded-2xl bg-white shadow-2xl"
      >
        <div className="invoice-toolbar flex items-center justify-between gap-3 border-b px-5 py-3">
          <div className="text-sm font-semibold text-[#2a1245]">
            {invoiceNumber}
          </div>
          <div className="flex items-center gap-2">
            {invoice && (
              <Btn type="button" onClick={() => printInvoice(invoiceNumber)}>
                Download PDF / Print
              </Btn>
            )}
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
          <p className="p-8 text-center text-sm text-gray-500">
            Loading your invoice...
          </p>
        ) : error ? (
          <div className="p-8 text-center">
            <p className="text-sm text-red-600">{error}</p>
            <Btn type="button" className="mt-4" onClick={loadInvoice}>
              Try again
            </Btn>
          </div>
        ) : invoice ? (
          <div id="invoice-print" className="p-6 sm:p-8">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-primary pb-5">
              <div>
                <div className="flex items-center gap-3">
                  <img src={A.emblem} alt="" className="h-14 w-auto" />
                  <span className="font-serif text-3xl font-semibold text-[#2a1245]">
                    {invoice.sellerTradeName || 'LuviaB.ae'}
                  </span>
                </div>
                <p className="mt-2 text-xs text-gray-600">
                  {invoice.sellerLegalName}
                </p>
                {invoice.sellerAddress && (
                  <p className="mt-1 max-w-xs text-xs text-gray-500">
                    {invoice.sellerAddress}
                  </p>
                )}
              </div>
              <div className="text-right text-sm">
                <h2 className="text-2xl font-bold text-primary">
                  BOOKING INVOICE
                </h2>
                <p className="mt-1 font-semibold">
                  Invoice: {invoice.invoiceNumber}
                </p>
                <p className="text-gray-500">
                  Reference: {invoice.registrationNumber}
                </p>
                <p className="text-gray-500">
                  Date: {formatDate(invoice.invoiceDate)}
                </p>
                <div className="mt-2">
                  <Badge s={invoice.registrationStatus || 'PENDING'} />
                </div>
              </div>
            </div>

            <div className="mt-5 grid gap-4 text-sm sm:grid-cols-2">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                  Customer
                </p>
                <p className="mt-1 font-semibold text-gray-900">
                  {invoice.customerName || 'Customer'}
                </p>
                {invoice.customerEmail && (
                  <p className="mt-1 text-xs text-gray-600">
                    {invoice.customerEmail}
                  </p>
                )}
                {invoice.customerPhone && (
                  <p className="mt-1 text-xs text-gray-600">
                    {invoice.customerPhone}
                  </p>
                )}
              </div>
              <div className="sm:text-right">
                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                  Payment
                </p>
                <p className="mt-1">
                  <Badge s={invoice.paymentStatus || 'PENDING'} />
                </p>
                <p className="mt-1 text-xs text-gray-600">
                  Method: {paymentMethodLabel(invoice.paymentMethod)}
                </p>
                {invoice.paymentReference && (
                  <p className="mt-1 break-all text-xs text-gray-600">
                    Payment reference: {invoice.paymentReference}
                  </p>
                )}
              </div>
            </div>

            <div className="mt-6 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-pink-50 text-xs text-gray-600">
                  <tr>
                    <th className="px-3 py-2 font-semibold">Description</th>
                    <th className="px-3 py-2 text-right font-semibold">Qty</th>
                    <th className="px-3 py-2 text-right font-semibold">Rate</th>
                    <th className="px-3 py-2 text-right font-semibold">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-b border-gray-100">
                    <td className="px-3 py-3">
                      <p className="font-semibold text-gray-900">
                        {invoice.itemName}
                      </p>
                      {invoice.bookingDate && (
                        <p className="mt-1 text-xs text-gray-500">
                          Booking: {formatDate(invoice.bookingDate)}
                          {invoice.bookingTime ? ` at ${invoice.bookingTime}` : ''}
                        </p>
                      )}
                    </td>
                    <td className="px-3 py-3 text-right">{invoice.quantity}</td>
                    <td className="px-3 py-3 text-right">
                      {money(invoice.unitPrice)}
                    </td>
                    <td className="px-3 py-3 text-right font-medium">
                      {money(invoice.amount)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="ml-auto mt-5 w-full max-w-sm space-y-2 border-t pt-4 text-sm">
              {Number(invoice.walletAmountUsed || 0) > 0 && (
                <div className="flex justify-between gap-4 text-gray-600">
                  <span>Wallet applied</span>
                  <span>{money(invoice.walletAmountUsed)}</span>
                </div>
              )}
              {Number(invoice.razorpayAmount || 0) > 0 && (
                <div className="flex justify-between gap-4 text-gray-600">
                  <span>Online payment</span>
                  <span>{money(invoice.razorpayAmount)}</span>
                </div>
              )}
              <div className="flex justify-between gap-4 font-semibold text-gray-900">
                <span>Total</span>
                <span>{money(invoice.amount)}</span>
              </div>
            </div>

            <p className="mt-8 border-t pt-4 text-center text-xs text-gray-500">
              System-generated booking invoice / receipt. Tax details are not included.
            </p>
          </div>
        ) : null}
      </div>
    </div>,
    document.body,
  )
}
