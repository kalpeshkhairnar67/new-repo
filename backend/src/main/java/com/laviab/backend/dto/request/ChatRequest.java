
package com.laviab.backend.dto.request;

import java.util.List;

public record ChatRequest(
        String question,
        List<ConversationMessage> conversationHistory,
        PageContext pageContext
) {

    public record PageContext(Long productId, String productName) {}

    public record ConversationMessage(
            String role,
            String content
    ) {
    }
}
