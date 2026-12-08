
package com.laviab.backend.controller.chatbot;

import com.laviab.backend.dto.request.ChatRequest;
import com.laviab.backend.dto.response.ChatResponse;
import com.laviab.backend.service.chatbot.ChatOrchestratorService;
import com.laviab.backend.service.chatbot.ChatbotInteractionService;
import com.laviab.backend.service.chatbot.LlmProvider;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import jakarta.servlet.http.HttpServletRequest;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.concurrent.ConcurrentHashMap;

@RestController
@RequestMapping("/api/chat")
@CrossOrigin
@PreAuthorize("hasAnyRole('CUSTOMER', 'MERCHANT')")
public class ChatController {

    private static final int MAX_QUESTION_LENGTH = 2000;
    private static final int MAX_HISTORY_MESSAGES = 12;
    private static final int MAX_HISTORY_MESSAGE_LENGTH = 2000;
    private static final int MAX_TOTAL_HISTORY_LENGTH = 10000;
    private static final ConcurrentHashMap<String, RequestWindow> RATE_LIMITS = new ConcurrentHashMap<>();

    private final ChatOrchestratorService chatOrchestratorService;
    private final ChatbotInteractionService interactionService;

    public ChatController(
            ChatOrchestratorService chatOrchestratorService,
            ChatbotInteractionService interactionService
    ) {
        this.chatOrchestratorService = chatOrchestratorService;
        this.interactionService = interactionService;
    }

    @PostMapping
    public ResponseEntity<ChatResponse> sendMessage(
            @RequestBody ChatRequest request,
            Authentication authentication,
            HttpServletRequest httpRequest
    ) {
        validateRequest(request);

        String authenticatedRole =
                getAuthenticatedRole(authentication);

        // The email comes from Spring Security's authenticated
        // principal, populated by your existing JWT filter.
        String authenticatedEmail = authentication.getName();
        enforceRateLimit(authenticatedEmail, httpRequest);

        List<LlmProvider.Message> conversationHistory =
                convertHistory(request.conversationHistory());

        String question = request.question().trim();
        if (request.pageContext() != null
                && request.pageContext().productName() != null
                && !request.pageContext().productName().isBlank()) {
            // Append only the product name so product-term extraction can
            // resolve the current page without searching the whole context label.
            // Keep the customer question unchanged. The exact page product ID
            // is passed separately as the authoritative entity.
        }

        long startedAt = System.currentTimeMillis();
        ChatOrchestratorService.ChatbotResponse response;
        try {
            response = chatOrchestratorService.process(
                        question,
                        authenticatedRole,
                        authenticatedEmail,
                        conversationHistory,
                        request.pageContext() == null ? null : request.pageContext().productId()
                );
        } catch (RuntimeException ex) {
            interactionService.record(authenticatedEmail, request.question(), null,
                    "UNKNOWN", "UNKNOWN", 0.0, "ERROR", "ERROR", false, false,
                    0, 0, System.currentTimeMillis() - startedAt, false,
                    ex.getClass().getSimpleName() + ": " + safeError(ex.getMessage()));
            throw ex;
        }

        Long interactionId = interactionService.record(authenticatedEmail, request.question(), response.answer(),
                response.intent().name(), response.action(), response.confidence(),
                "DIRECT".equals(response.model()) ? "DIRECT" : "CLARIFY".equals(response.model()) ? "CLARIFY" : "LLM",
                response.model(), response.knowledgeFound(), !"DIRECT".equals(response.model()) && !"CLARIFY".equals(response.model()),
                response.promptTokens(), response.completionTokens(),
                System.currentTimeMillis() - startedAt, true, null);

        ChatResponse chatResponse = new ChatResponse(
                interactionId,
                response.answer(),
                response.intent().name(),
                response.model(),
                response.knowledgeFound(),
                response.action(),
                response.confidence()
        );

        return ResponseEntity.ok(chatResponse);
    }

    private String safeError(String message) {
        if (message == null || message.isBlank()) return "Chatbot request failed";
        return message.length() > 500 ? message.substring(0, 500) : message;
    }

