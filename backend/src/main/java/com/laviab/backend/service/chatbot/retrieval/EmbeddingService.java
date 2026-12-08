package com.laviab.backend.service.chatbot.retrieval;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;

import java.time.Duration;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;

@Service
public class EmbeddingService implements EmbeddingProvider {

    private static final int CLOUDFLARE_MAX_BATCH_SIZE = 100;

    private static final String CLOUDFLARE_BASE_URL =
            "https://api.cloudflare.com/client/v4/accounts/";

    private final ObjectMapper objectMapper;

    private final HttpClient httpClient;

    private final String provider;

    private final String endpoint;

    private final String model;

    private final String apiKey;

    private final String accountId;

    private final String apiToken;

    private final int dimensions;

    private final int timeoutSeconds;

    public EmbeddingService(
            ObjectMapper objectMapper,

            @Value("${app.chatbot.embedding.provider:CLOUDFLARE}")
            String provider,

            @Value("${app.chatbot.embedding.endpoint:}")
            String endpoint,

            @Value("${app.chatbot.embedding.model:@cf/baai/bge-m3}")
            String model,

            @Value("${app.chatbot.embedding.api-key:}")
            String apiKey,

            @Value("${app.chatbot.embedding.account-id:}")
            String accountId,

            @Value("${app.chatbot.embedding.api-token:}")
            String apiToken,

            @Value("${app.chatbot.embedding.dimension:1024}")
            int dimensions,

            @Value("${app.chatbot.embedding.timeout-seconds:60}")
            int timeoutSeconds
    ) {

        this.objectMapper = objectMapper;

        this.provider = provider.trim().toUpperCase();

        this.endpoint = endpoint;

        this.model = model;

        this.apiKey = apiKey;

        this.accountId = accountId;

        this.apiToken = apiToken;

        this.dimensions = dimensions;

        this.timeoutSeconds = timeoutSeconds;

        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(20))
                .build();
    }

    @Override
    public float[] embed(String text) {

        if (text == null || text.isBlank()) {
            throw new IllegalArgumentException(
                    "Text cannot be empty."
            );
        }

        List<float[]> results = embedBatch(List.of(text));

        return results.get(0);
    }

    @Override
    public List<float[]> embedBatch(List<String> texts) {

        if (texts == null || texts.isEmpty()) {
            return List.of();
        }

        for (String text : texts) {

            if (text == null || text.isBlank()) {
                throw new IllegalArgumentException(
                        "Embedding input cannot contain empty text."
                );
            }
        }

        validateConfiguration();

        List<float[]> allEmbeddings = new ArrayList<>();

        int batchLimit = provider.equals("CLOUDFLARE")
                ? CLOUDFLARE_MAX_BATCH_SIZE
                : texts.size();

        for (int start = 0; start < texts.size(); start += batchLimit) {

            int end = Math.min(start + batchLimit, texts.size());

            List<String> batch = texts.subList(start, end);

            allEmbeddings.addAll(sendBatch(batch));
        }

        validateEmbeddings(allEmbeddings, texts.size());

        return allEmbeddings;
    }

    private List<float[]> sendBatch(List<String> texts) {

        try {

            Map<String, Object> payload =
                    buildRequestPayload(texts);

            String requestBody =
                    objectMapper.writeValueAsString(payload);

            HttpRequest.Builder requestBuilder =
                    HttpRequest.newBuilder()
                            .uri(buildRequestUri())
                            .timeout(Duration.ofSeconds(timeoutSeconds))
                            .header(
                                    "Content-Type",
                                    "application/json"
                            );

            if (provider.equals("CLOUDFLARE")) {

                requestBuilder.header(
                        "Authorization",
                        "Bearer " + apiToken
                );

            } else if (apiKey != null && !apiKey.isBlank()) {

                requestBuilder.header(
                        "Authorization",
                        "Bearer " + apiKey
                );
            }

            HttpRequest request = requestBuilder
                    .POST(
                            HttpRequest.BodyPublishers.ofString(
                                    requestBody
                            )
                    )
                    .build();

            HttpResponse<String> response = httpClient.send(
                    request,
                    HttpResponse.BodyHandlers.ofString()
            );

            if (response.statusCode() < 200 ||
                    response.statusCode() >= 300) {

                throw new IllegalStateException(
                        "Embedding API request failed. HTTP " +
                                response.statusCode() +
                                ": " + response.body()
                );
            }

            JsonNode root =
                    objectMapper.readTree(response.body());

            List<float[]> embeddings =
                    parseResponse(root, texts.size());

            validateEmbeddings(embeddings, texts.size());

            return embeddings;

        } catch (InterruptedException e) {

            Thread.currentThread().interrupt();

            throw new IllegalStateException(
                    "Embedding request was interrupted.",
                    e
            );

        } catch (IllegalStateException |
                 IllegalArgumentException e) {

            throw e;

        } catch (Exception e) {

            throw new IllegalStateException(
                    "Unable to generate embeddings.",
                    e
            );
        }
    }

    private URI buildRequestUri() {

        if (provider.equals("CLOUDFLARE")) {

            return URI.create(
                    CLOUDFLARE_BASE_URL +
                            accountId +
                            "/ai/run/" +
                            model
            );
        }

        return URI.create(endpoint);
    }

    private void validateConfiguration() {

        if (model == null || model.isBlank()) {

            throw new IllegalStateException(
                    "Embedding model is not configured."
            );
        }

        if (dimensions <= 0) {

            throw new IllegalStateException(
                    "Embedding dimension must be greater than zero."
            );
        }

        if (timeoutSeconds <= 0) {

            throw new IllegalStateException(
                    "Embedding timeout must be greater than zero."
            );
        }

        if (provider.equals("CLOUDFLARE")) {

            if (accountId == null || accountId.isBlank()) {

                throw new IllegalStateException(
                        "Cloudflare account ID is not configured."
                );
            }

            if (apiToken == null || apiToken.isBlank()) {

                throw new IllegalStateException(
                        "Cloudflare API token is not configured."
                );
            }

            return;
        }

        if (endpoint == null || endpoint.isBlank()) {

            throw new IllegalStateException(
                    "Embedding endpoint is not configured."
            );
        }

        if (!List.of(
                "TEI",
                "OPENAI_COMPATIBLE",
                "OLLAMA",
                "HUGGINGFACE"
        ).contains(provider)) {

            throw new IllegalStateException(
                    "Unsupported embedding provider: " + provider
            );
        }
    }

    private Map<String, Object> buildRequestPayload(
            List<String> texts
    ) {

        Map<String, Object> payload = new LinkedHashMap<>();

        switch (provider) {

            case "CLOUDFLARE":

                payload.put("text", texts);

                break;

            case "OPENAI_COMPATIBLE":

                payload.put("model", model);
                payload.put("input", texts);

                break;

            case "OLLAMA":

                payload.put("model", model);
                payload.put("input", texts);

                break;

            case "TEI":

                payload.put("inputs", texts);
                payload.put("truncate", true);

                break;

            case "HUGGINGFACE":

                payload.put("inputs", texts);

                payload.put(
                        "options",
                        Map.of("wait_for_model", true)
                );

                break;

            default:

                throw new IllegalStateException(
                        "Unsupported embedding provider: " + provider
                );
        }

        return payload;
    }

    private List<float[]> parseResponse(
            JsonNode root,
            int expectedCount
    ) {

        switch (provider) {

            case "CLOUDFLARE":

                return parseCloudflareResponse(root);

            case "OPENAI_COMPATIBLE":

                return parseOpenAiResponse(root);

            case "OLLAMA":

                return parseOllamaResponse(root);

            case "TEI":
            case "HUGGINGFACE":

                return parseArrayResponse(root, expectedCount);

            default:

                throw new IllegalStateException(
                        "Unsupported embedding provider: " + provider
                );
        }
    }

    private List<float[]> parseCloudflareResponse(JsonNode root) {

        if (root.has("success") &&
                !root.path("success").asBoolean()) {

            throw new IllegalStateException(
                    "Cloudflare embedding API returned an error: " +
                            root.path("errors").toString()
            );
        }

        JsonNode result = root.path("result");

        JsonNode data = result.path("data");

        if (!data.isArray()) {

            throw new IllegalStateException(
                    "Invalid Cloudflare response: result.data is missing."
            );
        }

        return parseVectorList(data);
    }

    private List<float[]> parseOpenAiResponse(JsonNode root) {

        JsonNode data = root.path("data");

        if (!data.isArray()) {

            throw new IllegalStateException(
                    "Invalid embeddings response: missing data array."
            );
        }

        TreeMap<Integer, float[]> ordered = new TreeMap<>();

        int fallbackIndex = 0;

        for (JsonNode item : data) {

            int index = item.has("index")
                    ? item.path("index").asInt()
                    : fallbackIndex;

            float[] vector = parseVector(
                    item.path("embedding")
            );

            ordered.put(index, vector);

            fallbackIndex++;
        }

        return new ArrayList<>(ordered.values());
    }

    private List<float[]> parseOllamaResponse(JsonNode root) {

        JsonNode embeddings = root.path("embeddings");

        if (embeddings.isArray()) {
            return parseVectorList(embeddings);
        }

        JsonNode singleEmbedding = root.path("embedding");

        if (singleEmbedding.isArray()) {
            return List.of(parseVector(singleEmbedding));
        }

        throw new IllegalStateException(
                "Invalid Ollama embeddings response."
        );
    }

    private List<float[]> parseArrayResponse(
            JsonNode root,
            int expectedCount
    ) {

        JsonNode embeddings = root;

        if (root.isObject()) {

            if (root.path("embeddings").isArray()) {

                embeddings = root.path("embeddings");

            } else if (root.path("data").isArray()) {

                return parseOpenAiResponse(root);

            } else if (root.path("embedding").isArray()) {

                return List.of(
                        parseVector(root.path("embedding"))
                );
            }
        }

        if (!embeddings.isArray()) {

            throw new IllegalStateException(
                    "Invalid embedding response format."
            );
        }

        if (embeddings.isEmpty()) {
            return List.of();
        }

        if (embeddings.get(0).isNumber()) {

            if (expectedCount != 1) {

                throw new IllegalStateException(
                        "Expected multiple embeddings but received one vector."
                );
            }

            return List.of(parseVector(embeddings));
        }

        return parseVectorList(embeddings);
    }

    private List<float[]> parseVectorList(JsonNode array) {

        List<float[]> vectors = new ArrayList<>();

        for (JsonNode item : array) {

            vectors.add(parseVector(item));
        }

        return vectors;
    }

    private float[] parseVector(JsonNode array) {

        if (!array.isArray() || array.isEmpty()) {

            throw new IllegalStateException(
                    "Embedding vector is empty or invalid."
            );
        }

        float[] vector = new float[array.size()];

        for (int i = 0; i < array.size(); i++) {

            JsonNode value = array.get(i);

            if (!value.isNumber()) {

                throw new IllegalStateException(
                        "Embedding vector contains a non-numeric value."
                );
            }

            vector[i] = value.floatValue();
        }

        return vector;
    }

    private void validateEmbeddings(
            List<float[]> embeddings,
            int expectedCount
    ) {

        if (embeddings == null ||
                embeddings.size() != expectedCount) {

            throw new IllegalStateException(
                    "Expected " + expectedCount +
                            " embeddings but received " +
                            (embeddings == null ? 0 : embeddings.size())
            );
        }

        for (float[] embedding : embeddings) {

            if (embedding == null ||
                    embedding.length != dimensions) {

                throw new IllegalStateException(
                        "Embedding dimension mismatch. Expected " +
                                dimensions +
                                " but received " +
                                (embedding == null
                                        ? 0
                                        : embedding.length)
                );
            }
        }
    }

    @Override
    public int dimensions() {
        return dimensions;
    }

    @Override
    public String modelName() {
        return model;
    }

    @Override
    public String providerName() {
        return provider.toLowerCase();
    }
}