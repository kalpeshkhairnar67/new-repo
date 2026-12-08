
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../auth'
import { getToken } from '../../api'

import SupportConversations from './SupportConversations'
import SupportTickets from './SupportTickets'
import SupportChat from './SupportChat'

function SupportIcon({ name, className = 'h-5 w-5' }) {
  const paths = {
    chat: (
      <>
        <path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8v.5Z" />
        <path d="M8 11h8M8 15h5" />
      </>
    ),
    close: <path d="m18 6-12 12M6 6l12 12" />,
    headset: (
      <>
        <path d="M3 14v-3a9 9 0 0 1 18 0v3" />
        <path d="M5 14h2a2 2 0 0 1 2 2v3H7a4 4 0 0 1-4-4v-1ZM19 14h-2a2 2 0 0 0-2 2v3h2a4 4 0 0 0 4-4v-1Z" />
      </>
    ),
    history: (
      <>
        <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
        <path d="M3 3v5h5" />
        <path d="M12 7v5l4 2" />
      </>
    ),
    ticket: (
      <>
        <path d="M2 9a3 3 0 0 0 0 6v4h20v-4a3 3 0 0 1 0-6V5H2v4Z" />
        <path d="M13 5v2M13 11v2M13 17v2" />
      </>
    ),
    phone: (
      <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.4 19.4 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 2 .7 2.9a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.2-1.3a2 2 0 0 1 2.1-.5c.9.3 1.9.6 2.9.7a2 2 0 0 1 1.8 2.1Z" />
    ),
  }

  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  )
}

