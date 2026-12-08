package com.laviab.backend.service.chatbot;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.ObjectMapper;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

@Service
public class ChatbotEvaluationService {

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record TestCase(String question, String role, String email) {}

    public record EvaluateRequest(String defaultRole, String defaultEmail, List<TestCase> testCases) {}

    private static final long LLM_PACE_MS = 1400L;
    private static final long LLM_RETRY_BACKOFF_MS = 3000L;

    private final ChatOrchestratorService chatOrchestratorService;
    private final ObjectMapper objectMapper;

    public ChatbotEvaluationService(
            ChatOrchestratorService chatOrchestratorService,
            ObjectMapper objectMapper
    ) {
        this.chatOrchestratorService = chatOrchestratorService;
        this.objectMapper = objectMapper;
    }

    public synchronized List<TestCase> defaultSuite() {
        Path path = resolveQuestionsFile();
        if (path == null) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Evaluation questions file not found at backend/scripts/chatbot-eval-questions.json"
            );
        }
        try {
            List<TestCase> cases = objectMapper.readValue(
                    path.toFile(),
                    new TypeReference<List<TestCase>>() {}
            );
            return cases == null ? List.of() : cases;
        } catch (Exception ex) {
            throw new ResponseStatusException(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    "Failed to read chatbot-eval-questions.json: " + ex.getMessage()
            );
        }
    }

    public synchronized List<TestCase> addCase(TestCase newCase) {
        if (newCase == null || newCase.question() == null || newCase.question().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Question is required");
        }
        Path path = resolveQuestionsFile();
        if (path == null) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Evaluation questions file not found at backend/scripts/chatbot-eval-questions.json"
            );
        }
        List<TestCase> current = new ArrayList<>(defaultSuite());
        String cleanRole = (newCase.role() == null || newCase.role().isBlank())
                ? null
                : newCase.role().trim().toUpperCase(Locale.ROOT);
        String cleanEmail = (newCase.email() == null || newCase.email().isBlank())
                ? null
                : newCase.email().trim();
        current.add(new TestCase(newCase.question().trim(), cleanRole, cleanEmail));
        try {
            objectMapper.writerWithDefaultPrettyPrinter().writeValue(path.toFile(), current);
            return current;
        } catch (Exception ex) {
            throw new ResponseStatusException(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    "Failed to write chatbot-eval-questions.json: " + ex.getMessage()
            );
        }
    }

    public Map<String, Object> evaluate(EvaluateRequest request, String authenticatedEmail) {
        String fallbackRole = (request != null && request.defaultRole() != null
                && "MERCHANT".equalsIgnoreCase(request.defaultRole().trim()))
                ? "MERCHANT"
                : "CUSTOMER";
        String fallbackEmail = (request != null && request.defaultEmail() != null && !request.defaultEmail().isBlank())
                ? request.defaultEmail().trim()
                : authenticatedEmail;
        List<TestCase> suite = (request != null && request.testCases() != null && !request.testCases().isEmpty())
                ? request.testCases()
                : defaultSuite();

        int llmCalls = 0;
        int llmFallbacks = 0;
        List<Map<String, Object>> results = new ArrayList<>();

        for (TestCase tc : suite) {
            if (tc == null || tc.question() == null || tc.question().isBlank()) continue;
            if (llmCalls > 0) sleepQuietly(LLM_PACE_MS);
            llmCalls++;

            String effectiveRole = (tc.role() != null && "MERCHANT".equalsIgnoreCase(tc.role().trim()))
                    ? "MERCHANT"
                    : (tc.role() != null && "CUSTOMER".equalsIgnoreCase(tc.role().trim()) ? "CUSTOMER" : fallbackRole);
            String effectiveEmail = (tc.email() != null && !tc.email().isBlank())
                    ? tc.email().trim()
                    : fallbackEmail;

            ChatOrchestratorService.ChatbotResponse chatResp = processWithRetry(
                    tc.question(), effectiveRole, effectiveEmail);
            String answer;
            String intent = "UNKNOWN";
            String action = "GENERAL";
            double confidence = 0.0;
            boolean knowledgeFound = false;
            boolean rateLimited = false;

            if (chatResp != null) {
                answer = chatResp.answer();
                intent = chatResp.intent() == null ? "UNKNOWN" : chatResp.intent().name();
                action = chatResp.action() == null ? "GENERAL" : chatResp.action();
                confidence = chatResp.confidence();
                knowledgeFound = chatResp.knowledgeFound();
            } else {
                llmFallbacks++;
                rateLimited = true;
                answer = "Rate-limited or LLM temporarily unavailable.";
            }

            boolean botAnswered = !rateLimited && !isRefusalOrEmpty(answer, knowledgeFound);

            Map<String, Object> row = new LinkedHashMap<>();
            row.put("index", results.size());
            row.put("question", tc.question());
            row.put("role", effectiveRole);
            row.put("answer", answer);
            row.put("intent", intent);
            row.put("action", action);
            row.put("confidence", confidence);
            row.put("knowledgeFound", knowledgeFound);
            row.put("botAnswered", botAnswered);
            row.put("rateLimited", rateLimited);
            results.add(row);
        }

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("total", results.size());
        response.put("llmCalls", llmCalls);
        response.put("llmFallbacks", llmFallbacks);
        response.put("results", results);
        return response;
    }

    private boolean isRefusalOrEmpty(String answer, boolean knowledgeFound) {
        if (answer == null || answer.isBlank()) return true;
        if (knowledgeFound) return false;
        String lower = answer.toLowerCase(Locale.ROOT);
        return lower.contains("don't have")
                || lower.contains("do not have")
                || lower.contains("couldn't find")
                || lower.contains("could not find")
                || lower.contains("not available in")
                || lower.contains("escalate")
                || lower.contains("which product would you like");
    }

    private ChatOrchestratorService.ChatbotResponse processWithRetry(String question, String role, String email) {
        try {
            return chatOrchestratorService.process(question, role, email, List.of());
        } catch (RuntimeException firstEx) {
            sleepQuietly(LLM_RETRY_BACKOFF_MS);
            try {
                return chatOrchestratorService.process(question, role, email, List.of());
            } catch (RuntimeException secondEx) {
                return null;
            }
        }
    }

    private void sleepQuietly(long millis) {
        try {
            Thread.sleep(millis);
        } catch (InterruptedException ignored) {
            Thread.currentThread().interrupt();
        }
    }

    private Path resolveQuestionsFile() {
        List<Path> candidates = List.of(
                Path.of("scripts", "chatbot-eval-questions.json"),
                Path.of("backend", "scripts", "chatbot-eval-questions.json")
        );
        for (Path p : candidates) {
            if (Files.isRegularFile(p)) return p;
        }
        return null;
    }
}
