
import { api } from '../api'

export const sendChatMessage = (question, conversationHistory = [], pageContext = null) => {
  return api('/api/chat', {
    method: 'POST',
    body: {
      question,
      conversationHistory,
      pageContext,
    },
  })
}

export const sendChatbotFeedback = (interactionId, rating, comment = '') =>
  api('/api/chat/feedback', {
    method: 'POST',
    body: { interactionId, rating, comment },
  })
