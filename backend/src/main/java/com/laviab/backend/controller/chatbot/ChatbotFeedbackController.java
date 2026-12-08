package com.laviab.backend.controller.chatbot;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import java.util.Map;

@RestController
@RequestMapping("/api/chat/feedback")
public class ChatbotFeedbackController {
    private final JdbcTemplate jdbc;
    public ChatbotFeedbackController(JdbcTemplate jdbc) { this.jdbc = jdbc; }

    @PostMapping
    public ResponseEntity<Void> submit(@RequestBody Map<String, Object> body, Authentication authentication) {
        Object rawId = body.get("interactionId");
        Object rawRating = body.get("rating");
        if (rawId == null || rawRating == null) return ResponseEntity.badRequest().build();
        int rating = Integer.parseInt(String.valueOf(rawRating));
        if (rating != 1 && rating != -1) return ResponseEntity.badRequest().build();
        jdbc.update("INSERT INTO chatbot_feedback (interaction_id, user_email, rating, comment) VALUES (?, ?, ?, ?)",
                Long.valueOf(String.valueOf(rawId)), authentication == null ? null : authentication.getName(), rating, body.get("comment"));
        return ResponseEntity.noContent().build();
    }
}
