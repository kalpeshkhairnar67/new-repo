package com.laviab.backend.controller.admin;

import com.laviab.backend.service.chatbot.ChatbotEvaluationService;
import com.laviab.backend.service.chatbot.ChatbotInteractionService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin/chatbot/interactions")
@PreAuthorize("hasAnyRole('ADMIN', 'SUPER_ADMIN')")
public class AdminChatbotController {
    private final ChatbotInteractionService service;
    private final ChatbotEvaluationService evaluationService;

    public AdminChatbotController(
            ChatbotInteractionService service,
            ChatbotEvaluationService evaluationService) {
        this.service = service;
        this.evaluationService = evaluationService;
    }
    @GetMapping
    public ResponseEntity<Map<String, Object>> recent(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return ResponseEntity.ok(service.recent(page, size));
    }
    @GetMapping("/summary")
    public ResponseEntity<Map<String, Object>> summary() { return ResponseEntity.ok(service.summary()); }
    @GetMapping("/by-intent")
    public ResponseEntity<List<Map<String, Object>>> byIntent() { return ResponseEntity.ok(service.byIntent()); }
    @GetMapping("/feedback-summary")
    public ResponseEntity<Map<String, Object>> feedbackSummary() { return ResponseEntity.ok(service.feedbackSummary()); }

    @GetMapping("/evaluate/cases")
    public ResponseEntity<List<ChatbotEvaluationService.TestCase>> defaultEvaluationCases() {
        return ResponseEntity.ok(evaluationService.defaultSuite());
    }

    @PostMapping("/evaluate/cases")
    public ResponseEntity<List<ChatbotEvaluationService.TestCase>> addEvaluationCase(
            @RequestBody ChatbotEvaluationService.TestCase testCase) {
        return ResponseEntity.ok(evaluationService.addCase(testCase));
    }

    @PostMapping("/evaluate")
    public ResponseEntity<Map<String, Object>> evaluate(
            Authentication authentication,
            @RequestBody(required = false) ChatbotEvaluationService.EvaluateRequest request) {
        String email = authentication == null ? null : authentication.getName();
        return ResponseEntity.ok(evaluationService.evaluate(request, email));
    }
}
