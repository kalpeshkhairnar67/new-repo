
package com.laviab.backend.service.chatbot.retrieval;

import com.laviab.backend.config.chatbot.ChatbotProperties;
import com.laviab.backend.service.chatbot.ChatbotProviderRegistry;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Locale;
import java.util.Map;

@Service
public class KnowledgeRetrievalService {

    private final ChatbotProviderRegistry providerRegistry;
    private final ChatbotProperties chatbotProperties;

    public KnowledgeRetrievalService(
            ChatbotProviderRegistry providerRegistry,
            ChatbotProperties chatbotProperties
    ) {
        this.providerRegistry = providerRegistry;
        this.chatbotProperties = chatbotProperties;
    }

    /**
     * Retrieves relevant knowledge for the authenticated user's role.
     *
     * role must come from the backend authentication context,
     * never directly from an untrusted frontend request.
     */
    public List<VectorStore.SearchResult> retrieve(
            String query,
            String role
    ) {
        if (query == null || query.isBlank()) {
            throw new IllegalArgumentException(
                    "Knowledge retrieval query cannot be empty."
            );
        }

        if (role == null || role.isBlank()) {
            throw new IllegalArgumentException(
                    "User role is required for knowledge retrieval."
            );
        }

        String normalizedRole = role.trim().toUpperCase(Locale.ROOT);

        if (!normalizedRole.equals("CUSTOMER")
                && !normalizedRole.equals("MERCHANT")) {
            throw new IllegalArgumentException(
                    "Unsupported chatbot role: " + normalizedRole
            );
        }

        EmbeddingProvider embeddingProvider =
                providerRegistry.getEmbeddingProvider();

        VectorStore vectorStore =
                providerRegistry.getVectorStore();

        float[] queryEmbedding = embeddingProvider.embed(query);

        if (queryEmbedding == null || queryEmbedding.length == 0) {
            throw new IllegalStateException(
                    "Embedding provider returned an empty embedding."
            );
        }

        if (queryEmbedding.length != embeddingProvider.dimensions()) {
            throw new IllegalStateException(
                    "Embedding dimension mismatch. Expected "
                            + embeddingProvider.dimensions()
                            + " but received "
                            + queryEmbedding.length
            );
        }

        int topK = chatbotProperties.getRetrieval().getTopK();

        double scoreThreshold =
                chatbotProperties.getRetrieval().getScoreThreshold();

        /*
         * Documents must have:
         * isActive = true
         * roleAudience = CUSTOMER, MERCHANT or ALL
         *
         * The $in operator allows shared knowledge to be retrieved
         * by both customer and merchant users.
         */
        Map<String, Object> filters = Map.of(
                "isActive", true,
                "roleAudience", Map.of(
                        "$in",
                        List.of(normalizedRole, "ALL")
                )
        );

        List<VectorStore.SearchResult> results =
                vectorStore.search(
                        queryEmbedding,
                        topK,
                        filters
                );

        if (results == null || results.isEmpty()) {
            return List.of();
        }

        return results.stream()
                .filter(result -> result != null)
                .filter(result ->
                        result.score() >= scoreThreshold
                )
                .toList();
    }
}
