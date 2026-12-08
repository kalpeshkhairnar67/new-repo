
package com.laviab.backend.service.chatbot.retrieval;

import java.util.List;
import java.util.Map;

public interface VectorStore {

    record VectorRecord(
            String id,
            float[] embedding,
            String content,
            Map<String, Object> metadata
    ) {}

    record SearchResult(
            String id,
            String content,
            double score,
            Map<String, Object> metadata
    ) {}

    /**
     * Insert or update vectors.
     */
    void upsert(List<VectorRecord> vectors);

    /**
     * Search vectors by semantic similarity.
     */
    List<SearchResult> search(
            float[] embedding,
            int topK,
            Map<String, Object> filters
    );

    /**
     * Delete vectors belonging to a source.
     */
    void deleteBySource(
            String sourceType,
            Long sourceId
    );

    /**
     * Identify the active vector database provider.
     */
    String providerName();

    default boolean isAvailable() {
    return true;
}

boolean checkConnection();
}
