package com.laviab.backend.service.chatbot;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.beans.factory.annotation.Value;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import java.util.Map;
import java.sql.PreparedStatement;
import java.sql.Statement;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

@Service
public class ChatbotInteractionService {
    private static final Logger log = LoggerFactory.getLogger(ChatbotInteractionService.class);
    private final JdbcTemplate jdbc;
    private final BigDecimal inputPrice;
    private final BigDecimal outputPrice;
    private final BigDecimal usdToInr;
    public ChatbotInteractionService(JdbcTemplate jdbc,
            @Value("${app.chatbot.groq.input-price-per-million:0}") BigDecimal inputPrice,
            @Value("${app.chatbot.groq.output-price-per-million:0}") BigDecimal outputPrice,
            @Value("${app.chatbot.groq.usd-to-inr:0}") BigDecimal usdToInr) {
        this.jdbc = jdbc; this.inputPrice = inputPrice; this.outputPrice = outputPrice; this.usdToInr = usdToInr;
    }

    public Long record(String email, String question, String answer, String intent,
                       String action, double confidence,
                       String route, String model, boolean knowledgeFound, boolean llmUsed,
                       Integer promptTokens, Integer completionTokens, long durationMs,
                       boolean success, String error) {
        try {
            KeyHolder keyHolder = new GeneratedKeyHolder();
            jdbc.update(connection -> {
                PreparedStatement ps = connection.prepareStatement("INSERT INTO chatbot_interactions " +
                    "(user_email, question, answer, detected_intent, action, confidence, response_route, model, knowledge_found, llm_used, prompt_tokens, completion_tokens, total_tokens, response_time_ms, success, error_message) " +
                    "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                    Statement.RETURN_GENERATED_KEYS);
                ps.setObject(1, email); ps.setObject(2, question); ps.setObject(3, answer);
                ps.setObject(4, intent); ps.setObject(5, action); ps.setDouble(6, confidence);
                ps.setObject(7, route); ps.setObject(8, model); ps.setBoolean(9, knowledgeFound);
                ps.setBoolean(10, llmUsed); ps.setInt(11, promptTokens == null ? 0 : promptTokens);
                ps.setInt(12, completionTokens == null ? 0 : completionTokens);
                ps.setInt(13, (promptTokens == null ? 0 : promptTokens) + (completionTokens == null ? 0 : completionTokens));
                ps.setLong(14, durationMs); ps.setBoolean(15, success); ps.setObject(16, error);
                return ps;
            }, keyHolder);
            return keyHolder.getKey() == null ? null : keyHolder.getKey().longValue();
        } catch (RuntimeException ex) { log.warn("Failed to record chatbot interaction: {}", ex.getMessage(), ex); return null; }
    }

    public Map<String, Object> recent(int page, int size) {
        int safeSize = Math.max(1, Math.min(size, 100));
        int safePage = Math.max(0, page);
        long total = jdbc.queryForObject("SELECT COUNT(*) FROM chatbot_interactions", Long.class);
        List<Map<String, Object>> items = jdbc.queryForList("SELECT id, user_email, question, answer, detected_intent, action, confidence, response_route, model, knowledge_found, llm_used, prompt_tokens, completion_tokens, total_tokens, success, response_time_ms, created_at FROM chatbot_interactions ORDER BY id DESC LIMIT ? OFFSET ?", safeSize, safePage * safeSize);
        return Map.of("items", items, "page", safePage, "size", safeSize, "total", total,
                "totalPages", (int) Math.ceil((double) total / safeSize));
    }

    public Map<String, Object> summary() {
        Map<String, Object> result = jdbc.queryForMap("SELECT COUNT(*) total_requests, COALESCE(SUM(llm_used),0) llm_requests, COALESCE(SUM(CASE WHEN response_route='DIRECT' THEN 1 ELSE 0 END),0) direct_requests, COALESCE(SUM(prompt_tokens),0) prompt_tokens, COALESCE(SUM(completion_tokens),0) completion_tokens, COALESCE(SUM(total_tokens),0) total_tokens, COALESCE(AVG(total_tokens),0) average_tokens, COALESCE(AVG(response_time_ms),0) average_response_time_ms, COALESCE(SUM(CASE WHEN success=FALSE THEN 1 ELSE 0 END),0) failed_requests FROM chatbot_interactions");
        Map<String, Object> month = jdbc.queryForMap("SELECT COALESCE(SUM(prompt_tokens),0) prompt_tokens, COALESCE(SUM(completion_tokens),0) completion_tokens, COALESCE(SUM(total_tokens),0) total_tokens, COUNT(*) requests FROM chatbot_interactions WHERE created_at >= DATE_FORMAT(CURRENT_DATE, '%Y-%m-01')");
        addCosts(result, "all"); addCosts(month, "monthly"); result.put("monthly", month);
        result.put("input_price_per_million_usd", inputPrice); result.put("output_price_per_million_usd", outputPrice); result.put("usd_to_inr", usdToInr);
        return result;
    }

    private void addCosts(Map<String, Object> data, String prefix) {
        BigDecimal in = new BigDecimal(String.valueOf(data.getOrDefault("prompt_tokens", 0)));
        BigDecimal out = new BigDecimal(String.valueOf(data.getOrDefault("completion_tokens", 0)));
        BigDecimal usd = in.multiply(inputPrice).add(out.multiply(outputPrice)).divide(BigDecimal.valueOf(1_000_000), 8, RoundingMode.HALF_UP);
        data.put(prefix + "_estimated_cost_usd", usd);
        data.put(prefix + "_estimated_cost_inr", usd.multiply(usdToInr).setScale(2, RoundingMode.HALF_UP));
    }

    public List<Map<String, Object>> byIntent() {
        return jdbc.queryForList("SELECT detected_intent, COUNT(*) requests, SUM(total_tokens) total_tokens, AVG(total_tokens) average_tokens FROM chatbot_interactions GROUP BY detected_intent ORDER BY requests DESC");
    }

    public Map<String, Object> feedbackSummary() {
        return jdbc.queryForMap("SELECT COUNT(*) feedback_count, COALESCE(SUM(CASE WHEN rating=1 THEN 1 ELSE 0 END),0) helpful, COALESCE(SUM(CASE WHEN rating=-1 THEN 1 ELSE 0 END),0) not_helpful, COALESCE(ROUND(100 * SUM(CASE WHEN rating=1 THEN 1 ELSE 0 END) / NULLIF(COUNT(*),0), 2),0) helpful_percent FROM chatbot_feedback");
    }
}
