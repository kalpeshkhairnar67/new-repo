import { useCallback, useEffect, useMemo, useState } from 'react'
import { api } from '../../api'
import { Card } from '../../components/ui'

const round1 = v => Math.round(v * 10) / 10

export default function AdminChatbotEvaluation() {
  const [testCases, setTestCases] = useState([])
  const [defaultRole, setDefaultRole] = useState('CUSTOMER')
  const [defaultEmail, setDefaultEmail] = useState('')
  const [newQuestion, setNewQuestion] = useState('')
  const [newRole, setNewRole] = useState('')
  const [newEmail, setNewEmail] = useState('')
  const [savingCase, setSavingCase] = useState(false)
  const [showQuestions, setShowQuestions] = useState(false)
  const [running, setRunning] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [report, setReport] = useState(null)
  const [votes, setVotes] = useState({})

  const loadSuite = useCallback(async () => {
    setError('')
    try {
      const response = await api('/api/admin/chatbot/interactions/evaluate/cases')
      const list = response?.data ?? response
      setTestCases(Array.isArray(list) ? list : [])
    } catch (err) {
      setError(err?.message || 'Could not load evaluation questions file.')
    }
  }, [])

  useEffect(() => {
    loadSuite()
  }, [loadSuite])

  const addQuestionToFile = async event => {
    event.preventDefault()
    const q = newQuestion.trim()
    if (!q) return
    setSavingCase(true)
    setError('')
    setNotice('')
    try {
      const response = await api('/api/admin/chatbot/interactions/evaluate/cases', {
        method: 'POST',
        body: {
          question: q,
          role: newRole || null,
          email: newEmail.trim() || null,
        },
      })
      const updated = response?.data ?? response
      if (Array.isArray(updated)) setTestCases(updated)
      setNewQuestion('')
      setNewRole('')
      setNewEmail('')
      setNotice('Saved question to backend/scripts/chatbot-eval-questions.json.')
    } catch (err) {
      setError(err?.message || 'Could not save question to file.')
    } finally {
      setSavingCase(false)
    }
  }

  const runEvaluation = async () => {
    setRunning(true)
    setError('')
    setNotice('')
    setVotes({})
    try {
      const response = await api('/api/admin/chatbot/interactions/evaluate', {
        method: 'POST',
        body: {
          defaultRole,
          defaultEmail: defaultEmail.trim() || null,
        },
      })
      setReport(response?.data ?? response)
    } catch (err) {
      setError(err?.message || 'Could not run chatbot evaluation.')
    } finally {
      setRunning(false)
    }
  }

  const results = report?.results || []

  const metrics = useMemo(() => {
    let tp = 0
    let fp = 0
    let fn = 0
    let tn = 0
    let votedCount = 0

    results.forEach((row, idx) => {
      const vote = votes[idx]
      if (!vote) return
      votedCount++
      const answered = Boolean(row.botAnswered)
      const isCorrect = vote === 'CORRECT'
      if (answered && isCorrect) tp++
      else if (answered && !isCorrect) fp++
      else if (!answered && !isCorrect) fn++
      else tn++
    })

    const accuracy = votedCount === 0 ? 0 : round1(((tp + tn) * 100) / votedCount)
    const precision = tp + fp === 0 ? 0 : round1((tp * 100) / (tp + fp))
    const recall = tp + fn === 0 ? 0 : round1((tp * 100) / (tp + fn))
    const f1 =
      precision + recall === 0 ? 0 : round1((2 * precision * recall) / (precision + recall))

    return { tp, fp, fn, tn, votedCount, accuracy, precision, recall, f1 }
  }, [results, votes])

  const maxCell = Math.max(1, metrics.tp, metrics.fp, metrics.fn, metrics.tn)

  return (
    <div className="space-y-5">
      <Card className="rounded-xl p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-semibold text-gray-900">
              Chatbot Answer Evaluation &amp; Confusion Matrix
            </h3>
            <p className="mt-1 text-sm text-gray-500">
              Runs {testCases.length} questions from{' '}
              <code className="rounded bg-gray-100 px-1.5 py-0.5 text-xs">
                backend/scripts/chatbot-eval-questions.json
              </code>{' '}
              through the chatbot. Vote <strong>Correct</strong> or <strong>Wrong</strong> on each answer to plot the Confusion Matrix.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={defaultRole}
              onChange={e => setDefaultRole(e.target.value)}
              className="rounded-lg border border-gray-300 bg-white px-2.5 py-2 text-xs font-medium text-gray-700"
              title="Default role for questions without a per-question role"
            >
              <option value="CUSTOMER">Test as Customer</option>
              <option value="MERCHANT">Test as Merchant</option>
            </select>
            <input
              type="email"
              value={defaultEmail}
              onChange={e => setDefaultEmail(e.target.value)}
              placeholder="Test user email (for orders, optional)"
              className="w-56 rounded-lg border border-gray-300 px-2.5 py-2 text-xs outline-none focus:border-primary"
            />
            <button
              type="button"
              onClick={loadSuite}
              disabled={running}
              className="rounded-lg border px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
            >
              Reload File
            </button>
            <button
              type="button"
              onClick={() => setShowQuestions(v => !v)}
              className="rounded-lg border px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50"
            >
              {showQuestions ? 'Hide Questions' : `View Questions (${testCases.length})`}
            </button>
            <button
              type="button"
              onClick={runEvaluation}
              disabled={running || testCases.length === 0}
              className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white shadow-sm hover:opacity-90 disabled:opacity-50"
            >
              {running ? 'Running Chatbot...' : `Run Evaluation (${testCases.length})`}
            </button>
          </div>
        </div>
      </Card>

      <Card className="rounded-xl p-5 shadow-sm space-y-3">
        <div>
          <h4 className="font-semibold text-gray-900">Add Question to Test File</h4>
          <p className="text-xs text-gray-500">
            Saves directly to <code className="rounded bg-gray-100 px-1 py-0.5">backend/scripts/chatbot-eval-questions.json</code>. The chatbot decides the route and answer automatically.
          </p>
        </div>
        <form onSubmit={addQuestionToFile} className="flex flex-wrap gap-2">
          <input
            type="text"
            value={newQuestion}
            onChange={e => setNewQuestion(e.target.value)}
            placeholder="Enter a customer or merchant question to test..."
            className="min-w-[240px] flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-primary"
          />
          <select
            value={newRole}
            onChange={e => setNewRole(e.target.value)}
            className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-primary"
          >
            <option value="">Default Role</option>
            <option value="CUSTOMER">CUSTOMER</option>
            <option value="MERCHANT">MERCHANT</option>
          </select>
          <input
            type="email"
            value={newEmail}
            onChange={e => setNewEmail(e.target.value)}
            placeholder="User email (optional, for order questions)"
            className="min-w-[220px] rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-primary"
          />
          <button
            type="submit"
            disabled={savingCase || !newQuestion.trim()}
            className="rounded-lg bg-gray-900 px-4 py-2 text-sm font-semibold text-white hover:bg-gray-800 disabled:opacity-50"
          >
            {savingCase ? 'Saving...' : '+ Add to File'}
          </button>
        </form>
        {notice && (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
            {notice}
          </div>
        )}
      </Card>

      {showQuestions && (
        <Card className="rounded-xl p-5 shadow-sm">
          <h4 className="mb-3 font-semibold text-gray-900">
            Questions in File ({testCases.length})
          </h4>
          <div className="max-h-60 overflow-y-auto rounded-xl border border-gray-100">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 bg-gray-50 text-gray-600">
                <tr>
                  <th className="px-3 py-2 font-semibold">#</th>
                  <th className="px-3 py-2 font-semibold">Question</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {testCases.map((tc, idx) => (
                  <tr key={`${tc.question}-${idx}`} className="hover:bg-gray-50/70">
                    <td className="px-3 py-2 text-gray-400">{idx + 1}</td>
                    <td className="px-3 py-2 text-gray-800">{tc.question}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {report && (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            <Card className="rounded-xl p-4 shadow-sm">
              <p className="text-xs text-gray-500">Voted</p>
              <p className="mt-1 text-2xl font-bold text-gray-900">
                {metrics.votedCount} / {results.length}
              </p>
            </Card>
            <Card className="rounded-xl p-4 shadow-sm">
              <p className="text-xs text-gray-500">Accuracy</p>
              <p className="mt-1 text-2xl font-bold text-gray-900">{metrics.accuracy}%</p>
            </Card>
            <Card className="rounded-xl p-4 shadow-sm">
              <p className="text-xs text-gray-500">Precision</p>
              <p className="mt-1 text-2xl font-bold text-emerald-700">{metrics.precision}%</p>
            </Card>
            <Card className="rounded-xl p-4 shadow-sm">
              <p className="text-xs text-gray-500">Recall</p>
              <p className="mt-1 text-2xl font-bold text-blue-700">{metrics.recall}%</p>
            </Card>
            <Card className="rounded-xl p-4 shadow-sm">
              <p className="text-xs text-gray-500">F1 Score</p>
              <p className="mt-1 text-2xl font-bold text-gray-900">{metrics.f1}%</p>
            </Card>
          </div>

          <Card className="rounded-xl p-5 shadow-sm">
            <h4 className="font-semibold text-gray-900">
              Confusion Matrix (Live from Your Votes)
            </h4>
            <p className="mt-1 text-xs text-gray-500">
              Vote <strong>Correct</strong> or <strong>Wrong</strong> below. TP = Answered &amp; Correct · FP = Answered &amp; Wrong · FN = Abstained &amp; Wrong · TN = Abstained &amp; Correct
            </p>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full max-w-xl border-collapse text-center text-xs">
                <thead>
                  <tr>
                    <th className="border border-gray-200 bg-gray-50 px-4 py-2 text-left font-semibold text-gray-600">
                      Human Ground Truth \ Bot Behavior
                    </th>
                    <th className="border border-gray-200 bg-gray-50 px-4 py-2 font-semibold text-gray-700">
                      Bot Answered
                    </th>
                    <th className="border border-gray-200 bg-gray-50 px-4 py-2 font-semibold text-gray-700">
                      Bot Abstained / Refused
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <th className="border border-gray-200 bg-gray-50 px-4 py-3 text-left font-semibold text-gray-700">
                      Should Answer
                    </th>
                    <td
                      style={{
                        backgroundColor: metrics.tp
                          ? `rgba(16, 185, 129, ${(0.15 + (metrics.tp / maxCell) * 0.65).toFixed(2)})`
                          : 'transparent',
                      }}
                      className="border border-gray-200 px-4 py-3 font-bold text-gray-900"
                    >
                      TP: {metrics.tp}
                    </td>
                    <td
                      style={{
                        backgroundColor: metrics.fn
                          ? `rgba(244, 63, 94, ${(0.15 + (metrics.fn / maxCell) * 0.65).toFixed(2)})`
                          : 'transparent',
                      }}
                      className="border border-gray-200 px-4 py-3 font-bold text-gray-900"
                    >
                      FN: {metrics.fn}
                    </td>
                  </tr>
                  <tr>
                    <th className="border border-gray-200 bg-gray-50 px-4 py-3 text-left font-semibold text-gray-700">
                      Should Abstain
                    </th>
                    <td
                      style={{
                        backgroundColor: metrics.fp
                          ? `rgba(244, 63, 94, ${(0.15 + (metrics.fp / maxCell) * 0.65).toFixed(2)})`
                          : 'transparent',
                      }}
                      className="border border-gray-200 px-4 py-3 font-bold text-gray-900"
                    >
                      FP: {metrics.fp}
                    </td>
                    <td
                      style={{
                        backgroundColor: metrics.tn
                          ? `rgba(16, 185, 129, ${(0.15 + (metrics.tn / maxCell) * 0.65).toFixed(2)})`
                          : 'transparent',
                      }}
                      className="border border-gray-200 px-4 py-3 font-bold text-gray-900"
                    >
                      TN: {metrics.tn}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </Card>

          <Card className="rounded-xl p-5 shadow-sm">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h4 className="font-semibold text-gray-900">
                Chatbot Responses — Vote on Each Answer ({results.length})
              </h4>
              <span className="text-xs text-gray-500">
                LLM calls: {report.llmCalls ?? 0} · Rate-limit fallbacks: {report.llmFallbacks ?? 0}
              </span>
            </div>
            <div className="space-y-3">
              {results.map((row, idx) => {
                const vote = votes[idx]
                return (
                  <div
                    key={idx}
                    className="rounded-xl border border-gray-200 bg-white p-4 text-sm space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-semibold text-gray-900">
                        {idx + 1}. {row.question}
                      </p>
                      <div className="flex items-center gap-2 text-[11px]">
                        <span className="rounded-full bg-gray-100 px-2.5 py-0.5 font-medium text-gray-600">
                          {row.intent} · {row.action}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 font-semibold ${
                            row.botAnswered
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-amber-50 text-amber-800'
                          }`}
                        >
                          {row.botAnswered ? 'Bot Answered' : 'Bot Abstained'}
                        </span>
                      </div>
                    </div>

                    <p className="whitespace-pre-wrap rounded-lg bg-gray-50 p-3 text-xs leading-5 text-gray-700">
                      {row.answer || '-'}
                    </p>

                    <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setVotes(v => ({ ...v, [idx]: 'CORRECT' }))}
                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                          vote === 'CORRECT'
                            ? 'bg-emerald-600 text-white'
                            : 'border border-gray-200 bg-white text-gray-700 hover:bg-emerald-50'
                        }`}
                      >
                        Correct
                      </button>
                      <button
                        type="button"
                        onClick={() => setVotes(v => ({ ...v, [idx]: 'WRONG' }))}
                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                          vote === 'WRONG'
                            ? 'bg-rose-600 text-white'
                            : 'border border-gray-200 bg-white text-gray-700 hover:bg-rose-50'
                        }`}
                      >
                        Wrong
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          </Card>
        </>
      )}
    </div>
  )
}
