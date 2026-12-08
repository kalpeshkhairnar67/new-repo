
package com.laviab.backend.entity;

import java.util.Map;

public record KnowledgeDocument(
        String sourceType,
        String sourceId,
        String title,
        String content,
        String roleAudience,
        boolean active,
        Map<String, Object> metadata
) {
    public KnowledgeDocument {
        metadata = metadata == null ? Map.of() : Map.copyOf(metadata);
    }
}
