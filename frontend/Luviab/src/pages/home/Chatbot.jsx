
import React, { useState } from 'react'
import { sendChatMessage, sendChatbotFeedback } from '../../services/chatbotService'

const cleanChatText = value => {
  let text = String(value || '').replace(/\\r\\n/g, '\n').replace(/\\n/g, '\n')
  text = text.replace(/^\s{0,3}#{1,6}\s+/gm, '')
  text = text.replace(/^\s*[-*+]\s+/gm, '• ')
  text = text.replace(/^\s*\d+\.\s+/gm, '• ')
  text = text.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
  text = text.replace(/`+/g, '')
  text = text.replace(/\*\*(.*?)\*\*/g, '$1')
  text = text.replace(/__(.*?)__/g, '$1')
  text = text.replace(/(?<!\*)\*(?!\*)(.*?)\*/g, '$1')
  text = text.replace(/(?<!_)_(?!_)(.*?)_/g, '$1')
  text = text.replace(/^\s*>\s?/gm, '')
  text = text.replace(/\\([*_])/g, '$1')
  return text.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim()
}

export default function Chatbot() {
  const [open, setOpen] = useState(false)
  const [message, setMessage] = useState('')
  const [messages, setMessages] = useState([
    {
      role: 'bot',
      text: 'Hello! Welcome to LuviaB. I’m your personal beauty assistant. How can I help you today?',
    },
  ])

  const suggestions = [
    'Recommend a lipstick',
    'Find products for oily skin',
    'Build my skincare routine',
    'Products for dry skin',
  ]


const [loading, setLoading] = useState(false)

const sendMessage = async (text = message) => {
  const value = text.trim()
  if (!value || loading) return

  const updatedMessages = [
    ...messages,
    { role: 'user', text: value },
  ]

  setMessages(updatedMessages)
  setMessage('')
  setLoading(true)

  try {
    const conversationHistory = updatedMessages
      .filter(item => item.role === 'user' || item.role === 'bot')
      .slice(-10)
      .map(item => ({
        role: item.role === 'bot' ? 'assistant' : 'user',
        content: item.text,
      }))

    let pageContext = null
    try {
      pageContext = JSON.parse(sessionStorage.getItem('lv_chatbot_page_context') || 'null')
    } catch { /* ignore invalid page context */ }

    const response = await sendChatMessage(
      value,
      conversationHistory.slice(0, -1),
      pageContext
    )

    setMessages(current => [
      ...current,
      {
        role: 'bot',
        text: cleanChatText(response.answer),
        interactionId: response.interactionId,
      },
    ])
  } catch (error) {
    console.error('Chatbot error:', error)

    setMessages(current => [
      ...current,
      {
        role: 'bot',
        text: 'Sorry, I could not process your request. Please try again.',
      },
    ])
  } finally {
    setLoading(false)
  }
}


  return (
    <div className="fixed bottom-10 right-6 z-[9999] flex flex-col items-end">

      {/* Chat Window */}
      {open && (
        <div className="
          mb-5 flex h-[min(600px,78vh)]
          w-[calc(100vw-2rem)] max-w-[390px]
          flex-col overflow-hidden
          rounded-[22px] border border-[#EAE5E8]
          bg-white shadow-[0_15px_60px_rgba(30,20,40,0.16)]
          animate-in fade-in slide-in-from-bottom-3
        ">

          {/* Header */}
          <div className="
            flex items-center justify-between
            bg-[#25213A] px-5 py-5
          ">
            <div className="flex items-center gap-3">
              <div className="
                flex h-11 w-11 items-center justify-center
                rounded-full bg-[#B99AAE]/20
                text-xl text-[#E8C9D9]
              ">
                ✧
              </div>

              <div>
                <h3 className="text-[15px] font-semibold tracking-wide text-white">
                  LuviaB Beauty Assistant
                </h3>
                <p className="mt-1 text-[11px] tracking-wide text-[#D2C5D1]">
                  YOUR PERSONAL BEAUTY GUIDE
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close chatbot"
              className="
                flex h-9 w-9 items-center justify-center
                rounded-full text-2xl text-white/80
                transition hover:bg-white/10 hover:text-white
              "
            >
              ×
            </button>
          </div>

          {/* Messages */}
          <div className="
            flex-1 space-y-5 overflow-y-auto
            bg-[#FCFAFB] p-5
          ">
            {messages.map((item, index) => (
              <div
                key={index}
                className={`flex items-end gap-2.5 ${
                  item.role === 'user'
                    ? 'justify-end'
                    : 'justify-start'
                }`}
              >
                {item.role === 'bot' && (
                  <div className="
                    flex h-8 w-8 shrink-0 items-center
                    justify-center rounded-full
                    bg-[#F0E7ED] text-[#8F627D]
                  ">
                    ✧
                  </div>
                )}

                <div className={`
                  max-w-[82%] rounded-2xl
                  px-4 py-3.5 text-[13px] leading-[1.7] whitespace-pre-line
                  ${
                    item.role === 'user'
                      ? 'rounded-br-md bg-[#786078] text-white'
                      : 'rounded-bl-md border border-[#EEE7EC] bg-white text-[#45404A] shadow-sm'
                  }
                `}>
                  <div>{item.text}</div>
                  {item.role === 'bot' && item.interactionId && (
                    <div className="mt-2 flex items-center gap-2 text-xs">
                      {item.feedback ? (
                        <span className="font-medium text-[#8F627D]">
                          {item.feedback === 1
                            // ? 'Thanks for your feedback · Marked helpful'
                            // : 'Thanks for your feedback · Marked not helpful'}
                              ? 'Thanks for your feedback'
                            : 'Thanks for your feedback'}
                        </span>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={async () => {
                              setMessages(prev =>
                                prev.map((m, i) =>
                                  i === index ? { ...m, feedback: 1 } : m,
                                ),
                              )
                              try {
                                await sendChatbotFeedback(item.interactionId, 1)
                              } catch {
                                setMessages(prev =>
                                  prev.map((m, i) =>
                                    i === index ? { ...m, feedback: null } : m,
                                  ),
                                )
                              }
                            }}
                            aria-label="Helpful"
                            className="rounded-lg border border-gray-200 px-2.5 py-1 text-gray-500 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700"
                          >
                            Helpful
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              setMessages(prev =>
                                prev.map((m, i) =>
                                  i === index ? { ...m, feedback: -1 } : m,
                                ),
                              )
                              try {
                                await sendChatbotFeedback(item.interactionId, -1)
                              } catch {
                                setMessages(prev =>
                                  prev.map((m, i) =>
                                    i === index ? { ...m, feedback: null } : m,
                                  ),
                                )
                              }
                            }}
                            aria-label="Not helpful"
                            className="rounded-lg border border-gray-200 px-2.5 py-1 text-gray-500 transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700"
                          >
                            Not helpful
                          </button>
                        </>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}
            {loading && (
  <div className="text-xs text-[#96758D]">
    LuviaB is typing...
  </div>
)}
            {/* Suggestions */}
            {messages.length === 1 && (
              <div className="space-y-3 pt-3">
                <p className="
                  text-[10px] font-semibold uppercase
                  tracking-[1.5px] text-[#A18B9A]
                ">
                  Explore what I can help with
                </p>

                {suggestions.map((item, index) => (
                  <button
                    key={index}
                    type="button"
                    onClick={() => sendMessage(item)}
                    className="
                      flex w-full items-center
                      justify-between gap-3
                      rounded-xl border border-[#EAE2E8]
                      bg-white px-4 py-3.5
                      text-left text-[12px] font-medium
                      text-[#514753]
                      transition duration-200
                      hover:border-[#B99AAE]
                      hover:bg-[#F8F3F6]
                    "
                  >
                    <span>{item}</span>
                    <span className="text-[#96758D]">→</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Input Area */}
          <div className="
            border-t border-[#EEE8EC]
            bg-white px-4 py-4
          ">
            <form
              onSubmit={e => {
                e.preventDefault()
                sendMessage()
              }}
              className="flex items-center gap-3"
            >
              <div className="
                flex min-w-0 flex-1 items-center
                rounded-xl border border-[#E7DFE5]
                bg-[#FBF9FA] px-4
                transition focus-within:border-[#A7839B]
              ">
                <input
                  type="text"
                  value={message}
                  onChange={e => setMessage(e.target.value)}
                  placeholder="Ask me anything..."
                  className="
                    min-w-0 flex-1 bg-transparent
                    py-3.5 text-[13px] text-[#39323C]
                    outline-none placeholder:text-[#AAA0A8]
                  "
                />
              </div>

              {/* Send Button */}
              <button
                type="submit"
                disabled={!message.trim() || loading}
                aria-label="Send message"
                className="
                  flex h-[46px] w-[46px] shrink-0
                  items-center justify-center
                  rounded-xl bg-[#786078]
                  text-white shadow-sm
                  transition duration-200
                  hover:bg-[#5F4B60]
                  disabled:cursor-not-allowed
                  disabled:opacity-40
                "
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-5 w-5"
                >
                  <path d="M22 2 11 13" />
                  <path d="m22 2-7 20-4-9-9-4Z" />
                </svg>
              </button>
            </form>

            <p className="
              mt-3 text-center text-[10px]
              tracking-wide text-[#B2A8AF]
            ">
              POWERED BY LuviaB BEAUTY
            </p>
          </div>
        </div>
      )}

      {/* Floating Logo Button */}
     {/* Floating Logo Button */}
{!open && (
  <button
    type="button"
    onClick={() => setOpen(true)}
    aria-label="Open beauty assistant"
    className="
      flex h-[48px] w-[48px]
      items-center justify-center
      rounded-full border border-[#EAE2E8]
      bg-white p-1.5
      shadow-[0_5px_22px_rgba(60,40,55,0.16)]
      transition duration-300
      hover:scale-105 hover:shadow-[0_8px_28px_rgba(60,40,55,0.22)]
      focus:outline-none focus:ring-2
      focus:ring-[#B99AAE] focus:ring-offset-2
    "
  >
    <img
      src="/images/emblem.png"
      alt="LuviaB Beauty Assistant"
      className="h-6 w-6 rounded-full object-contain"
    />
  </button>
)}

    </div>
  )
}
