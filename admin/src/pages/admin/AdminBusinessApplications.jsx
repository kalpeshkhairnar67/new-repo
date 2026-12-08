
import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  getBusinessApplicationsApi,
  getBusinessApplicationApi,
  approveBusinessApplicationApi,
  rejectBusinessApplicationApi,
} from '../../services/adminBusinessService'

const STATUSES = [
  'ALL',
  'PENDING',
  'DOCUMENT_REVIEW_PENDING',
  'UNDER_DOCUMENT_REVIEW',
  'CORRECTION_REQUIRED',
  'APPROVED',
  'REJECTED',
]

const statusLabel = value =>
  String(value || 'UNKNOWN')
    .toLowerCase()
    .replaceAll('_', ' ')
    .replace(/\b\w/g, c => c.toUpperCase())

const getRows = response => {
  if (Array.isArray(response)) return response
  if (Array.isArray(response?.content)) return response.content
  if (Array.isArray(response?.data)) return response.data
  if (Array.isArray(response?.data?.content)) return response.data.content
  if (Array.isArray(response?.applications)) return response.applications
  return []
}

const getError = error =>
  error?.message || 'Something went wrong. Please try again.'

function StatusBadge({ status }) {
  const value = String(status || '').toUpperCase()

  const color =
    value === 'APPROVED'
      ? 'bg-green-100 text-green-700'
      : value === 'REJECTED'
        ? 'bg-red-100 text-red-700'
        : value === 'CORRECTION_REQUIRED'
          ? 'bg-orange-100 text-orange-700'
          : 'bg-amber-100 text-amber-800'

  return (
    <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${color}`}>
      {statusLabel(value)}
    </span>
  )
}

function DetailRow({ label, value }) {
  return (
    <div className="border-b border-gray-100 py-3">
      <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
        {label}
      </p>
      <p className="mt-1 break-words text-sm font-medium text-gray-800">
        {value || 'Not provided'}
      </p>
    </div>
  )
}

export default function AdminBusinessApplications() {
  const [applications, setApplications] = useState([])
  const [selected, setSelected] = useState(null)
  const [filter, setFilter] = useState('ALL')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [detailLoading, setDetailLoading] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [rejectReason, setRejectReason] = useState('')
  const [showReject, setShowReject] = useState(false)

  const loadApplications = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const response = await getBusinessApplicationsApi(filter)
      setApplications(getRows(response))
    } catch (err) {
      setError(getError(err))
    } finally {
      setLoading(false)
    }
  }, [filter])

  useEffect(() => {
    loadApplications()
  }, [loadApplications])

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase()

    if (!term) return applications

    return applications.filter(item =>
      [
        item.name,
        item.email,
        item.phone,
        item.businessName,
        item.businessType,
        item.registrationNo,
      ]
        .filter(Boolean)
        .some(value => String(value).toLowerCase().includes(term)),
    )
  }, [applications, search])

  const openApplication = async item => {
    const id = item.id ?? item.applicationId

    if (!id) {
      setError('Application ID is missing from the server response.')
      return
    }

    setSelected(item)
    setShowReject(false)
    setRejectReason('')
    setDetailLoading(true)
    setError('')
    setSuccess('')

    try {
      const response = await getBusinessApplicationApi(id)
      setSelected(response?.data ?? response)
    } catch (err) {
      setError(getError(err))
    } finally {
      setDetailLoading(false)
    }
  }

  const refreshSelected = async () => {
    await loadApplications()

    if (selected) {
      const id = selected.id ?? selected.applicationId

      try {
        const response = await getBusinessApplicationApi(id)
        setSelected(response?.data ?? response)
      } catch {
        setSelected(null)
      }
    }
  }

  const approve = async () => {
    const id = selected?.id ?? selected?.applicationId
    if (!id || busy) return

    const confirmed = window.confirm(
      'Approve this business application? The applicant will become eligible for the funding step.',
    )

    if (!confirmed) return

    setBusy(true)
    setError('')
    setSuccess('')

    try {
      await approveBusinessApplicationApi(id)
      setSuccess('Business application approved successfully.')
      setSelected(null)
      await loadApplications()
    } catch (err) {
      setError(getError(err))
    } finally {
      setBusy(false)
    }
  }

  const reject = async () => {
    const id = selected?.id ?? selected?.applicationId
    const reason = rejectReason.trim()

    if (!reason) {
      setError('Please enter a reason for rejection.')
      return
    }

    if (!id || busy) return

    setBusy(true)
    setError('')
    setSuccess('')

    try {
      await rejectBusinessApplicationApi(id, reason)
      setSuccess('Business application rejected.')
      setSelected(null)
      setShowReject(false)
      setRejectReason('')
      await loadApplications()
    } catch (err) {
      setError(getError(err))
    } finally {
      setBusy(false)
    }
  }

  const documents = selected?.documents || selected?.businessDocuments || []

  return (
    <div className="min-h-screen bg-[#F8F7FA] p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl space-y-6">

        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-medium text-[#B5245F]">
              ADMINISTRATION
            </p>
            <h1 className="mt-1 text-2xl font-bold text-gray-900">
              Business applications
            </h1>
            <p className="mt-1 text-sm text-gray-500">
              Review business registrations and manage approval decisions.
            </p>
          </div>

          <button
            onClick={loadApplications}
            disabled={loading}
            className="rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
          >
            {loading ? 'Refreshing...' : 'Refresh applications'}
          </button>
        </div>

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {success && (
          <div className="rounded-xl border border-green-200 bg-green-50 p-3 text-sm text-green-700">
            {success}
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-gray-100 bg-white p-5">
            <p className="text-sm text-gray-500">Total applications loaded</p>
            <p className="mt-2 text-3xl font-bold text-gray-900">
              {applications.length}
            </p>
          </div>

          <div className="rounded-2xl border border-gray-100 bg-white p-5">
            <p className="text-sm text-gray-500">Awaiting review</p>
            <p className="mt-2 text-3xl font-bold text-amber-600">
              {applications.filter(a =>
                ['DOCUMENT_REVIEW_PENDING', 'UNDER_DOCUMENT_REVIEW'].includes(
                  String(a.status).toUpperCase(),
                ),
              ).length}
            </p>
          </div>

          <div className="rounded-2xl border border-gray-100 bg-white p-5">
            <p className="text-sm text-gray-500">Approved</p>
            <p className="mt-2 text-3xl font-bold text-green-600">
              {applications.filter(
                a => String(a.status).toUpperCase() === 'APPROVED',
              ).length}
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-gray-100 bg-white p-4 sm:p-5">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search applicant, email or business..."
              className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#B5245F] lg:max-w-md"
            />

            <select
              value={filter}
              onChange={e => setFilter(e.target.value)}
              className="rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-[#B5245F]"
            >
              {STATUSES.map(status => (
                <option key={status} value={status}>
                  {status === 'ALL' ? 'All applications' : statusLabel(status)}
                </option>
              ))}
            </select>
          </div>

          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[750px] text-left">
              <thead>
                <tr className="border-b border-gray-100 text-xs uppercase tracking-wide text-gray-400">
                  <th className="px-3 py-3">Applicant</th>
                  <th className="px-3 py-3">Business</th>
                  <th className="px-3 py-3">Submitted</th>
                  <th className="px-3 py-3">Status</th>
                  <th className="px-3 py-3 text-right">Action</th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="5" className="px-3 py-12 text-center text-sm text-gray-500">
                      Loading applications...
                    </td>
                  </tr>
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="px-3 py-12 text-center text-sm text-gray-500">
                      No business applications found.
                    </td>
                  </tr>
                ) : (
                  filtered.map(item => (
                    <tr
                      key={item.id ?? item.applicationId}
                      className="border-b border-gray-50 hover:bg-gray-50"
                    >
                      <td className="px-3 py-4">
                        <p className="font-semibold text-gray-900">{item.name}</p>
                        <p className="mt-1 text-xs text-gray-500">{item.email}</p>
                      </td>

                      <td className="px-3 py-4">
                        <p className="font-medium text-gray-800">{item.businessName}</p>
                        <p className="mt-1 text-xs text-gray-500">{item.businessType}</p>
                      </td>

                      <td className="px-3 py-4 text-sm text-gray-500">
                        {item.createdAt
                          ? new Date(item.createdAt).toLocaleDateString()
                          : '—'}
                      </td>

                      <td className="px-3 py-4">
                        <StatusBadge status={item.status} />
                      </td>

                      <td className="px-3 py-4 text-right">
                        <button
                          onClick={() => openApplication(item)}
                          className="rounded-lg bg-[#B5245F] px-4 py-2 text-xs font-semibold text-white hover:bg-[#971B4D]"
                        >
                          Review
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {selected && (
          <div className="fixed inset-0 z-50 bg-black/40">
            <div className="ml-auto flex h-full w-full max-w-3xl flex-col bg-white shadow-2xl">

              <div className="flex items-start justify-between border-b border-gray-100 p-5 sm:p-6">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#B5245F]">
                    Application review
                  </p>
                  <h2 className="mt-1 text-xl font-bold text-gray-900">
                    {selected.businessName || 'Business application'}
                  </h2>
                  <div className="mt-2">
                    <StatusBadge status={selected.status} />
                  </div>
                </div>

                <button
                  onClick={() => setSelected(null)}
                  className="rounded-lg px-3 py-2 text-xl text-gray-400 hover:bg-gray-100"
                  aria-label="Close"
                >
                  ×
                </button>
              </div>

              {detailLoading ? (
                <div className="flex-1 p-12 text-center text-sm text-gray-500">
                  Loading application details...
                </div>
              ) : (
                <div className="flex-1 space-y-6 overflow-y-auto p-5 sm:p-6">

                  <section>
                    <h3 className="mb-2 font-semibold text-gray-900">
                      Applicant details
                    </h3>
                    <div className="grid gap-x-8 sm:grid-cols-2">
                      <DetailRow label="Owner / authorised person" value={selected.name} />
                      <DetailRow label="Email" value={selected.email} />
                      <DetailRow label="Phone" value={selected.phone} />
                      <DetailRow label="Application ID" value={selected.id ?? selected.applicationId} />
                    </div>
                  </section>

                  <section>
                    <h3 className="mb-2 font-semibold text-gray-900">
                      Business details
                    </h3>
                    <div className="grid gap-x-8 sm:grid-cols-2">
                      <DetailRow label="Business name" value={selected.businessName} />
                      <DetailRow label="Business type" value={selected.businessType} />
                      <DetailRow label="Registration number" value={selected.registrationNo} />
                      <DetailRow label="GSTIN" value={selected.gstin} />
                      <DetailRow label="Address" value={selected.address} />
                      <DetailRow label="City" value={selected.city} />
                      <DetailRow label="State" value={selected.state} />
                      <DetailRow label="Country" value={selected.country} />
                    </div>
                  </section>

                  <section>
                    <h3 className="mb-3 font-semibold text-gray-900">
                      Uploaded documents
                    </h3>

                    {documents.length === 0 ? (
                      <p className="rounded-xl bg-gray-50 p-4 text-sm text-gray-500">
                        No document information was returned by the API.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {documents.map((doc, index) => (
                          <div
                            key={doc.id ?? index}
                            className="flex flex-col justify-between gap-3 rounded-xl border border-gray-100 p-4 sm:flex-row sm:items-center"
                          >
                            <div>
                              <p className="text-sm font-semibold text-gray-800">
                                {statusLabel(doc.docType || doc.type || doc.documentType)}
                              </p>
                              <p className="mt-1 text-xs text-gray-500">
                                {doc.originalName || doc.fileName || 'Uploaded document'}
                              </p>
                            </div>

                            {doc.url || doc.downloadUrl ? (
                              <a
                                href={doc.url || doc.downloadUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="text-sm font-semibold text-[#B5245F] hover:underline"
                              >
                                View document
                              </a>
                            ) : (
                              <span className="text-xs text-gray-400">
                                Document URL unavailable
                              </span>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </section>

                  {selected.rejectionReason && (
                    <div className="rounded-xl bg-red-50 p-4">
                      <p className="text-sm font-semibold text-red-800">
                        Previous rejection reason
                      </p>
                      <p className="mt-1 text-sm text-red-700">
                        {selected.rejectionReason}
                      </p>
                    </div>
                  )}

                  {showReject && (
                    <section className="rounded-xl border border-red-200 bg-red-50 p-4">
                      <label className="text-sm font-semibold text-red-800">
                        Reason for rejection
                      </label>
                      <textarea
                        value={rejectReason}
                        onChange={e => setRejectReason(e.target.value)}
                        rows={3}
                        maxLength={500}
                        placeholder="Explain what needs to be corrected..."
                        className="mt-2 w-full rounded-lg border border-red-200 bg-white p-3 text-sm outline-none focus:border-red-400"
                      />
                      <p className="mt-1 text-right text-xs text-gray-400">
                        {rejectReason.length}/500
                      </p>
                    </section>
                  )}
                </div>
              )}

              {!detailLoading && (
                <div className="sticky bottom-0 flex flex-col gap-3 border-t border-gray-100 bg-white p-5 sm:flex-row sm:justify-end sm:p-6">
                  <button
                    onClick={() => setSelected(null)}
                    disabled={busy}
                    className="rounded-xl border border-gray-200 px-5 py-3 text-sm font-semibold text-gray-600 hover:bg-gray-50"
                  >
                    Close
                  </button>

                  {showReject ? (
                    <>
                      <button
                        onClick={() => setShowReject(false)}
                        disabled={busy}
                        className="rounded-xl border border-gray-200 px-5 py-3 text-sm font-semibold text-gray-600"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={reject}
                        disabled={busy}
                        className="rounded-xl bg-red-600 px-5 py-3 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                      >
                        {busy ? 'Processing...' : 'Confirm rejection'}
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        onClick={() => setShowReject(true)}
                        disabled={busy || selected.status === 'APPROVED'}
                        className="rounded-xl border border-red-200 px-5 py-3 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
                      >
                        Request rejection
                      </button>

                      <button
                        onClick={approve}
                        disabled={
                          busy ||
                          !['EMAIL_VERIFIED', 'DOCUMENT_REVIEW_PENDING', 'UNDER_DOCUMENT_REVIEW'].includes(
                            String(selected.status).toUpperCase(),
                          )
                        }
                        className="rounded-xl bg-[#B5245F] px-5 py-3 text-sm font-semibold text-white hover:bg-[#971B4D] disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {busy ? 'Processing...' : 'Approve application'}
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