export default function SupportCentre({ orders = [] }) {
  const auth = useAuth()
  const user = auth?.user

  const accessToken =
    auth?.accessToken ||
    auth?.token ||
    auth?.jwt ||
    user?.accessToken ||
    user?.token ||
    getToken() ||
    ''

  const [chatOpen, setChatOpen] = useState(false)
  const [historyOpen, setHistoryOpen] = useState(false)
  const [chatTarget, setChatTarget] = useState({
    mode: 'new',
    conversationId: null,
    ticketNumber: '',
  })
  const [refreshKey, setRefreshKey] = useState(0)

  const supportPhone = import.meta.env.VITE_SUPPORT_PHONE || ''

  const refreshSupportData = useCallback(() => {
    setRefreshKey(previous => previous + 1)
  }, [])

  const openNewConversation = useCallback(() => {
    setChatTarget({ mode: 'new', conversationId: null, ticketNumber: '' })
    setChatOpen(true)
    setHistoryOpen(false)
  }, [])

  const openConversation = useCallback(conversationId => {
    setChatTarget({ mode: 'conversation', conversationId, ticketNumber: '' })
    setChatOpen(true)
    setHistoryOpen(false)
  }, [])

  const openTicket = useCallback(ticketNumber => {
    setChatTarget({ mode: 'ticket', conversationId: null, ticketNumber })
    setChatOpen(true)
    setHistoryOpen(false)
  }, [])

  const openNewTicket = useCallback(() => {
    setChatTarget({ mode: 'new_ticket', conversationId: null, ticketNumber: '' })
    setChatOpen(true)
    setHistoryOpen(false)
  }, [])

  const closeChat = useCallback(() => {
    setChatOpen(false)
  }, [])

  const toggleHistory = useCallback(() => {
    setHistoryOpen(prev => !prev)
  }, [])

  const viewTickets = useCallback(() => {
    setChatOpen(false)
    setHistoryOpen(false)
    window.setTimeout(() => {
      document.getElementById('support-tickets-heading')?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      })
    }, 100)
  }, [])

  // Close history drawer when clicking outside
  const historyRef = useRef(null)
  useEffect(() => {
    if (!historyOpen) return undefined
    const handler = e => {
      if (historyRef.current && !historyRef.current.contains(e.target)) {
        setHistoryOpen(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [historyOpen])

  useEffect(() => {
    if (!chatOpen && !historyOpen) return undefined
    const onKeyDown = event => {
      if (event.key === 'Escape') {
        if (historyOpen) setHistoryOpen(false)
        else setChatOpen(false)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [chatOpen, historyOpen])

  if (!user) {
    return (
      <main className="min-h-[70vh] bg-gradient-to-b from-pink-50 via-white to-white px-4 py-14">
        <div className="mx-auto max-w-xl rounded-3xl border border-pink-100 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-pink-50 text-primary">
            <SupportIcon name="headset" className="h-7 w-7" />
          </div>

          <h1 className="mt-5 text-2xl font-bold text-[#2a1245]">
            LuviaB Support Centre
          </h1>

          <p className="mt-2 text-sm leading-6 text-gray-500">
            Please sign in to view your conversations and support tickets.
          </p>

          <Link
            to="/login"
            className="mt-6 inline-flex rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-white transition hover:opacity-90"
          >
            Sign in to continue
          </Link>
        </div>
      </main>
    )
  }

  return (
    <main className="min-h-screen bg-gradient-to-b from-pink-50/70 via-white to-white pb-16">
      {/* Hero section */}
      <section className="border-b border-pink-100 bg-gradient-to-r from-[#fff0f5] via-[#fff7fb] to-[#f7f1ff]">
        <div className="mx-auto max-w-7xl px-4 py-9 sm:px-6 lg:px-8 lg:py-12">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">
                LuviaB customer care
              </p>

              <h1 className="mt-3 text-3xl font-bold tracking-tight text-[#2a1245] sm:text-4xl">
                How can we help you?
              </h1>

              <p className="mt-3 max-w-xl text-sm leading-6 text-gray-600 sm:text-base">
                Get help with your orders, payments, wallet, bookings and
                account. Your conversations stay saved so you can return
                whenever you need.
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={openNewConversation}
                  className="rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:opacity-90"
                >
                  Start a conversation
                </button>

                <button
                  type="button"
                  onClick={toggleHistory}
                  className="flex items-center gap-2 rounded-xl border border-pink-200 bg-white px-5 py-3 text-sm font-semibold text-[#2a1245] shadow-sm transition hover:bg-pink-50"
                >
                  <SupportIcon name="history" className="h-4 w-4 text-primary" />
                  My past conversations
                </button>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-2xl border border-white bg-white/90 px-5 py-4 shadow-sm">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-pink-50 text-primary">
                <SupportIcon name="phone" />
              </span>

              <span>
                <span className="block text-xs text-gray-500">
                  Prefer to speak to us?
                </span>

                <span className="mt-0.5 block text-sm font-semibold text-[#2a1245]">
                  Call customer care
                </span>

                {supportPhone ? (
                  <a
                    href={`tel:${supportPhone}`}
                    className="block text-xs font-medium text-primary hover:underline"
                  >
                    {supportPhone}
                  </a>
                ) : (
                  <span className="block text-xs text-gray-500">
                    Phone support details will be available soon
                  </span>
                )}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Tickets section only — conversations are in the history drawer */}
      <section className="mx-auto max-w-7xl space-y-7 px-4 pt-8 sm:px-6 lg:px-8">
        <div id="support-tickets-heading" className="scroll-mt-6">
          <SupportTickets
            refreshKey={refreshKey}
            onOpenTicket={openTicket}
            onCreateTicket={openNewTicket}
          />
        </div>
      </section>

      {/* Fixed desktop support rail */}
      <div className="fixed right-0 top-1/2 z-40 hidden -translate-y-1/2 md:block">
        <div className="flex flex-col items-center gap-1 rounded-l-2xl border border-r-0 border-pink-200 bg-white p-2 shadow-[0_8px_35px_rgba(75,25,85,0.16)]">
          <button
            type="button"
            onClick={chatOpen ? closeChat : openNewConversation}
            aria-label="Open support chat"
            aria-expanded={chatOpen}
            className={`flex h-12 w-12 items-center justify-center rounded-xl transition ${chatOpen
              ? 'bg-[#32134f] text-white'
              : 'text-[#71346f] hover:bg-pink-50'
              }`}
          >
            <SupportIcon
              name={chatOpen ? 'close' : 'chat'}
              className="h-6 w-6"
            />
          </button>

          <span className="[writing-mode:vertical-rl] rotate-180 px-1 py-2 text-[10px] font-bold uppercase tracking-[0.16em] text-[#71346f]">
            Chat with us
          </span>

          <span className="my-1 h-px w-7 bg-pink-100" />

          {/* History icon button */}
          <button
            type="button"
            onClick={toggleHistory}
            aria-label="View past conversations"
            className={`flex h-10 w-10 items-center justify-center rounded-xl transition ${historyOpen
              ? 'bg-pink-100 text-primary'
              : 'text-[#71346f] hover:bg-pink-50'
              }`}
          >
            <SupportIcon name="history" />
          </button>

          <button
            type="button"
            onClick={viewTickets}
            aria-label="View support tickets"
            className="flex h-10 w-10 items-center justify-center rounded-xl text-[#71346f] transition hover:bg-pink-50"
          >
            <SupportIcon name="ticket" />
          </button>
        </div>
      </div>

      {/* Mobile floating launcher */}
      <button
        type="button"
        onClick={openNewConversation}
        aria-label="Open LuviaB support chat"
        className="fixed bottom-5 right-5 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-[#51205f] to-[#963d8b] text-white shadow-[0_8px_25px_rgba(81,32,95,0.35)] md:hidden"
      >
        <SupportIcon name="chat" className="h-6 w-6" />
      </button>

      {/* ── History drawer (slide in from right like AGY past conversations) ── */}
      {historyOpen && (
        <>
          <button
            type="button"
            aria-label="Close conversation history"
            onClick={() => setHistoryOpen(false)}
            className="fixed inset-0 z-40 bg-[#1d1025]/20"
          />
          <aside
            ref={historyRef}
            role="dialog"
            aria-modal="true"
            aria-label="Past conversations"
            className="fixed inset-y-0 right-0 z-50 flex w-full flex-col overflow-hidden bg-white shadow-2xl sm:w-[420px]"
          >
            {/* Drawer header */}
            <div className="flex shrink-0 items-center justify-between border-b border-pink-100 bg-gradient-to-r from-[#32134f] to-[#8b3d78] px-5 py-4 text-white">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/15">
                  <SupportIcon name="history" />
                </span>
                <div>
                  <p className="text-sm font-bold">Past Conversations</p>
                  <p className="mt-0.5 text-[11px] text-pink-100">
                    Resume or review previous chats
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setHistoryOpen(false)}
                aria-label="Close history"
                className="rounded-lg p-2 text-white/90 transition hover:bg-white/10"
              >
                <SupportIcon name="close" />
              </button>
            </div>

            {/* Conversation list inside drawer */}
            <div className="min-h-0 flex-1 overflow-y-auto bg-[#fffafd]">
              <SupportConversations
                refreshKey={refreshKey}
                onStartConversation={openNewConversation}
                onOpenConversation={openConversation}
                compact
              />
            </div>
          </aside>
        </>
      )}

      {/* ── Right-side chat drawer ── */}
      {chatOpen && (
        <>
          <button
            type="button"
            aria-label="Close support chat overlay"
            onClick={closeChat}
            className="fixed inset-0 z-40 bg-[#1d1025]/35"
          />

          <aside
            role="dialog"
            aria-modal="true"
            aria-label="LuviaB customer support chat"
            className="fixed inset-y-0 right-0 z-50 flex w-full flex-col overflow-hidden bg-white shadow-2xl sm:w-[540px] lg:w-[600px]"
          >
            <div className="flex shrink-0 items-center justify-between border-b border-pink-100 bg-gradient-to-r from-[#32134f] to-[#8b3d78] px-5 py-4 text-white">
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/15">
                  <SupportIcon name={chatTarget.mode === 'new_ticket' ? 'ticket' : 'headset'} />
                </span>

                <div className="min-w-0">
                  <p className="truncate text-sm font-bold">
                    {chatTarget.mode === 'new_ticket'
                      ? 'Create Support Ticket'
                      : chatTarget.mode === 'new'
                        ? 'New Conversation'
                        : chatTarget.ticketNumber
                          ? `Ticket ${chatTarget.ticketNumber}`
                          : 'LuviaB Support'}
                  </p>
                  <p className="mt-0.5 text-[11px] text-pink-100">
                    {chatTarget.mode === 'new_ticket'
                      ? 'Submit an issue to our support team'
                      : chatTarget.mode === 'new'
                        ? 'Start chatting with customer care'
                        : 'Customer Care'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1">
                {/* History icon only when in chat/conversation mode, not during ticket creation */}
                {chatTarget.mode !== 'new_ticket' && (
                  <button
                    type="button"
                    onClick={() => {
                      setChatOpen(false)
                      setTimeout(() => setHistoryOpen(true), 50)
                    }}
                    aria-label="View conversation history"
                    className="rounded-lg p-2 text-white/80 transition hover:bg-white/10"
                    title="Past conversations"
                  >
                    <SupportIcon name="history" className="h-4 w-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={closeChat}
                  aria-label="Close chat"
                  className="rounded-lg p-2 text-white/90 transition hover:bg-white/10"
                >
                  <SupportIcon name="close" />
                </button>
              </div>
            </div>

            <div className="min-h-0 flex-1 overflow-hidden">
              <SupportChat
                key={`${chatTarget.mode}-${chatTarget.conversationId || chatTarget.ticketNumber || 'new'}`}
                initialMode={chatTarget.mode}
                initialConversationId={chatTarget.conversationId}
                initialTicketNumber={chatTarget.ticketNumber}
                accessToken={accessToken}
                orders={orders}
                onDataChanged={refreshSupportData}
                onViewTickets={viewTickets}
              />
            </div>

            <div className="shrink-0 border-t border-gray-100 px-4 py-2 text-center text-[10px] text-gray-400">
              LuviaB Support · Conversations and escalated tickets are saved
            </div>
          </aside>
        </>
      )}
    </main>
  )
}