    private void validateRequest(ChatRequest request) {
        if (request == null) {
            throw new IllegalArgumentException(
                    "Chat request cannot be empty."
            );
        }

        if (request.question() == null
                || request.question().isBlank()) {
            throw new IllegalArgumentException(
                    "Please enter a question."
            );
        }

        if (request.question().length() > MAX_QUESTION_LENGTH) {
            throw new IllegalArgumentException(
                    "Question cannot exceed "
                            + MAX_QUESTION_LENGTH
                            + " characters."
            );
        }

        if (request.conversationHistory() != null
                && request.conversationHistory().size()
                > MAX_HISTORY_MESSAGES) {
            throw new IllegalArgumentException(
                    "Conversation history cannot contain more than "
                            + MAX_HISTORY_MESSAGES
                            + " messages."
            );
        }

        int totalHistoryLength = request.conversationHistory() == null ? 0
                : request.conversationHistory().stream()
                .filter(message -> message != null && message.content() != null)
                .mapToInt(message -> message.content().length()).sum();
        if (totalHistoryLength > MAX_TOTAL_HISTORY_LENGTH) {
            throw new IllegalArgumentException("Conversation history is too long.");
        }
    }

    private void enforceRateLimit(String email, HttpServletRequest request) {
        String forwarded = request == null ? null : request.getHeader("X-Forwarded-For");
        String client = forwarded == null || forwarded.isBlank()
                ? (request == null ? "unknown" : request.getRemoteAddr())
                : forwarded.split(",")[0].trim();
        String key = email + "|" + client;
        if (!allowInMemory(key)) {
            throw new IllegalArgumentException("Too many chatbot requests. Please try again in a minute.");
        }
    }

    private boolean allowInMemory(String key) {
        long now = System.currentTimeMillis();
        RequestWindow window = RATE_LIMITS.compute(key, (ignored, current) -> {
            if (current == null || now - current.startedAt > 60_000) return new RequestWindow(now, 1);
            return new RequestWindow(current.startedAt, current.count + 1);
        });
        if (RATE_LIMITS.size() > 10_000) RATE_LIMITS.entrySet().removeIf(entry -> now - entry.getValue().startedAt > 60_000);
        return window.count <= 20;
    }

    private record RequestWindow(long startedAt, int count) {}

    private String getAuthenticatedRole(
            Authentication authentication
    ) {
        if (authentication == null
                || !authentication.isAuthenticated()) {
            throw new AccessDeniedException(
                    "Authentication is required."
            );
        }

        boolean isMerchant = authentication.getAuthorities()
                .stream()
                .anyMatch(authority ->
                        authority.getAuthority().equals("ROLE_MERCHANT")
                );

        boolean isCustomer = authentication.getAuthorities()
                .stream()
                .anyMatch(authority ->
                        authority.getAuthority().equals("ROLE_CUSTOMER")
                );

        if (isMerchant) {
            return "MERCHANT";
        }

        if (isCustomer) {
            return "CUSTOMER";
        }

        throw new AccessDeniedException(
                "Your account does not have permission to use this chatbot."
        );
    }

    private List<LlmProvider.Message> convertHistory(
            List<ChatRequest.ConversationMessage> history
    ) {
        if (history == null || history.isEmpty()) {
            return List.of();
        }

        List<LlmProvider.Message> messages = new ArrayList<>();

        for (ChatRequest.ConversationMessage message : history) {
            if (message == null
                    || message.role() == null
                    || message.content() == null
                    || message.content().isBlank()) {
                continue;
            }

            String role = message.role()
                    .trim()
                    .toLowerCase(Locale.ROOT);

            if (!role.equals("user")
                    && !role.equals("assistant")) {
                continue;
            }

            if (message.content().length()
                    > MAX_HISTORY_MESSAGE_LENGTH) {
                throw new IllegalArgumentException(
                        "Each conversation history message cannot exceed "
                                + MAX_HISTORY_MESSAGE_LENGTH
                                + " characters."
                );
            }

            messages.add(
                    new LlmProvider.Message(
                            role,
                            message.content().trim()
                    )
            );
        }

        return List.copyOf(messages);
    }
}
