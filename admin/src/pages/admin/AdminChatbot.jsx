
import { useCallback, useEffect, useRef, useState } from 'react'

import { Card } from '../../components/ui'
import { PageHead } from '../../components/admin'
import { api } from '../../api'

const SYNC_URL = '/api/admin/chatbot/knowledge/sync'
const STATUS_URL = '/api/admin/chatbot/knowledge/sync/status'

const getErrorMessage = error =>
  error?.message || 'Something went wrong. Please try again.'

const formatDate = value => {
  if (!value) return '-'

  const date = new Date(value)

  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleString('en-IN')
}

const STATUS_STYLES = {
  IDLE: 'bg-gray-100 text-gray-700',
  RUNNING: 'bg-blue-100 text-blue-700',
  COMPLETED: 'bg-green-100 text-green-700',
  FAILED: 'bg-red-100 text-red-700',
}

function StatusBadge({ status }) {
  const normalized = String(status || 'IDLE').toUpperCase()

  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
        STATUS_STYLES[normalized] || STATUS_STYLES.IDLE
      }`}
    >
      {normalized}
    </span>
  )
}

function StatCard({ label, value }) {
  return (
    <Card className="rounded-xl p-4 shadow-sm">
      <p className="text-sm text-gray-500">{label}</p>

      <p className="mt-2 text-2xl font-semibold text-gray-900">
        {value ?? 0}
      </p>
    </Card>
  )
}

export default function AdminChatbot() {
  const [syncStatus, setSyncStatus] = useState(null)
  const [loading, setLoading] = useState(true)
  const [starting, setStarting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [usageSummary, setUsageSummary] = useState(null)
  const [feedbackSummary, setFeedbackSummary] = useState(null)

  const pollingRef = useRef(null)

  const currentStatus = String(
    syncStatus?.status || 'IDLE'
  ).toUpperCase()

  const isRunning = currentStatus === 'RUNNING'

  // Load synchronization status
  const loadStatus = useCallback(async () => {
    try {
      const response = await api(STATUS_URL)

      setSyncStatus(response?.data ?? response)
      setError('')

      return response?.data ?? response
    } catch (err) {
      setError(getErrorMessage(err))
      return null
    } finally {
      setLoading(false)
    }
  }, [])

  // Stop automatic status polling
  const stopPolling = useCallback(() => {
    if (pollingRef.current) {
      clearInterval(pollingRef.current)
      pollingRef.current = null
    }
  }, [])

  // Poll backend every 2.5 seconds
  const startPolling = useCallback(() => {
    stopPolling()

    pollingRef.current = setInterval(async () => {
      try {
        const response = await api(STATUS_URL)
        const result = response?.data ?? response

        setSyncStatus(result)

        const status = String(
          result?.status || ''
        ).toUpperCase()

        if (status === 'COMPLETED') {
          stopPolling()
          setSuccess(
            'Knowledge synchronization completed successfully.'
          )
          setError('')
        }

        if (status === 'FAILED') {
          stopPolling()
          setError(
            result?.message || 'Knowledge synchronization failed.'
          )
          setSuccess('')
        }
      } catch (err) {
        stopPolling()
        setError(getErrorMessage(err))
      }
    }, 2500)
  }, [stopPolling])

  // Initial status request
  useEffect(() => {
    loadStatus()

    api('/api/admin/chatbot/interactions/summary')
      .then(response => setUsageSummary(response?.data ?? response ?? null))
      .catch(() => setUsageSummary(null))
    api('/api/admin/chatbot/interactions/feedback-summary')
      .then(response => setFeedbackSummary(response?.data ?? response ?? null))
      .catch(() => setFeedbackSummary(null))

    return () => stopPolling()
  }, [loadStatus, stopPolling])

  // Start or stop polling based on backend status
  useEffect(() => {
    if (isRunning) {
      startPolling()
    } else {
      stopPolling()
    }

    return () => stopPolling()
  }, [isRunning, startPolling, stopPolling])

  // Trigger knowledge synchronization
  const triggerSync = async () => {
    setStarting(true)
    setError('')
    setSuccess('')

    try {
      const response = await api(SYNC_URL, {
        method: 'POST',
      })

      const result = response?.data ?? response

      setSyncStatus(result)

      setSuccess(
        'Knowledge synchronization has been started.'
      )

      // Get latest backend status
      await loadStatus()
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setStarting(false)
    }
  }

  const documentsByType = syncStatus?.documentsByType || {}

  return (
    <div className="space-y-5">

      <PageHead
        icon="bot"
        title="Chatbot Knowledge"
        sub="Manage the knowledge synchronization used by the LuviaB AI chatbot."
      />

      {/* Error message */}
      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {/* Success message */}
      {success && (
        <div
          role="status"
          className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700"
        >
          {success}
        </div>
      )}

      {/* Synchronization control */}
      <Card className="rounded-xl p-5 shadow-sm">
        <h3 className="font-semibold text-gray-900">Usage summary</h3>
        <p className="mt-1 text-sm text-gray-500">Estimated Groq cost for the current month and all recorded interactions.</p>
        <p className="mt-2 text-sm text-gray-600">Feedback: {feedbackSummary?.helpful ?? 0} helpful, {feedbackSummary?.not_helpful ?? 0} not helpful ({Number(feedbackSummary?.helpful_percent || 0).toFixed(1)}% positive)</p>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-lg border border-green-100 bg-green-50 p-4">
            <p className="text-xs text-gray-500">This month</p>
            <p className="mt-1 text-xl font-semibold text-gray-900">${Number(usageSummary?.monthly?.monthly_estimated_cost_usd || 0).toFixed(4)}</p>
            <p className="text-sm text-gray-600">₹{Number(usageSummary?.monthly?.monthly_estimated_cost_inr || 0).toFixed(2)}</p>
          </div>
          <div className="rounded-lg border border-blue-100 bg-blue-50 p-4">
            <p className="text-xs text-gray-500">All recorded interactions</p>
            <p className="mt-1 text-xl font-semibold text-gray-900">${Number(usageSummary?.all_estimated_cost_usd || 0).toFixed(4)}</p>
            <p className="text-sm text-gray-600">₹{Number(usageSummary?.all_estimated_cost_inr || 0).toFixed(2)}</p>
          </div>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            ['Requests', usageSummary?.total_requests],
            ['LLM requests', usageSummary?.llm_requests],
            ['Direct requests', usageSummary?.direct_requests],
            ['Total tokens', usageSummary?.total_tokens],
            ['Average tokens', Math.round(Number(usageSummary?.average_tokens || 0))],
            ['Prompt tokens', usageSummary?.prompt_tokens],
            ['Completion tokens', usageSummary?.completion_tokens],
            ['Failed', usageSummary?.failed_requests],
          ].map(([label, value]) => (
            <div key={label} className="rounded-lg bg-gray-50 p-3">
              <p className="text-xs text-gray-500">{label}</p>
              <p className="mt-1 text-lg font-semibold text-gray-900">{value ?? 0}</p>
            </div>
          ))}
        </div>
      </Card>

      <Card className="rounded-xl p-5 shadow-sm">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">

          <div>
            <h2 className="text-lg font-semibold text-gray-900">
              Knowledge Base Synchronization
            </h2>

            <p className="mt-1 max-w-2xl text-sm text-gray-500">
              Sync active products, product FAQs, company FAQs
              and company policies from MySQL into Pinecone
              for chatbot retrieval.
            </p>
          </div>

          <button
            type="button"
            onClick={triggerSync}
            disabled={starting || isRunning || loading}
            className="inline-flex shrink-0 items-center justify-center rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-white shadow-sm hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {starting
              ? 'Starting...'
              : isRunning
                ? 'Synchronization Running...'
                : 'Sync Knowledge Now'}
          </button>

        </div>

        <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-gray-100 pt-4">

          <span className="text-sm font-medium text-gray-600">
            Current status:
          </span>

          <StatusBadge status={currentStatus} />

          {isRunning && (
            <span className="text-sm text-blue-600">
              Checking progress automatically...
            </span>
          )}

        </div>
      </Card>

      {/* Statistics */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">

        <StatCard
          label="Total documents"
          value={syncStatus?.totalDocuments}
        />

        <StatCard
          label="Active documents"
          value={syncStatus?.activeDocuments}
        />

        <StatCard
          label="Inactive documents"
          value={syncStatus?.inactiveDocuments}
        />

        <StatCard
          label="Vectors upserted"
          value={syncStatus?.vectorsUpserted}
        />

      </div>

      {/* Synchronization details */}
      <Card className="rounded-xl p-5 shadow-sm">

        <h3 className="font-semibold text-gray-900">
          Synchronization Details
        </h3>

        {loading ? (
          <p className="mt-4 text-sm text-gray-500">
            Loading synchronization status...
          </p>
        ) : (
          <div className="mt-4 grid gap-4 sm:grid-cols-2">

            <div>
              <p className="text-xs font-medium uppercase text-gray-400">
                Started at
              </p>

              <p className="mt-1 text-sm text-gray-700">
                {formatDate(syncStatus?.startedAt)}
              </p>
            </div>

            <div>
              <p className="text-xs font-medium uppercase text-gray-400">
                Completed at
              </p>

              <p className="mt-1 text-sm text-gray-700">
                {formatDate(syncStatus?.completedAt)}
              </p>
            </div>

            {syncStatus?.message && (
  <div className="sm:col-span-2">
    <p className="text-xs font-medium uppercase text-gray-400">
      Message
    </p>

    <p className="mt-1 break-words text-sm text-gray-700">
      {syncStatus.message}
    </p>
  </div>
)}

{syncStatus?.error && (
  <div className="sm:col-span-2 rounded-lg border border-red-200 bg-red-50 p-4">
    <p className="text-sm font-semibold text-red-800">
      Technical Error Details
    </p>

    <pre className="mt-2 whitespace-pre-wrap break-words text-xs text-red-700">
      {syncStatus.error}
    </pre>
  </div>
)}

          </div>
        )}

      </Card>

      {/* Documents by source */}
      <Card className="rounded-xl p-5 shadow-sm">

        <h3 className="font-semibold text-gray-900">
          Documents by Source
        </h3>

        {Object.keys(documentsByType).length === 0 ? (
          <p className="mt-3 text-sm text-gray-500">
            No document breakdown is available yet.
            Run a synchronization to populate this section.
          </p>
        ) : (
          <div className="mt-4 divide-y divide-gray-100">

            {Object.entries(documentsByType).map(([type, count]) => (
              <div
                key={type}
                className="flex items-center justify-between py-3"
              >
                <span className="text-sm font-medium text-gray-700">
                  {type.replaceAll('_', ' ')}
                </span>

                <span className="text-sm font-semibold text-gray-900">
                  {count}
                </span>
              </div>
            ))}

          </div>
        )}

      </Card>

      {/* Information */}
      <div className="rounded-lg border border-amber-200 bg-amber-50 p-4">

        <p className="text-sm font-semibold text-amber-800">
          Important
        </p>

        <p className="mt-1 text-sm text-amber-700">
          Run synchronization after adding or updating products,
          FAQs or company policies. The chatbot knowledge base
          is not automatically refreshed by this admin page.
        </p>

      </div>

    </div>
  )
}
