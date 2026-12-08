
package com.laviab.backend.service.chatbot.retrieval;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import com.laviab.backend.config.chatbot.ChatbotStartupHealthCheck;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class PineconeService implements VectorStore {

    private static final Logger log =
            LoggerFactory.getLogger(PineconeService.class);

    private final ObjectMapper objectMapper;
    private final HttpClient httpClient;

    private final String apiKey;
    private final String indexHost;
    private final String namespace;
    private final String apiVersion;
    private final int timeoutSeconds;

    // Cached namespace existence.
    // Null means it has not been checked yet.
    private volatile Boolean namespaceExistsCache = null;

    public PineconeService(
            ObjectMapper objectMapper,
            @Value("${app.chatbot.pinecone.api-key:}") String apiKey,
            @Value("${app.chatbot.pinecone.index-host:}") String indexHost,
            @Value("${app.chatbot.pinecone.namespace:luviab-production}")
            String namespace,
            @Value("${app.chatbot.pinecone.api-version:2026-07}")
            String apiVersion,
            @Value("${app.chatbot.pinecone.timeout-seconds:60}")
            int timeoutSeconds
    ) {
        this.objectMapper = objectMapper;
        this.apiKey = apiKey;
        this.indexHost = normalizeHost(indexHost);
        this.namespace = namespace;
        this.apiVersion = apiVersion;
        this.timeoutSeconds = timeoutSeconds;

        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(15))
                .build();
    }

    private String normalizeHost(String host) {

        if (host == null || host.isBlank()) {
            return "";
        }

        String normalized = host.trim();

        if (!normalized.startsWith("http://") &&
                !normalized.startsWith("https://")) {
            normalized = "https://" + normalized;
        }

        return normalized.replaceAll("/+$", "");
    }

    private void validateConfiguration() {

        if (apiKey == null || apiKey.isBlank()) {
            throw new IllegalStateException(
                    "Pinecone API key is not configured."
            );
        }

        if (indexHost == null || indexHost.isBlank()) {
            throw new IllegalStateException(
                    "Pinecone index host is not configured."
            );
        }

        if (namespace == null || namespace.isBlank()) {
            throw new IllegalStateException(
                    "Pinecone namespace is not configured."
            );
        }
    }

    private JsonNode sendRequest(
            String path,
            Map<String, Object> payload
    ) {

        validateConfiguration();

        try {

            String requestBody =
                    objectMapper.writeValueAsString(payload);

            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(indexHost + path))
                    .timeout(Duration.ofSeconds(timeoutSeconds))
                    .header("Api-Key", apiKey)
                    .header("Content-Type", "application/json")
                    .header("X-Pinecone-Api-Version", apiVersion)
                    .POST(HttpRequest.BodyPublishers.ofString(requestBody))
                    .build();

            HttpResponse<String> response = httpClient.send(
                    request,
                    HttpResponse.BodyHandlers.ofString()
            );

            if (response.statusCode() < 200 ||
                    response.statusCode() >= 300) {

                throw new IllegalStateException(
                        "Pinecone request failed. HTTP " +
                                response.statusCode() +
                                ": " + response.body()
                );
            }

            if (response.body() == null ||
                    response.body().isBlank()) {
                return objectMapper.createObjectNode();
            }

            return objectMapper.readTree(response.body());

        } catch (InterruptedException e) {

            Thread.currentThread().interrupt();

            throw new IllegalStateException(
                    "Pinecone request was interrupted.",
                    e
            );

        } catch (Exception e) {

            if (e instanceof IllegalStateException) {
                throw (IllegalStateException) e;
            }

            throw new IllegalStateException(
                    "Unable to communicate with Pinecone.",
                    e
            );
        }
    }

    /**
     * Checks whether the configured namespace exists.
     *
     * Pinecone creates namespaces automatically when vectors
     * are first successfully upserted.
     */
    private boolean namespaceExists() {

        Boolean cached = namespaceExistsCache;

        if (cached != null) {
            return cached;
        }

        synchronized (this) {

            if (namespaceExistsCache != null) {
                return namespaceExistsCache;
            }

            log.info(
                    "Checking Pinecone namespace: {}",
                    namespace
            );

            JsonNode stats = sendRequest(
                    "/describe_index_stats",
                    Map.of()
            );

            JsonNode namespaces = stats.path("namespaces");

            boolean exists =
                    namespaces.isObject() &&
                    namespaces.has(namespace);

            namespaceExistsCache = exists;

            if (exists) {
                log.info(
                        "Pinecone namespace '{}' exists.",
                        namespace
                );
            } else {
                log.info(
                        "Pinecone namespace '{}' does not exist yet. " +
                        "It will be created automatically on first upsert.",
                        namespace
                );
            }

            return exists;
        }
    }

    @Override
    public void upsert(List<VectorRecord> vectors) {

        if (vectors == null || vectors.isEmpty()) {
            return;
        }

        List<Map<String, Object>> vectorPayload =
                new ArrayList<>();

        for (VectorRecord vector : vectors) {

            if (vector.id() == null ||
                    vector.id().isBlank() ||
                    vector.embedding() == null ||
                    vector.embedding().length == 0) {

                throw new IllegalArgumentException(
                        "Vector ID and embedding are required."
                );
            }

            Map<String, Object> metadata =
                    new LinkedHashMap<>();

            if (vector.metadata() != null) {
                metadata.putAll(vector.metadata());
            }

            if (vector.content() != null) {
                metadata.put("content", vector.content());
            }

            Map<String, Object> item = new LinkedHashMap<>();

            item.put("id", vector.id());
            item.put("values", vector.embedding());
            item.put("metadata", metadata);

            vectorPayload.add(item);
        }

        Map<String, Object> payload = new LinkedHashMap<>();

        payload.put("vectors", vectorPayload);
        payload.put("namespace", namespace);

        log.info(
                "Upserting {} vectors into Pinecone namespace '{}'.",
                vectors.size(),
                namespace
        );

        sendRequest("/vectors/upsert", payload);

        // A successful upsert creates the namespace if necessary.
        namespaceExistsCache = true;

        log.info(
                "Successfully upserted {} vectors into '{}'.",
                vectors.size(),
                namespace
        );
    }

    @Override
    public List<SearchResult> search(
            float[] embedding,
            int topK,
            Map<String, Object> filters
    ) {

        if (embedding == null || embedding.length == 0) {
            throw new IllegalArgumentException(
                    "Search embedding cannot be empty."
            );
        }

        if (topK < 1) {
            throw new IllegalArgumentException(
                    "topK must be greater than zero."
            );
        }

        // A namespace without vectors cannot return search results.
        if (!namespaceExists()) {
            log.debug(
                    "Skipping Pinecone search because namespace '{}' is empty.",
                    namespace
            );

            return new ArrayList<>();
        }

        Map<String, Object> payload = new LinkedHashMap<>();

        payload.put("vector", embedding);
        payload.put("topK", topK);
        payload.put("includeMetadata", true);
        payload.put("namespace", namespace);

        if (filters != null && !filters.isEmpty()) {
            payload.put("filter", filters);
        }

        JsonNode root = sendRequest("/query", payload);

        JsonNode matches = root.path("matches");

        List<SearchResult> results = new ArrayList<>();

        if (!matches.isArray()) {
            return results;
        }

        for (JsonNode match : matches) {

            String id = match.path("id").asText(null);

            double score = match.path("score").asDouble(0.0);

            JsonNode metadataNode = match.path("metadata");

            Map<String, Object> metadata =
                    objectMapper.convertValue(
                            metadataNode,
                            objectMapper.getTypeFactory()
                                    .constructMapType(
                                            Map.class,
                                            String.class,
                                            Object.class
                                    )
                    );

            String content = metadata.get("content") == null
                    ? null
                    : metadata.get("content").toString();

            results.add(
                    new SearchResult(
                            id,
                            content,
                            score,
                            metadata
                    )
            );
        }

        return results;
    }

    @Override
    public void deleteBySource(
            String sourceType,
            Long sourceId
    ) {

        if (sourceType == null || sourceType.isBlank()) {
            throw new IllegalArgumentException(
                    "Source type is required."
            );
        }

        if (sourceId == null) {
            throw new IllegalArgumentException(
                    "Source ID is required."
            );
        }

        // Important: Do not delete from a namespace that
        // has never been created.
        if (!namespaceExists()) {

            log.info(
                    "Skipping deletion for source {}:{} because " +
                    "namespace '{}' does not exist yet.",
                    sourceType,
                    sourceId,
                    namespace
            );

            return;
        }

        Map<String, Object> filter = new LinkedHashMap<>();

        filter.put(
                "sourceType",
                Map.of("$eq", sourceType)
        );

        filter.put(
                "sourceId",
                Map.of("$eq", String.valueOf(sourceId))
        );

        Map<String, Object> payload = new LinkedHashMap<>();

        payload.put("namespace", namespace);
        payload.put("filter", filter);

        log.debug(
                "Deleting existing Pinecone vectors for {}:{}",
                sourceType,
                sourceId
        );

        sendRequest("/vectors/delete", payload);
    }

    @Override
    public String providerName() {
        return "pinecone";
    }

    @Override
    public boolean checkConnection() {

        try {

            validateConfiguration();

            JsonNode stats = sendRequest(
                    "/describe_index_stats",
                    Map.of()
            );

            log.info(
                    "Pinecone connection successful. Index host: {}",
                    indexHost
            );

            return stats != null;

        } catch (Exception ex) {

            log.error(
                    "Pinecone connectivity check failed.",
                    ex
            );

            return false;
        }
    }
}
