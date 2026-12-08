
package com.laviab.backend.dto.response;

public record ChatResponse(
        Long interactionId,
        String answer,
        String intent,
        String model,
        boolean knowledgeFound,
        String action,
        double confidence
) {
}
