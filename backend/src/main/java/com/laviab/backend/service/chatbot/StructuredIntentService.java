package com.laviab.backend.service.chatbot;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import org.springframework.stereotype.Service;
import java.util.List;
import java.util.Locale;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

@Service
public class StructuredIntentService {
    private static final Logger log = LoggerFactory.getLogger(StructuredIntentService.class);
    private final ChatbotProviderRegistry providers;
    private final ObjectMapper mapper;

    public StructuredIntentService(ChatbotProviderRegistry providers, ObjectMapper mapper) {
        this.providers = providers;
        this.mapper = mapper;
    }

    public ChatbotRouteService.Route classify(String question) {
        return classifyDetailed(question).route();
    }

    public record Classification(
            ChatbotRouteService.Route route,
            String productReference,
            String orderNumber
    ) {}

    public Classification classifyDetailed(String question) {
        String prompt = "Classify this customer question. Return JSON only with action and confidence. " +
                "Allowed actions: PRODUCT_LIST, PRODUCT_PRICE, PRODUCT_AVAILABILITY, PRODUCT_OPTIONS, PRODUCT_QUANTITY_LIMIT, " +
                "PRODUCT_INFORMATION, RECOMMENDATION, ORDER_STATUS, POLICY, FAQ, GENERAL. " +
                "Also return product_reference and order_number as strings or null. " +
                "Do not answer the question. Question: " + question;
        try {
            LlmProvider.GenerationResponse response = providers.getLlmProvider().generate(
                    new LlmProvider.GenerationRequest(List.of(new LlmProvider.Message("user", prompt)), 0.0, 256));
            String raw = response.content() == null ? "" : response.content().trim();
            if (raw.startsWith("```")) {
                raw = raw.replaceFirst("^```(?:json)?\\s*", "")
                        .replaceFirst("\\s*```$", "").trim();
            }
            int start = raw.indexOf('{');
            int end = raw.lastIndexOf('}');
            if (start >= 0 && end > start) raw = raw.substring(start, end + 1);
            JsonNode json = mapper.readTree(raw);
            String action = json.path("action").asText("GENERAL").toUpperCase(Locale.ROOT);
            double confidence = Math.max(0, Math.min(1, json.path("confidence").asDouble(0.0)));
            ChatbotRouteService.Action parsed = ChatbotRouteService.Action.valueOf(action);
            return new Classification(
                    new ChatbotRouteService.Route(parsed, confidence, isDirect(parsed) && confidence >= .90),
                    textOrNull(json, "product_reference"),
                    textOrNull(json, "order_number")
            );
        } catch (Exception ex) {
            log.warn("Structured chatbot classification failed: {}", ex.getMessage(), ex);
            return new Classification(
                    new ChatbotRouteService.Route(ChatbotRouteService.Action.GENERAL, 0.0, false),
                    null, null
            );
        }
    }

    private String textOrNull(JsonNode json, String field) {
        String value = json.path(field).asText("").trim();
        return value.isBlank() || "null".equalsIgnoreCase(value) ? null : value;
    }

    private boolean isDirect(ChatbotRouteService.Action action) {
        return action == ChatbotRouteService.Action.PRODUCT_LIST
                || action == ChatbotRouteService.Action.PRODUCT_PRICE
                || action == ChatbotRouteService.Action.PRODUCT_AVAILABILITY
                || action == ChatbotRouteService.Action.PRODUCT_OPTIONS
                || action == ChatbotRouteService.Action.PRODUCT_QUANTITY_LIMIT;
    }
}
