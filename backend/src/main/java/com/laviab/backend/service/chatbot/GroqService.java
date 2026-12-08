
package com.laviab.backend.service.chatbot;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;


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
public class GroqService implements LlmProvider {

    private static final Logger log =
        LoggerFactory.getLogger(GroqService.class);
    private final ObjectMapper objectMapper;
    private final HttpClient httpClient;

    private final String apiKey;
    private final String model;
    private final String endpoint;
    private final int timeoutSeconds;

    public GroqService(
            ObjectMapper objectMapper,
            @Value("${app.chatbot.groq.api-key:}") String apiKey,
            @Value("${app.chatbot.groq.model:}") String model,
            @Value("${app.chatbot.groq.endpoint:https://api.groq.com/openai/v1/chat/completions}")
            String endpoint,
            @Value("${app.chatbot.groq.timeout-seconds:60}") int timeoutSeconds
    ) {
        this.objectMapper = objectMapper;
        this.apiKey = apiKey;
        this.model = model;
        this.endpoint = endpoint;
        this.timeoutSeconds = timeoutSeconds;

        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(15))
                .build();
    }

    @Override
    public GenerationResponse generate(GenerationRequest request) {

        if (apiKey == null || apiKey.isBlank()) {
            throw new IllegalStateException(
                    "Groq API key is not configured."
            );
        }

        if (model == null || model.isBlank()) {
            throw new IllegalStateException(
                    "Groq model is not configured."
            );
        }

        if (request == null ||
                request.messages() == null ||
                request.messages().isEmpty()) {
            throw new IllegalArgumentException(
                    "At least one chat message is required."
            );
        }

        try {
            Map<String, Object> payload = new LinkedHashMap<>();

            payload.put("model", model);

            List<Map<String, String>> messages = new ArrayList<>();

            for (Message message : request.messages()) {

                if (message.role() == null ||
                        message.content() == null) {
                    throw new IllegalArgumentException(
                            "Message role and content are required."
                    );
                }

                Map<String, String> item = new LinkedHashMap<>();

                item.put("role", message.role());
                item.put("content", message.content());

                messages.add(item);
            }

            payload.put("messages", messages);

            if (request.temperature() != null) {
                payload.put("temperature", request.temperature());
            }

            if (request.maxTokens() != null) {
                payload.put(
                        "max_completion_tokens",
                        request.maxTokens()
                );
            }

            String requestBody =
                    objectMapper.writeValueAsString(payload);

            HttpRequest httpRequest = HttpRequest.newBuilder()
                    .uri(URI.create(endpoint))
                    .timeout(Duration.ofSeconds(timeoutSeconds))
                    .header("Authorization", "Bearer " + apiKey)
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(requestBody))
                    .build();

            HttpResponse<String> response = httpClient.send(
                    httpRequest,
                    HttpResponse.BodyHandlers.ofString()
            );

            if (response.statusCode() < 200 ||
                    response.statusCode() >= 300) {

                throw new IllegalStateException(
                        "Groq API request failed. HTTP " +
                                response.statusCode() +
                                ": " + response.body()
                );
            }

            JsonNode root =
                    objectMapper.readTree(response.body());

            JsonNode choices = root.path("choices");

            if (!choices.isArray() || choices.isEmpty()) {
                throw new IllegalStateException(
                        "Groq returned an empty response."
                );
            }

            JsonNode choice = choices.get(0);

            String content = choice
                    .path("message")
                    .path("content")
                    .asText(null);

            if (content == null) {
                throw new IllegalStateException(
                        "Groq response did not contain message content."
                );
            }

            JsonNode usage = root.path("usage");

            Integer promptTokens =
                    usage.has("prompt_tokens")
                            ? usage.get("prompt_tokens").asInt()
                            : null;

            Integer completionTokens =
                    usage.has("completion_tokens")
                            ? usage.get("completion_tokens").asInt()
                            : null;

            return new GenerationResponse(
                    content,
                    root.path("model").asText(model),
                    choice.path("finish_reason").asText(null),
                    promptTokens,
                    completionTokens
            );

        } catch (InterruptedException e) {

            Thread.currentThread().interrupt();

            throw new IllegalStateException(
                    "Groq API request was interrupted.",
                    e
            );

        } catch (Exception e) {

            if (e instanceof IllegalStateException ||
                    e instanceof IllegalArgumentException) {
                throw (RuntimeException) e;
            }

            throw new IllegalStateException(
                    "Unable to generate response using Groq.",
                    e
            );
        }
    }

    @Override
    public String providerName() {
        return "groq";
    }

    @Override
    public String modelName() {
        return model;
    }
    @Override
    public boolean checkConnection() {
    try {
        String url = "https://api.groq.com/openai/v1/models";

        HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create(url))
                .timeout(Duration.ofSeconds(15))
                .header("Authorization", "Bearer " + apiKey)
                .header("Content-Type", "application/json")
                .GET()
                .build();

        HttpResponse<String> response = httpClient.send(
                request,
                HttpResponse.BodyHandlers.ofString()
        );

        return response.statusCode() == 200;

    } catch (Exception ex) {
        log.error("Groq connectivity check failed: {}", ex.getMessage());
        return false;
    }
}
}
