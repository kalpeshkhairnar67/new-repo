
package com.laviab.backend.service.chatbot.ingestion;

import com.laviab.backend.entity.KnowledgeDocument;
import org.springframework.stereotype.Service;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class KnowledgeSyncService {

    private final KnowledgeSourceService knowledgeSourceService;
    private final KnowledgeIngestionService knowledgeIngestionService;

    public KnowledgeSyncService(
            KnowledgeSourceService knowledgeSourceService,
            KnowledgeIngestionService knowledgeIngestionService
    ) {
        this.knowledgeSourceService = knowledgeSourceService;
        this.knowledgeIngestionService = knowledgeIngestionService;
    }

    /**
     * Runs a full synchronization of the available knowledge sources.
     *
     * This method is synchronous. It can later be called by an admin
     * endpoint or by a background worker.
     */
    public synchronized SyncResult syncAllKnowledge() {
        List<KnowledgeDocument> documents =
                knowledgeSourceService.getAllKnowledgeDocuments();

        int activeDocuments = 0;
        int inactiveDocuments = 0;
        int vectorsUpserted = 0;

        Map<String, Integer> documentsByType =
                new LinkedHashMap<>();

        for (KnowledgeDocument document : documents) {
            documentsByType.merge(
                    document.sourceType(),
                    1,
                    Integer::sum
            );

            if (document.active()) {
                activeDocuments++;
            } else {
                inactiveDocuments++;
            }

            int insertedVectors =
                    knowledgeIngestionService.ingest(document);

            vectorsUpserted += insertedVectors;
        }

        return new SyncResult(
                documents.size(),
                activeDocuments,
                inactiveDocuments,
                vectorsUpserted,
                documentsByType
        );
    }

    public record SyncResult(
            int totalDocuments,
            int activeDocuments,
            int inactiveDocuments,
            int vectorsUpserted,
            Map<String, Integer> documentsByType
    ) {
        public SyncResult {
            documentsByType = Map.copyOf(documentsByType);
        }
    }
}
