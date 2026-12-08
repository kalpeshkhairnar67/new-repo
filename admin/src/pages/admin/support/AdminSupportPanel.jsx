
import { useCallback, useEffect, useState } from 'react'
import {
  getAdminSupportDashboardApi,
  getAdminSupportAgentsApi,
} from '../../../services/adminSupportService'

import AdminSupportConversations from './AdminSupportConversations'
import AdminSupportWorkspace from './AdminSupportWorkspace'
import AdminSupportTickets from './AdminSupportTickets'

const tabs = ['Overview', 'Conversations', 'Tickets']

function StatCard({ label, value, description }) {
  return (
    <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
      <p className="text-sm font-medium text-gray-500">{label}</p>
      <p className="mt-3 text-3xl font-bold text-gray-900">{value ?? 0}</p>
      <p className="mt-1 text-xs text-gray-400">{description}</p>
    </div>
  )
}

export default function AdminSupportPanel() {
  const [tab, setTab] = useState('Overview')
  const [dashboard, setDashboard] = useState(null)
  const [agents, setAgents] = useState([])
  const [selectedConversationId, setSelectedConversationId] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)

  const refresh = useCallback(() => {
    setRefreshKey(value => value + 1)
  }, [])

  const loadOverview = useCallback(async () => {
    try {
      setLoading(true)
      setError('')

      const [dashboardData, agentData] = await Promise.all([
        getAdminSupportDashboardApi(),
        getAdminSupportAgentsApi(),
      ])

      setDashboard(dashboardData || null)
      setAgents(Array.isArray(agentData) ? agentData : [])
    } catch (err) {
      setError(err.message || 'Could not load Support Centre.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadOverview()
  }, [loadOverview, refreshKey])

  const counts = dashboard?.counts || {}

  if (selectedConversationId !== null) {
    return (
      <AdminSupportWorkspace
        conversationId={selectedConversationId}
        agents={agents}
        onBack={() => {
          setSelectedConversationId(null)
          refresh()
        }}
        onDataChanged={refresh}
      />
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">
            Customer operations
          </p>
          <h1 className="mt-1 text-2xl font-bold text-gray-900">
            Support Centre
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Manage customer conversations and formal support tickets.
          </p>
        </div>

        <button
          type="button"
          onClick={refresh}
          className="rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50"
        >
          Refresh
        </button>
      </div>

      <div className="flex gap-2 overflow-x-auto border-b border-gray-200">
        {tabs.map(item => (
          <button
            key={item}
            type="button"
            onClick={() => setTab(item)}
            className={`shrink-0 border-b-2 px-4 py-3 text-sm font-semibold transition ${
              tab === item
                ? 'border-primary text-primary'
                : 'border-transparent text-gray-500 hover:text-gray-900'
            }`}
          >
            {item}
          </button>
        ))}
      </div>

      {error && (
        <div className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {tab === 'Overview' && (
        <div className="space-y-6">
          {loading ? (
            <div className="rounded-2xl bg-white p-10 text-center text-sm text-gray-500">
              Loading Support Centre...
            </div>
          ) : (
            <>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard
                  label="Active conversations"
                  value={counts.active_conversations}
                  description="Currently ongoing"
                />
                <StatCard
                  label="Waiting for agent"
                  value={counts.waiting_for_agent}
                  description="Needs agent attention"
                />
                <StatCard
                  label="Open tickets"
                  value={counts.open_tickets}
                  description="Formal support cases"
                />
                <StatCard
                  label="Resolved tickets"
                  value={counts.resolved_tickets}
                  description="Marked as resolved"
                />
              </div>

              <div className="grid gap-5 xl:grid-cols-2">
                <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
                  <h2 className="font-bold text-gray-900">Conversation inbox</h2>
                  <p className="mt-1 text-sm text-gray-500">
                    Open customer chats and respond to ongoing requests.
                  </p>
                  <button
                    type="button"
                    onClick={() => setTab('Conversations')}
                    className="mt-5 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:opacity-90"
                  >
                    Open conversations
                  </button>
                </div>

                <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
                  <h2 className="font-bold text-gray-900">Ticket management</h2>
                  <p className="mt-1 text-sm text-gray-500">
                    Review escalated issues, priorities and resolutions.
                  </p>
                  <button
                    type="button"
                    onClick={() => setTab('Tickets')}
                    className="mt-5 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                  >
                    Open tickets
                  </button>
                </div>
              </div>

              <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
                <h2 className="font-bold text-gray-900">Support agents</h2>
                <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {agents.map(agent => (
                    <div
                      key={agent.id}
                      className="flex items-center gap-3 rounded-xl border border-gray-100 p-3"
                    >
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 font-bold text-primary">
                        {(agent.name || agent.email || 'A')
                          .charAt(0)
                          .toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-gray-800">
                          {agent.name || 'Support agent'}
                        </p>
                        <p className="truncate text-xs text-gray-500">
                          {agent.email}
                        </p>
                      </div>
                    </div>
                  ))}
                  {agents.length === 0 && (
                    <p className="text-sm text-gray-500">
                      No support agents returned.
                    </p>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {tab === 'Conversations' && (
        <AdminSupportConversations
          onView={id => setSelectedConversationId(id)}
          refreshKey={refreshKey}
        />
      )}

      {tab === 'Tickets' && (
        <AdminSupportTickets
          agents={agents}
          refreshKey={refreshKey}
          onDataChanged={refresh}
          onOpenConversation={id => setSelectedConversationId(id)}
        />
      )}
    </div>
  )
}
