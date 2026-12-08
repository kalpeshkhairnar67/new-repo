import { useEffect, useState } from 'react'
import { Badge, Btn, Card } from '../../components/ui'
import { BookingInvoice } from '../../components/BookingInvoice'
import { getMyServiceBookingsApi } from '../../services/serviceRegistrationService'

const formatDate = value => {
  if (!value) return '—'
  const date = new Date(value.length === 10 ? `${value}T00:00:00` : value)
  return Number.isNaN(date.getTime())
    ? String(value)
    : date.toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
}

export function MyServices() {
  const [bookings, setBookings] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [activeInvoice, setActiveInvoice] = useState(null)

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')
    getMyServiceBookingsApi()
      .then(data => {
        if (active) setBookings(Array.isArray(data) ? data : [])
      })
      .catch(err => {
        if (active) setError(err?.message || 'Unable to load service bookings.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  return (
    <div>
      <h1 className="mb-1 text-2xl font-bold text-gray-900">Service Bookings</h1>
      <p className="mb-5 text-sm text-gray-500">
        View your service appointments and download invoices.
      </p>

      {error && (
        <p className="mb-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
          {error}
        </p>
      )}

      {loading ? (
        <Card className="p-10 text-center text-sm text-gray-500">
          Loading your service bookings...
        </Card>
      ) : bookings.length === 0 ? (
        <Card className="p-10 text-center">
          <h2 className="text-lg font-semibold text-gray-900">
            No service bookings yet
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            Your service bookings and invoices will appear here.
          </p>
          <div className="mt-5">
            <Btn to="/services">Explore services</Btn>
          </div>
        </Card>
      ) : (
        <div className="space-y-3">
          {bookings.map(booking => {
            const reference = booking.registrationNo || `#${booking.id}`
            return (
              <Card key={reference} className="p-4">
                <article className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-semibold text-gray-900">
                        {booking.serviceName || 'Service booking'}
                      </h3>
                      <Badge s={booking.registrationStatus || 'PENDING'} />
                    </div>
                    <p className="mt-1 text-xs text-gray-500">
                      Ref: {reference}
                      {booking.serviceDate
                        ? ` · Appointment: ${formatDate(booking.serviceDate)}`
                        : ''}
                    </p>
                    <p className="mt-1 text-sm text-gray-600">
                      Amount: ₹
                      {Number(booking.amount || 0).toLocaleString('en-IN', {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                      {' · '}Payment: {booking.paymentStatus || 'PENDING'}
                    </p>
                  </div>

                  <Btn
                    type="button"
                    variant="outline"
                    className="shrink-0"
                    onClick={() =>
                      setActiveInvoice({
                        registrationNumber: booking.registrationNo,
                        kind: 'service',
                      })
                    }
                  >
                    View invoice
                  </Btn>
                </article>
              </Card>
            )
          })}
        </div>
      )}

      {activeInvoice && (
        <BookingInvoice
          registrationNumber={activeInvoice.registrationNumber}
          kind={activeInvoice.kind}
          onClose={() => setActiveInvoice(null)}
        />
      )}
    </div>
  )
}
