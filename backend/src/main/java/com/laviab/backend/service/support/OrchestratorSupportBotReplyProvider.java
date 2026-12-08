package com.laviab.backend.service.support;

import com.laviab.backend.entity.User;
import com.laviab.backend.repository.UserRepository;
import com.laviab.backend.service.chatbot.ChatOrchestratorService;
import com.laviab.backend.service.chatbot.LlmProvider;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Locale;
import java.util.Map;

@Service
public class OrchestratorSupportBotReplyProvider implements SupportBotReplyProvider {

    private static final Logger log = LoggerFactory.getLogger(OrchestratorSupportBotReplyProvider.class);

    private final ChatOrchestratorService chatOrchestratorService;
    private final UserRepository userRepository;
    private final JdbcTemplate jdbc;

    public OrchestratorSupportBotReplyProvider(
            ChatOrchestratorService chatOrchestratorService,
            UserRepository userRepository,
            JdbcTemplate jdbc
    ) {
        this.chatOrchestratorService = chatOrchestratorService;
        this.userRepository = userRepository;
        this.jdbc = jdbc;
    }

    @Override
    public BotReply answer(BotQuestion question) {
        if (question == null || question.message() == null || question.message().isBlank()) {
            return new BotReply("How can I help you today?", false, "EMPTY");
        }

        User user = userRepository.findById(question.customerId()).orElse(null);
        if (user == null || user.getEmail() == null || user.getEmail().isBlank()) {
            return new BotReply(
                    "I could not verify your account context. Please click \"Escalate to Support Team\" so an agent can assist you.",
                    true,
                    "USER_NOT_FOUND"
            );
        }

        String role = user.getRoles() != null && user.getRoles().stream()
                .anyMatch(r -> r.getName() != null && r.getName().toUpperCase(Locale.ROOT).contains("MERCHANT"))
                ? "MERCHANT"
                : "CUSTOMER";

        List<LlmProvider.Message> history = loadHistory(question.conversationId(), question.message());
        String enrichedMessage = enrichWithConversationContext(question.conversationId(), question.message(), question.category());
        Long pageProductId = resolveProductId(question.conversationId());

        try {
            ChatOrchestratorService.ChatbotResponse response = chatOrchestratorService.process(
                    enrichedMessage,
                    role,
                    user.getEmail(),
                    history,
                    pageProductId
            );

            String answer = response != null && response.answer() != null && !response.answer().isBlank()
                    ? response.answer().trim()
                    : "I couldn't find an exact answer for that. You can escalate this conversation to our support team anytime.";

            boolean shouldEscalate = response == null || !response.knowledgeFound();
            String ref = response != null && response.action() != null ? response.action() : "CHATBOT";
            return new BotReply(answer, shouldEscalate, ref);
        } catch (Exception ex) {
            log.warn("Support chatbot failed for conversation {}: {}", question.conversationId(), ex.getMessage());
            return new BotReply(
                    "I'm having trouble generating an automated reply right now. Please click \"Escalate to Support Team\" and a support agent will help you shortly.",
                    true,
                    "FALLBACK"
            );
        }
    }

    private List<LlmProvider.Message> loadHistory(long conversationId, String latestMessage) {
        List<Map<String, Object>> rows = jdbc.queryForList(
                "SELECT sender_type, body FROM support_conversation_messages " +
                        "WHERE conversation_id=? AND is_internal=FALSE AND sender_type IN ('CUSTOMER','BOT','AGENT') " +
                        "ORDER BY id DESC LIMIT 13",
                conversationId
        );
        if (rows.isEmpty()) {
            return List.of();
        }
        Collections.reverse(rows);
        // Drop the just-inserted customer message if it matches the latest row so it isn't duplicated in prompt history.
        Map<String, Object> last = rows.get(rows.size() - 1);
        if ("CUSTOMER".equalsIgnoreCase(String.valueOf(last.get("sender_type")))
                && latestMessage.trim().equals(String.valueOf(last.get("body")).trim())) {
            rows = rows.subList(0, rows.size() - 1);
        }
        List<LlmProvider.Message> history = new ArrayList<>();
        for (Map<String, Object> row : rows) {
            String sender = String.valueOf(row.get("sender_type"));
            String body = String.valueOf(row.get("body"));
            if (body == null || body.isBlank()) continue;
            String llmRole = "CUSTOMER".equalsIgnoreCase(sender) ? "user" : "assistant";
            history.add(new LlmProvider.Message(llmRole, body));
        }
        return history;
    }

    private String enrichWithConversationContext(long conversationId, String rawMessage, String category) {
        String trimmed = rawMessage.trim();
        List<Map<String, Object>> convRows = jdbc.queryForList(
                "SELECT related_type, related_id FROM support_conversations WHERE id=? LIMIT 1",
                conversationId
        );
        if (!convRows.isEmpty()) {
            Object relTypeObj = convRows.get(0).get("related_type");
            Object relIdObj = convRows.get(0).get("related_id");
            if (relTypeObj != null && relIdObj instanceof Number relIdNum) {
                String relType = String.valueOf(relTypeObj).trim().toUpperCase(Locale.ROOT);
                if ("ORDER".equals(relType)) {
                    List<String> orderNumbers = jdbc.queryForList(
                            "SELECT order_number FROM orders WHERE id=? LIMIT 1",
                            String.class,
                            relIdNum.longValue()
                    );
                    if (!orderNumbers.isEmpty()) {
                        String orderNo = orderNumbers.get(0);
                        if (orderNo != null && !trimmed.toUpperCase(Locale.ROOT).contains(orderNo.toUpperCase(Locale.ROOT))) {
                            return "Order number " + orderNo + ": " + trimmed;
                        }
                    }
                }
            }
        }
        return trimmed;
    }

    private Long resolveProductId(long conversationId) {
        List<Map<String, Object>> convRows = jdbc.queryForList(
                "SELECT related_type, related_id FROM support_conversations WHERE id=? LIMIT 1",
                conversationId
        );
        if (convRows.isEmpty()) return null;
        Object relTypeObj = convRows.get(0).get("related_type");
        Object relIdObj = convRows.get(0).get("related_id");
        if (relTypeObj != null && "PRODUCT".equalsIgnoreCase(String.valueOf(relTypeObj)) && relIdObj instanceof Number n) {
            return n.longValue();
        }
        return null;
    }
}
