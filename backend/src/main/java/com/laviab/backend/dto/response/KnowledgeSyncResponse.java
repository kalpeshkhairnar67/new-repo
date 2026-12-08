
package com.laviab.backend.dto.response;

import java.time.LocalDateTime;
import java.util.Map;

public record KnowledgeSyncResponse(
        String status,
        String message,
        LocalDateTime startedAt,
        LocalDateTime completedAt,
        int totalDocuments,
        int activeDocuments,
        int inactiveDocuments,
        int vectorsUpserted,
        Map<String, Integer> documentsByType,
        String error
) {
    public KnowledgeSyncResponse {
        documentsByType = documentsByType == null
                ? Map.of()
                : Map.copyOf(documentsByType);
    }
}
