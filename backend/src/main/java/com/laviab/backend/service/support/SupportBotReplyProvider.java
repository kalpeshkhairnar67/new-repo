package com.laviab.backend.service.support;

/**
 * Integration boundary for the LuviaB chatbot/RAG provider.
 * Implement this interface with the approved model provider and LuviaB knowledge sources.
 * No external AI provider or knowledge base is assumed by this backend package.
 */
public interface SupportBotReplyProvider {
    BotReply answer(BotQuestion question);

    record BotQuestion(long customerId, long conversationId, String message, String category) {}
    record BotReply(String answer, boolean shouldEscalate, String sourceReference) {}
}
