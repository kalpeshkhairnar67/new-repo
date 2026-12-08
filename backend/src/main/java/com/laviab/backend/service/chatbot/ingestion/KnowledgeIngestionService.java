
package com.laviab.backend.service.chatbot.ingestion;

import com.laviab.backend.config.chatbot.ChatbotProperties;
import com.laviab.backend.entity.KnowledgeDocument;
import com.laviab.backend.service.chatbot.ChatbotProviderRegistry;
import com.laviab.backend.service.chatbot.retrieval.EmbeddingProvider;
import com.laviab.backend.service.chatbot.retrieval.VectorStore;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class KnowledgeIngestionService {

    private final ChatbotProviderRegistry providerRegistry;
    private final ContentNormalizerService normalizerService;
    private final TextChunkingService chunkingService;
    private final ChatbotProperties chatbotProperties;

    public KnowledgeIngestionService(
            ChatbotProviderRegistry providerRegistry,
            ContentNormalizerService normalizerService,
            TextChunkingService chunkingService,
            ChatbotProperties chatbotProperties
    ) {
        this.providerRegistry = providerRegistry;
        this.normalizerService = normalizerService;
        this.chunkingService = chunkingService;
        this.chatbotProperties = chatbotProperties;
    }

    /**
     * Synchronizes one knowledge document.
     *
     * Returns the number of vectors inserted.
     * Inactive documents have their existing vectors deleted.
     */
    public int ingest(KnowledgeDocument document) {
        validateDocument(document);

        VectorStore vectorStore =
                providerRegistry.getVectorStore();

        Long numericSourceId = parseSourceId(document.sourceId());

        if (!document.active()) {
            vectorStore.deleteBySource(
                    document.sourceType(),
                    numericSourceId
            );

            return 0;
        }

        String normalizedContent =
                normalizerService.normalize(document.content());

        if (normalizedContent.isBlank()) {
            vectorStore.deleteBySource(
                    document.sourceType(),
                    numericSourceId
            );

            return 0;
        }

        List<TextChunkingService.Chunk> chunks =
                chunkingService.chunk(normalizedContent);

        if (chunks.isEmpty()) {
            vectorStore.deleteBySource(
                    document.sourceType(),
                    numericSourceId
            );

            return 0;
        }

        EmbeddingProvider embeddingProvider =
                providerRegistry.getEmbeddingProvider();

        List<String> chunkContents = new ArrayList<>();

        for (TextChunkingService.Chunk chunk : chunks) {
            String contentWithTitle =
                    buildChunkContent(document.title(), chunk.content());

            chunkContents.add(contentWithTitle);
        }

        List<float[]> embeddings =
                embeddingProvider.embedBatch(chunkContents);

        validateEmbeddings(
                embeddings,
                chunkContents.size(),
                embeddingProvider.dimensions()
        );

        List<VectorStore.VectorRecord> vectors =
                new ArrayList<>();

        for (int i = 0; i < chunks.size(); i++) {
            TextChunkingService.Chunk chunk = chunks.get(i);

            String vectorId =
                    buildVectorId(document, chunk.index());

            Map<String, Object> metadata =
                    buildMetadata(
                            document,
                            chunk.index(),
                            chunkContents.get(i)
                    );

            vectors.add(
                    new VectorStore.VectorRecord(
                            vectorId,
                            embeddings.get(i),
                            chunkContents.get(i),
                            metadata
                    )
            );
        }

        /*
         * Embeddings are generated before deleting old vectors.
         * This avoids deleting the existing content if embedding
         * generation fails.
         */
        vectorStore.deleteBySource(
                document.sourceType(),
                numericSourceId
        );

        upsertInBatches(vectorStore, vectors);

        return vectors.size();
    }

    private void validateDocument(KnowledgeDocument document) {
        if (document == null) {
            throw new IllegalArgumentException(
                    "Knowledge document cannot be null."
            );
        }

        if (document.sourceType() == null
                || document.sourceType().isBlank()) {
            throw new IllegalArgumentException(
                    "Knowledge document source type is required."
            );
        }

        if (document.sourceId() == null
                || document.sourceId().isBlank()) {
            throw new IllegalArgumentException(
                    "Knowledge document source ID is required."
            );
        }

        if (document.content() == null) {
            throw new IllegalArgumentException(
                    "Knowledge document content cannot be null."
            );
        }
    }

    private Long parseSourceId(String sourceId) {
        try {
            return Long.valueOf(sourceId);
        } catch (NumberFormatException exception) {
            throw new IllegalArgumentException(
                    "Knowledge source ID must be numeric: " + sourceId,
                    exception
            );
        }
    }

    private String buildChunkContent(
            String title,
            String chunkContent
    ) {
        if (title == null || title.isBlank()) {
            return chunkContent;
        }

        return "Document: " + title.trim()
                + "\n\n"
                + chunkContent;
    }

    private String buildVectorId(
            KnowledgeDocument document,
            int chunkIndex
    ) {
        return document.sourceType().toLowerCase()
                + "-"
                + document.sourceId()
                + "-"
                + chunkIndex;
    }

    private Map<String, Object> buildMetadata(
            KnowledgeDocument document,
            int chunkIndex,
            String content
    ) {
        Map<String, Object> metadata = new LinkedHashMap<>();

        if (document.metadata() != null) {
            metadata.putAll(document.metadata());
        }

        // Standard fields are written last to prevent metadata
        // from overriding the ingestion system's access controls.
        metadata.put("sourceType", document.sourceType());
        metadata.put("sourceId", document.sourceId());
        metadata.put(
                "title",
                document.title() == null ? "" : document.title()
        );
        metadata.put("roleAudience", document.roleAudience());
        metadata.put("isActive", true);
        metadata.put("chunkIndex", chunkIndex);
        metadata.put("content", content);

        return metadata;
    }

    private void validateEmbeddings(
            List<float[]> embeddings,
            int expectedCount,
            int expectedDimensions
    ) {
        if (embeddings == null || embeddings.size() != expectedCount) {
            throw new IllegalStateException(
                    "Embedding count mismatch. Expected "
                            + expectedCount
                            + " but received "
                            + (embeddings == null ? 0 : embeddings.size())
            );
        }

        for (int i = 0; i < embeddings.size(); i++) {
            float[] embedding = embeddings.get(i);

            if (embedding == null
                    || embedding.length != expectedDimensions) {
                throw new IllegalStateException(
                        "Invalid embedding dimensions at index "
                                + i
                                + ". Expected "
                                + expectedDimensions
                                + " but received "
                                + (embedding == null
                                ? 0
                                : embedding.length)
                );
            }
        }
    }

    private void upsertInBatches(
            VectorStore vectorStore,
            List<VectorStore.VectorRecord> vectors
    ) {
        int batchSize =
                chatbotProperties.getIngestion().getBatchSize();

        if (batchSize <= 0) {
            throw new IllegalStateException(
                    "Chatbot ingestion batch size must be greater than zero."
            );
        }

        for (int start = 0; start < vectors.size(); start += batchSize) {
            int end = Math.min(start + batchSize, vectors.size());

            List<VectorStore.VectorRecord> batch =
                    vectors.subList(start, end);

            vectorStore.upsert(batch);
        }
    }
}
