import {Badge, Btn, Card, Table} from '../../components/ui'
import {useAuth} from '../../auth'
import {useEffect, useState} from 'react'
import {CompetitionInvoiceModal} from '../../components/CompetitionInvoice'
import {getMyRegistrationsApi} from '../../services/competitionService'

export function Registrations() {
  const {regs = []} = useAuth()
  const [serverRegistrations, setServerRegistrations] = useState([])
  const [loading, setLoading] = useState(true)
  const [activeInvoice, setActiveInvoice] = useState(null)

  useEffect(() => {
    getMyRegistrationsApi()
      .then(res => {
        if (Array.isArray(res)) {
          setServerRegistrations(res)
        }
      })
      .catch(err => {
        console.error('Failed to load my competition registrations:', err)
      })
      .finally(() => setLoading(false))
  }, [])

  // Combine backend registrations with any local ones
  const combinedList = [
    ...serverRegistrations.map(r => ({
      no: r.registrationNo,
      type: r.registrationType || 'Competition',
      name: r.competitionName || 'Competition',
      date: r.registeredAt ? new Date(r.registeredAt).toLocaleDateString('en-GB') : '-',
      status: r.status || 'PENDING',
      ref: r.paymentStatus === 'PAID' ? (r.paymentId || 'PAID') : r.ref,
      amount: r.amount,
      applicantName: r.applicantName,
      email: r.email,
      phone: r.phone,
      instituteName: r.instituteName,
    })),
    ...regs.filter(r => !serverRegistrations.some(s => s.registrationNo === r.no)),
  ]

  return (
    <div>
      <h1 className="mb-4 text-2xl font-bold">My Competitions</h1>
      {loading ? (
        <Card className="p-10 text-center text-sm text-gray-500">
          Loading registrations...
        </Card>
      ) : combinedList.length === 0 ? (
        <Card className="p-10 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-pink-50 text-xl text-primary">
            🏆
          </div>
          <h2 className="text-lg font-semibold text-gray-900">No registrations yet</h2>
          <p className="mt-1 text-sm text-gray-500">
            You haven't registered for any competitions or events yet.
          </p>
          <div className="mt-5">
            <Btn to="/competitions">Explore Competitions</Btn>
          </div>
        </Card>
      ) : (
        <Card className="p-4">
          <Table
            head={['Reg. no', 'Type', 'Name', 'Date', 'Status', 'Invoice']}
            rows={combinedList.map(r => [
              r.no,
              r.type,
              r.name,
              r.date,
              <Badge s={r.status} />,
              r.ref || r.status === 'CONFIRMED' || r.status === 'PAID'
                ? (
                  <button
                    type="button"
                    className="font-medium text-primary underline hover:text-secondary"
                    onClick={() => setActiveInvoice(r)}
                  >
                    View Invoice
                  </button>
                )
                : '—',
            ])}
          />
        </Card>
      )}

      {activeInvoice && (
        <CompetitionInvoiceModal
          registration={activeInvoice}
          onClose={() => setActiveInvoice(null)}
        />
      )}
    </div>
  )
}
