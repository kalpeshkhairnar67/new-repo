
package com.laviab.backend.service.chatbot;

import java.util.List;

public interface LlmProvider {

    record Message(
            String role,
            String content
    ) {}

    record GenerationRequest(
            List<Message> messages,
            Double temperature,
            Integer maxTokens
    ) {}

    record GenerationResponse(
            String content,
            String model,
            String finishReason,
            Integer promptTokens,
            Integer completionTokens
    ) {}

    /**
     * Generate an AI response.
     */
    GenerationResponse generate(GenerationRequest request);

    /**
     * Identify the active LLM provider.
     */
    String providerName();

    /**
     * Return the configured model name.
     */
    String modelName();


    default boolean isAvailable() {
    return true;
}
  boolean checkConnection();
}
