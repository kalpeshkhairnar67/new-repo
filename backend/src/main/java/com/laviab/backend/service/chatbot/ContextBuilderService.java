
package com.laviab.backend.service.chatbot;

import com.laviab.backend.service.chatbot.retrieval.VectorStore;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Map;

@Service
public class ContextBuilderService {

    private static final int MAX_CONTEXT_LENGTH = 12000;

    public String buildContext(
            List<VectorStore.SearchResult> results
    ) {
        if (results == null || results.isEmpty()) {
            return "No relevant knowledge was found in the knowledge base.";
        }

        StringBuilder context = new StringBuilder();
        int documentNumber = 1;

        for (VectorStore.SearchResult result : results) {
            if (result == null || result.content() == null
                    || result.content().isBlank()) {
                continue;
            }

            String document = buildDocument(
                    documentNumber,
                    result
            );

            if (context.length() + document.length() > MAX_CONTEXT_LENGTH) {
                break;
            }

            context.append(document).append("\n\n");
            documentNumber++;
        }

        if (context.isEmpty()) {
            return "No usable knowledge content was found.";
        }

        return context.toString().trim();
    }

    private String buildDocument(
            int documentNumber,
            VectorStore.SearchResult result
    ) {
        Map<String, Object> metadata = result.metadata();

        String sourceType = getMetadataValue(
                metadata,
                "sourceType"
        );

        String sourceId = getMetadataValue(
                metadata,
                "sourceId"
        );

        StringBuilder document = new StringBuilder();

        document.append("Knowledge item ")
                .append(documentNumber)
                .append("\n");

        if (!sourceType.isBlank()) {
            document.append("Source type: ")
                    .append(sourceType)
                    .append("\n");
        }

        if (!sourceId.isBlank()) {
            document.append("Source ID: ")
                    .append(sourceId)
                    .append("\n");
        }

        document.append("Relevance score: ")
                .append(result.score())
                .append("\n");

        document.append("Content:\n")
                .append(result.content().trim());

        return document.toString();
    }

    private String getMetadataValue(
            Map<String, Object> metadata,
            String key
    ) {
        if (metadata == null || metadata.get(key) == null) {
            return "";
        }

        return String.valueOf(metadata.get(key));
    }
}
