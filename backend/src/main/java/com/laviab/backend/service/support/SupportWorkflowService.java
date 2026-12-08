package com.laviab.backend.service.support;

import com.laviab.backend.entity.User;
import com.laviab.backend.repository.UserRepository;
import com.laviab.backend.dto.request.CreateConversationRequest;
import com.laviab.backend.dto.request.SendMessageRequest;
import com.laviab.backend.exception.SupportException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;

@Service
public class SupportWorkflowService {
    private final JdbcTemplate jdbc;
    private final UserRepository users;
    private final SimpMessagingTemplate messaging;
    private final org.springframework.beans.factory.ObjectProvider<SupportEmailNotificationService> emailNotifier;
    private final org.springframework.beans.factory.ObjectProvider<org.springframework.messaging.simp.user.SimpUserRegistry> userRegistry;
    private final org.springframework.beans.factory.ObjectProvider<SupportBotReplyProvider> botReplyProvider;

    public SupportWorkflowService(JdbcTemplate jdbc, UserRepository users, SimpMessagingTemplate messaging,
            org.springframework.beans.factory.ObjectProvider<SupportEmailNotificationService> emailNotifier,
            org.springframework.beans.factory.ObjectProvider<org.springframework.messaging.simp.user.SimpUserRegistry> userRegistry,
            org.springframework.beans.factory.ObjectProvider<SupportBotReplyProvider> botReplyProvider) {
        this.jdbc = jdbc;
        this.users = users;
        this.messaging = messaging;
        this.emailNotifier = emailNotifier;
        this.userRegistry = userRegistry;
        this.botReplyProvider = botReplyProvider;
    }

    private boolean isUserOnline(String email) {
        if (email == null || email.isBlank()) return false;
        var registry = userRegistry.getIfAvailable();
        if (registry == null) return false;
        var user = registry.getUser(email);
        return user != null && !user.getSessions().isEmpty();
    }

    public long userId(String email) {
        return users.findByEmail(email).map(User::getId)
                .orElseThrow(() -> SupportException.notFound("Account not found"));
    }

    private Map<String, Object> one(String sql, Object... args) {
        List<Map<String, Object>> rows = jdbc.queryForList(sql, args);
        if (rows.isEmpty()) throw SupportException.notFound("Support record not found");
        return rows.get(0);
    }

    private void requireConversationOwner(long conversationId, long customerId) {
        Integer count = jdbc.queryForObject(
                "SELECT COUNT(*) FROM support_conversations WHERE id=? AND customer_id=?",
                Integer.class, conversationId, customerId);
        if (count == null || count == 0) throw SupportException.notFound("Conversation not found");
    }

    private Map<String, Object> conversation(long id) {
        return one("SELECT c.*, u.name AS customer_name, u.email AS customer_email, " +
                "a.name AS assigned_agent_name, a.email AS assigned_agent_email FROM support_conversations c " +
                "JOIN users u ON u.id=c.customer_id LEFT JOIN users a ON a.id=c.assigned_agent_id WHERE c.id=?", id);
    }

    @Transactional
    public Map<String, Object> createConversation(long customerId, CreateConversationRequest request) {
        jdbc.update("INSERT INTO support_conversations(customer_id,title,subject,category,related_type,related_id,status,handling_mode,last_message_at) VALUES(?,?,?,?,?,?,'BOT_ACTIVE','BOT',NOW(6))",
                customerId, request.title().trim(), blankToNull(request.subject()), blankToNull(request.category()),
                blankToNull(request.relatedType()), request.relatedId());
        long id = jdbc.queryForObject("SELECT LAST_INSERT_ID()", Long.class);
        jdbc.update("INSERT INTO support_conversation_messages(conversation_id,sender_id,sender_type,message_type,body) VALUES(?,?,'CUSTOMER','TEXT',?)",
                id, customerId, request.firstMessage().trim());
        event(id, customerId, "CONVERSATION_CREATED", "{}");
        triggerBotReplyIfActive(id, customerId, request.firstMessage(), request.category());
        publishConversation(id, customerId);
        return conversationDetail(id, customerId, false);
    }

    public List<Map<String, Object>> customerConversations(long customerId) {
        return jdbc.queryForList("SELECT c.id,c.title,c.subject,c.category,c.status,c.handling_mode,c.assigned_agent_id," +
                "c.last_message_at,c.created_at,c.updated_at,m.body AS last_message,m.sender_type AS last_sender," +
                "t.ticket_number,t.status AS ticket_status,t.priority AS ticket_priority " +
                "FROM support_conversations c LEFT JOIN support_tickets t ON t.conversation_id=c.id " +
                "LEFT JOIN support_conversation_messages m ON m.id=(" +
                "SELECT MAX(m2.id) FROM support_conversation_messages m2 WHERE m2.conversation_id=c.id AND m2.is_internal=FALSE " +
                "AND (t.id IS NULL OR m2.created_at <= t.created_at)) " +
                "WHERE c.customer_id=? " +
                "AND NOT EXISTS (SELECT 1 FROM support_ticket_events ste JOIN support_tickets st ON st.id=ste.ticket_id WHERE st.conversation_id=c.id AND ste.note='Customer created ticket directly') " +
                "ORDER BY COALESCE(t.created_at,c.last_message_at,c.created_at) DESC", customerId);
    }

    public Map<String, Object> customerConversation(long id, long customerId) {
        requireConversationOwner(id, customerId);
        return conversationDetail(id, customerId, false, false);
    }

    public List<Map<String, Object>> customerMessages(long id, long customerId) {
        requireConversationOwner(id, customerId);
        return customerMessages(id, customerId, false);
    }

    private List<Map<String, Object>> customerMessages(long id, long customerId, boolean includePostEscalation) {
        if (includePostEscalation) {
            return jdbc.queryForList("SELECT m.id,m.conversation_id,m.sender_id,m.sender_type,m.message_type,m.body,m.created_at " +
                    "FROM support_conversation_messages m WHERE m.conversation_id=? AND m.is_internal=FALSE ORDER BY m.id", id);
        }
        return jdbc.queryForList("SELECT m.id,m.conversation_id,m.sender_id,m.sender_type,m.message_type,m.body,m.created_at " +
                "FROM support_conversation_messages m LEFT JOIN support_tickets t ON t.conversation_id=m.conversation_id " +
                "WHERE m.conversation_id=? AND m.is_internal=FALSE AND (t.id IS NULL OR m.created_at <= t.created_at) ORDER BY m.id", id);
    }

    @Transactional
    public Map<String, Object> customerSendMessage(long id, long customerId, SendMessageRequest request) {
        requireConversationOwner(id, customerId);
        Map<String, Object> c = conversation(id);
        List<Map<String, Object>> tickets = jdbc.queryForList("SELECT status FROM support_tickets WHERE conversation_id=? LIMIT 1", id);
        if (!tickets.isEmpty()) {
            String ticketStatus = String.valueOf(tickets.get(0).get("status"));
            if (Set.of("CLOSED", "RESOLVED").contains(ticketStatus)) {
                throw SupportException.badRequest("This ticket is closed. Start a new conversation to continue.");
            }
        } else {
            String status = String.valueOf(c.get("status"));
            if (Set.of("CLOSED", "RESOLVED").contains(status)) {
                throw SupportException.badRequest("This conversation is closed. Start a new conversation to continue.");
            }
        }
        insertMessage(id, customerId, "CUSTOMER", request.body(), false, request.attachmentIds());
        jdbc.update("UPDATE support_conversations SET last_message_at=NOW(6),updated_at=NOW(6) WHERE id=?", id);
        triggerBotReplyIfActive(id, customerId, request.body(), c.get("category") == null ? null : String.valueOf(c.get("category")));
        publishConversation(id, customerId);
        return customerConversation(id, customerId);
    }

    private void triggerBotReplyIfActive(long conversationId, long customerId, String message, String category) {
        SupportBotReplyProvider provider = botReplyProvider.getIfAvailable();
        if (provider == null || message == null || message.isBlank()) return;
        Map<String, Object> conv = conversation(conversationId);
        String status = String.valueOf(conv.get("status"));
        String mode = String.valueOf(conv.get("handling_mode"));
        if (!"BOT_ACTIVE".equalsIgnoreCase(status) && !"BOT".equalsIgnoreCase(mode)) {
            return;
        }
        SupportBotReplyProvider.BotReply reply = provider.answer(
                new SupportBotReplyProvider.BotQuestion(customerId, conversationId, message, category));
        if (reply != null && reply.answer() != null && !reply.answer().isBlank()) {
            jdbc.update("INSERT INTO support_conversation_messages(conversation_id,sender_id,sender_type,message_type,body,is_internal) VALUES(?,NULL,'BOT','TEXT',?,FALSE)",
                    conversationId, reply.answer().trim());
            jdbc.update("UPDATE support_conversations SET last_message_at=NOW(6),updated_at=NOW(6) WHERE id=?", conversationId);
        }
    }

    @Transactional
    public Map<String, Object> escalate(long id, long customerId) {
        requireConversationOwner(id, customerId);
        List<Map<String, Object>> existing = jdbc.queryForList("SELECT * FROM support_tickets WHERE conversation_id=?", id);
        if (!existing.isEmpty()) return ticketDetail(String.valueOf(existing.get(0).get("ticket_number")), customerId, false);
        Map<String, Object> c = conversation(id);
        String number = "LVB-" + LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyMMdd")) + "-" + UUID.randomUUID().toString().substring(0, 6).toUpperCase(Locale.ROOT);
        jdbc.update("INSERT INTO support_tickets(ticket_number,conversation_id,customer_id,title,subject,category,priority,status) VALUES(?,?,?,?,?,?,'NORMAL','OPEN')",
                number, id, customerId, c.get("title"), c.get("subject"), c.get("category"));
        long ticketId = jdbc.queryForObject("SELECT LAST_INSERT_ID()", Long.class);
        jdbc.update("UPDATE support_conversations SET status='CLOSED',handling_mode='HUMAN',closed_at=NOW(6),updated_at=NOW(6) WHERE id=?", id);
        jdbc.update("INSERT INTO support_conversation_messages(conversation_id,sender_id,sender_type,message_type,body,is_internal) VALUES(?,NULL,'SYSTEM','SYSTEM',?,FALSE)",
                id, "Your conversation has been escalated to Ticket " + number + ". A support agent will be assigned shortly.");
        event(id, customerId, "ESCALATED_TO_TICKET", "{\"ticketNumber\":\"" + number + "\"}");
        ticketEvent(ticketId, customerId, "TICKET_CREATED", null, "OPEN", "Customer escalated conversation");
        publishConversation(id, customerId);
        afterCommit(() -> {
            notifyAgents(Map.of("type", "NEW_ESCALATION", "ticketNumber", number, "conversationId", id));
            SupportEmailNotificationService notifier = emailNotifier.getIfAvailable();
            if (notifier != null) notifier.send(String.valueOf(c.get("customer_email")), "Your LuviaB support ticket " + number,
                    "Your conversation has been escalated to our support team. Your ticket number is " + number + ". You can follow updates in My Support Tickets.");
        });
        return ticketDetail(number, customerId, false);
    }

    @Transactional
    public Map<String, Object> createTicket(long customerId, com.laviab.backend.dto.request.CreateTicketRequest request) {
        String priority = request.priority() != null && !request.priority().isBlank() ? request.priority().trim().toUpperCase(Locale.ROOT) : "NORMAL";
        if (!Set.of("LOW", "NORMAL", "HIGH", "URGENT").contains(priority)) priority = "NORMAL";

        // Create the backing conversation as CLOSED since it is managed directly as a formal ticket
        jdbc.update("INSERT INTO support_conversations(customer_id,title,subject,category,related_type,related_id,status,handling_mode,closed_at,last_message_at) VALUES(?,?,?,?,?,?,'CLOSED','HUMAN',NOW(6),NOW(6))",
                customerId, request.title().trim(), blankToNull(request.subject()), blankToNull(request.category()),
                blankToNull(request.relatedType()), request.relatedId());
        long convId = jdbc.queryForObject("SELECT LAST_INSERT_ID()", Long.class);
        jdbc.update("INSERT INTO support_conversation_messages(conversation_id,sender_id,sender_type,message_type,body) VALUES(?,?,'CUSTOMER','TEXT',?)",
                convId, customerId, request.firstMessage().trim());
        event(convId, customerId, "CONVERSATION_CREATED", "{}");

        // Create the ticket linked to this conversation
        String number = "LVB-" + LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyMMdd")) + "-" + UUID.randomUUID().toString().substring(0, 6).toUpperCase(Locale.ROOT);
        jdbc.update("INSERT INTO support_tickets(ticket_number,conversation_id,customer_id,title,subject,category,priority,status) VALUES(?,?,?,?,?,?,?,'OPEN')",
                number, convId, customerId, request.title().trim(), blankToNull(request.subject()), blankToNull(request.category()), priority);
        long ticketId = jdbc.queryForObject("SELECT LAST_INSERT_ID()", Long.class);

        jdbc.update("INSERT INTO support_conversation_messages(conversation_id,sender_id,sender_type,message_type,body,is_internal) VALUES(?,NULL,'SYSTEM','SYSTEM',?,FALSE)",
                convId, "Ticket " + number + " created. A support agent will be assigned shortly.");
        event(convId, customerId, "ESCALATED_TO_TICKET", "{\"ticketNumber\":\"" + number + "\"}");
        ticketEvent(ticketId, customerId, "TICKET_CREATED", null, "OPEN", "Customer created ticket directly");
        publishConversation(convId, customerId);

        String email = jdbc.queryForObject("SELECT email FROM users WHERE id=?", String.class, customerId);
        afterCommit(() -> {
            notifyAgents(Map.of("type", "NEW_ESCALATION", "ticketNumber", number, "conversationId", convId));
            SupportEmailNotificationService notifier = emailNotifier.getIfAvailable();
            if (notifier != null && email != null) notifier.send(email, "Your LuviaB support ticket " + number,
                    "Your support ticket has been created. Your ticket number is " + number + ". You can follow updates in My Support Tickets.");
        });

        return ticketDetail(number, customerId, false);
    }

    public List<Map<String, Object>> customerTickets(long customerId) {
        return jdbc.queryForList("SELECT t.ticket_number,t.title,t.subject,t.category,t.priority,t.status,t.created_at,t.updated_at,t.conversation_id " +
                "FROM support_tickets t WHERE t.customer_id=? ORDER BY t.created_at DESC", customerId);
    }

    public Map<String, Object> customerTicket(String number, long customerId) {
        return ticketDetail(number, customerId, false);
    }

    public Map<String, Object> adminDashboard() {
        Map<String, Object> counts = one("SELECT " +
                "(SELECT COUNT(*) FROM support_conversations WHERE status IN ('BOT_ACTIVE','WAITING_FOR_AGENT','HUMAN_ACTIVE','WAITING_FOR_CUSTOMER')) AS active_conversations," +
                "(SELECT COUNT(*) FROM support_conversations WHERE status='WAITING_FOR_AGENT') AS waiting_for_agent," +
                "(SELECT COUNT(*) FROM support_tickets WHERE status IN ('OPEN','IN_PROGRESS','WAITING_FOR_CUSTOMER')) AS open_tickets," +
                "(SELECT COUNT(*) FROM support_tickets WHERE status='RESOLVED') AS resolved_tickets");
        return Map.of("counts", counts, "agents", agents());
    }

    public List<Map<String, Object>> agents() {
        return jdbc.queryForList("SELECT DISTINCT u.id,u.name,u.email,u.enabled " +
                "FROM users u JOIN user_roles ur ON ur.user_id=u.id JOIN roles r ON r.id=ur.role_id " +
                "WHERE u.enabled=TRUE AND r.name IN ('SUPPORT_AGENT','ADMIN','SUPER_ADMIN') ORDER BY u.name");
    }

    public List<Map<String, Object>> adminConversations(String status, Long agentId) {
        StringBuilder sql = new StringBuilder("SELECT c.id,c.customer_id,u.name AS customer_name,u.email AS customer_email,c.title,c.subject,c.category,c.related_type,c.related_id,c.status,c.handling_mode,c.assigned_agent_id,a.name AS assigned_agent_name,c.last_message_at,c.created_at,t.ticket_number,t.status AS ticket_status,t.priority AS ticket_priority FROM support_conversations c JOIN users u ON u.id=c.customer_id LEFT JOIN users a ON a.id=c.assigned_agent_id LEFT JOIN support_tickets t ON t.conversation_id=c.id WHERE 1=1");
        List<Object> args = new ArrayList<>();
        if (status != null && !status.isBlank()) { sql.append(" AND c.status=?"); args.add(status); }
        if (agentId != null) { sql.append(" AND c.assigned_agent_id=?"); args.add(agentId); }
        sql.append(" ORDER BY COALESCE(c.last_message_at,c.created_at) DESC");
        return jdbc.queryForList(sql.toString(), args.toArray());
    }

    public Map<String, Object> adminConversation(long id) { return conversationDetail(id, null, true); }

    public List<Map<String, Object>> adminMessages(long id) {
        return jdbc.queryForList("SELECT m.id,m.conversation_id,m.sender_id,m.sender_type,m.message_type,m.body,m.is_internal,m.created_at,u.name AS sender_name " +
                "FROM support_conversation_messages m LEFT JOIN users u ON u.id=m.sender_id WHERE m.conversation_id=? ORDER BY m.id", id);
    }

    @Transactional
    public Map<String, Object> agentSendMessage(long id, long agentId, SendMessageRequest request) {
        conversation(id);
        boolean internal = Boolean.TRUE.equals(request.internal());
        insertMessage(id, agentId, "AGENT", request.body(), internal, request.attachmentIds());
        boolean hasTicket = !jdbc.queryForList("SELECT 1 FROM support_tickets WHERE conversation_id=? LIMIT 1", id).isEmpty();
        if (hasTicket) {
            jdbc.update("UPDATE support_conversations SET handling_mode='HUMAN',last_message_at=NOW(6),updated_at=NOW(6) WHERE id=?", id);
        } else {
            jdbc.update("UPDATE support_conversations SET status=CASE WHEN ?=TRUE THEN status ELSE 'WAITING_FOR_CUSTOMER' END,handling_mode='HUMAN',last_message_at=NOW(6),updated_at=NOW(6) WHERE id=?", internal, id);
        }
        publishConversation(id, agentId);
        Map<String, Object> c = conversation(id);
        // Long customerId = ((Number)c.get("customer_id")).longValue();
        String customerEmail = String.valueOf(c.get("customer_email"));
        if (!internal) {
            afterCommit(() -> {
                messaging.convertAndSendToUser(customerEmail, "/queue/support", Map.of("type", "MESSAGE", "conversationId", id));
                SupportEmailNotificationService notifier = emailNotifier.getIfAvailable();
                if (notifier != null) notifier.send(customerEmail, "New reply from LuviaB Support",
                        "Our support team has replied to your conversation. Sign in to your LuviaB account to view the reply.");
            });
        }
        return adminConversation(id);
    }

    @Transactional
    public void assignConversation(long id, Long agentId, long actorId) {
        conversation(id);
        String agentName = null;
        if (agentId != null) {
            ensureAgent(agentId);
            agentName = jdbc.queryForObject("SELECT name FROM users WHERE id=?", String.class, agentId);
        }
        jdbc.update("UPDATE support_conversations SET assigned_agent_id=?,status=CASE WHEN EXISTS(SELECT 1 FROM support_tickets t WHERE t.conversation_id=?) THEN status WHEN ? IS NULL THEN 'WAITING_FOR_AGENT' ELSE 'HUMAN_ACTIVE' END,handling_mode=CASE WHEN ? IS NULL THEN 'BOT' ELSE 'HUMAN' END,last_message_at=CASE WHEN ? IS NOT NULL THEN NOW(6) ELSE last_message_at END,updated_at=NOW(6) WHERE id=?",
                agentId, id, agentId, agentId, agentId, id);
        if (agentId != null) {
            String display = (agentName != null && !agentName.isBlank()) ? agentName.trim() : "A support agent";
            jdbc.update("INSERT INTO support_conversation_messages(conversation_id,sender_id,sender_type,message_type,body,is_internal) VALUES(?,?,'SYSTEM','SYSTEM',?,FALSE)",
                    id, agentId, display + " has joined the conversation.");
        }
        event(id, actorId, "AGENT_ASSIGNED", "{\"agentId\":" + (agentId == null ? "null" : agentId) + "}");
        publishConversation(id, actorId);
        afterCommit(() -> notifyAgents(Map.of("type", "CONVERSATION_ASSIGNED", "conversationId", id, "agentId", agentId == null ? 0 : agentId)));
    }

    @Transactional
    public void setConversationStatus(long id, String status, long actorId) {
        Set<String> allowed = Set.of("BOT_ACTIVE", "WAITING_FOR_AGENT", "HUMAN_ACTIVE", "WAITING_FOR_CUSTOMER", "RESOLVED", "CLOSED");
        if (!allowed.contains(status)) throw SupportException.badRequest("Unsupported conversation status");
        conversation(id);
        if (!jdbc.queryForList("SELECT 1 FROM support_tickets WHERE conversation_id=? LIMIT 1", id).isEmpty()) {
            throw SupportException.badRequest("This conversation was escalated to a ticket. Update the ticket status instead.");
        }
        jdbc.update("UPDATE support_conversations SET status=?,closed_at=CASE WHEN ? IN ('CLOSED','RESOLVED') THEN NOW(6) ELSE NULL END,updated_at=NOW(6) WHERE id=?", status, status, id);
        event(id, actorId, "STATUS_CHANGED", "{\"status\":\"" + status + "\"}");
        publishConversation(id, actorId);
    }

    public void publishTyping(long conversationId, String email, boolean agent, boolean typing) {
        long actorId = userId(email);
        Map<String, Object> c = conversation(conversationId);
        if (!agent) requireConversationOwner(conversationId, actorId);
        Map<String, Object> payload = Map.of("type", "TYPING", "conversationId", conversationId, "userId", actorId, "typing", typing);
        if (agent) {
            String customerEmail = String.valueOf(c.get("customer_email"));
            messaging.convertAndSendToUser(customerEmail, "/queue/support", payload);
        } else if (c.get("assigned_agent_id") != null) {
            Long assignedId = ((Number)c.get("assigned_agent_id")).longValue();
            String agentEmail = jdbc.queryForObject("SELECT email FROM users WHERE id=?", String.class, assignedId);
            messaging.convertAndSendToUser(agentEmail, "/queue/support", payload);
        } else {
            notifyAgents(payload);
        }
    }

    public List<Map<String, Object>> adminTickets(String status, String priority, Long agentId) {
        StringBuilder sql = new StringBuilder("SELECT t.ticket_number,t.id,t.conversation_id,t.customer_id,u.name AS customer_name,u.email AS customer_email,t.title,t.subject,t.category,t.priority,t.status,t.assigned_agent_id,a.name AS assigned_agent_name,t.created_at,t.updated_at FROM support_tickets t JOIN users u ON u.id=t.customer_id LEFT JOIN users a ON a.id=t.assigned_agent_id WHERE 1=1");
        List<Object> args = new ArrayList<>();
        if (status != null && !status.isBlank()) { sql.append(" AND t.status=?"); args.add(status); }
        if (priority != null && !priority.isBlank()) { sql.append(" AND t.priority=?"); args.add(priority); }
        if (agentId != null) { sql.append(" AND t.assigned_agent_id=?"); args.add(agentId); }
        sql.append(" ORDER BY t.created_at DESC");
        return jdbc.queryForList(sql.toString(), args.toArray());
    }

    public Map<String, Object> adminTicket(String number) { return ticketDetail(number, null, true); }

    @Transactional
    public void updateTicketStatus(String number, String status, String note, long actorId) {
        Set<String> allowed = Set.of("OPEN", "IN_PROGRESS", "WAITING_FOR_CUSTOMER", "RESOLVED", "CLOSED");
        if (!allowed.contains(status)) throw SupportException.badRequest("Unsupported ticket status");
        Map<String, Object> t = one("SELECT * FROM support_tickets WHERE ticket_number=?", number);
        String old = String.valueOf(t.get("status"));
        long id = ((Number)t.get("id")).longValue();
        long convId = ((Number)t.get("conversation_id")).longValue();
        jdbc.update("UPDATE support_tickets SET status=?,resolved_at=CASE WHEN ?='RESOLVED' THEN NOW(6) ELSE resolved_at END,closed_at=CASE WHEN ?='CLOSED' THEN NOW(6) ELSE NULL END,updated_at=NOW(6) WHERE id=?", status, status, status, id);
        ticketEvent(id, actorId, "STATUS_CHANGED", old, status, note);
        event(convId, actorId, "TICKET_STATUS_CHANGED", "{\"ticketNumber\":\"" + number + "\",\"from\":\"" + old + "\",\"to\":\"" + status + "\"}");
        if ("CLOSED".equals(status) || "RESOLVED".equals(status)) {
            jdbc.update("INSERT INTO support_conversation_messages(conversation_id,sender_id,sender_type,message_type,body,is_internal) VALUES(?,NULL,'SYSTEM','SYSTEM',?,FALSE)",
                    convId, "Ticket " + number + " has been marked as " + status.toLowerCase(Locale.ROOT) + ".");
            publishConversation(convId, actorId);
        }
        publishTicket(number, t);
    }

    @Transactional
    public void updateTicketPriority(String number, String priority, String note, long actorId) {
        Set<String> allowed = Set.of("LOW", "NORMAL", "HIGH", "URGENT");
        if (!allowed.contains(priority)) throw SupportException.badRequest("Unsupported ticket priority");
        Map<String, Object> t = one("SELECT * FROM support_tickets WHERE ticket_number=?", number);
        String old = String.valueOf(t.get("priority"));
        long id = ((Number)t.get("id")).longValue();
        long convId = ((Number)t.get("conversation_id")).longValue();
        jdbc.update("UPDATE support_tickets SET priority=?,updated_at=NOW(6) WHERE id=?", priority, id);
        ticketEvent(id, actorId, "PRIORITY_CHANGED", old, priority, note);
        event(convId, actorId, "TICKET_PRIORITY_CHANGED", "{\"ticketNumber\":\"" + number + "\",\"from\":\"" + old + "\",\"to\":\"" + priority + "\"}");
        publishTicket(number, t);
    }

    @Transactional
    public void assignTicket(String number, Long agentId, long actorId) {
        if (agentId != null) ensureAgent(agentId);
        Map<String, Object> t = one("SELECT * FROM support_tickets WHERE ticket_number=?", number);
        long id = ((Number)t.get("id")).longValue();
        String old = t.get("assigned_agent_id") == null ? null : String.valueOf(t.get("assigned_agent_id"));
        jdbc.update("UPDATE support_tickets SET assigned_agent_id=?,updated_at=NOW(6) WHERE id=?", agentId, id);
        ticketEvent(id, actorId, "AGENT_ASSIGNED", old, agentId == null ? null : String.valueOf(agentId), null);
        assignConversation(((Number)t.get("conversation_id")).longValue(), agentId, actorId);
        publishTicket(number, t);
    }

    @Transactional
    public Map<String, Object> uploadAttachment(long conversationId, long userId, boolean agent, String filename, String key, String contentType, long size) {
        if (agent) conversation(conversationId); else requireConversationOwner(conversationId, userId);
        jdbc.update("INSERT INTO support_attachments(conversation_id,uploaded_by,original_filename,storage_key,content_type,size_bytes) VALUES(?,?,?,?,?,?)",
                conversationId, userId, filename, key, contentType, size);
        long id = jdbc.queryForObject("SELECT LAST_INSERT_ID()", Long.class);
        return one("SELECT id,conversation_id,original_filename,content_type,size_bytes,created_at FROM support_attachments WHERE id=?", id);
    }

    public String attachmentFolder(long conversationId) {
        List<String> tickets = jdbc.queryForList(
                "SELECT ticket_number FROM support_tickets WHERE conversation_id=? ORDER BY id DESC LIMIT 1",
                String.class, conversationId);
        if (!tickets.isEmpty() && tickets.get(0) != null && !tickets.get(0).isBlank()) {
            return tickets.get(0);
        }
        return "conv-" + conversationId;
    }

    public Map<String, Object> attachment(long attachmentId) {
        return one("SELECT a.*,c.customer_id FROM support_attachments a JOIN support_conversations c ON c.id=a.conversation_id WHERE a.id=?", attachmentId);
    }

    private void insertMessage(long conversationId, long senderId, String senderType, String body, boolean internal, List<Long> attachmentIds) {
        jdbc.update("INSERT INTO support_conversation_messages(conversation_id,sender_id,sender_type,message_type,body,is_internal) VALUES(?,?,?,'TEXT',?,?)",
                conversationId, senderId, senderType, body.trim(), internal);
        long messageId = jdbc.queryForObject("SELECT LAST_INSERT_ID()", Long.class);
        if (attachmentIds != null) for (Long attachmentId : attachmentIds) {
            int updated = jdbc.update("UPDATE support_attachments SET message_id=? WHERE id=? AND conversation_id=? AND uploaded_by=? AND message_id IS NULL",
                    messageId, attachmentId, conversationId, senderId);
            if (updated != 1) throw SupportException.badRequest("One or more attachments are invalid for this message");
        }
    }

    private void ensureAgent(long id) {
        Integer count = jdbc.queryForObject("SELECT COUNT(*) FROM users u JOIN user_roles ur ON ur.user_id=u.id JOIN roles r ON r.id=ur.role_id WHERE u.id=? AND u.enabled=TRUE AND r.name IN ('SUPPORT_AGENT','ADMIN','SUPER_ADMIN')", Integer.class, id);
        if (count == null || count == 0) throw SupportException.badRequest("Selected user is not an active support agent");
    }

    private Map<String, Object> conversationDetail(long id, Long customerId, boolean admin) {
        return conversationDetail(id, customerId, admin, admin);
    }

    private Map<String, Object> conversationDetail(long id, Long customerId, boolean admin, boolean includePostEscalation) {
        Map<String, Object> c = conversation(id);
        if (customerId != null && ((Number)c.get("customer_id")).longValue() != customerId) throw SupportException.notFound("Conversation not found");
        List<Map<String, Object>> messages = admin ? adminMessages(id) : customerMessages(id, customerId, includePostEscalation);
        List<Map<String, Object>> attachments = jdbc.queryForList("SELECT id,message_id,original_filename,content_type,size_bytes,created_at FROM support_attachments WHERE conversation_id=? ORDER BY id", id);
        Map<String, Object> result = new LinkedHashMap<>(c);
        Object agentEmailObj = result.get("assigned_agent_email");
        Object customerEmailObj = result.get("customer_email");
        result.put("assigned_agent_online", agentEmailObj != null && isUserOnline(String.valueOf(agentEmailObj)));
        result.put("customer_online", customerEmailObj != null && isUserOnline(String.valueOf(customerEmailObj)));
        if (!admin) result.remove("assigned_agent_email");
        result.put("messages", messages);
        result.put("attachments", attachments);
        List<Map<String, Object>> linkedTickets = jdbc.queryForList(
                "SELECT id,ticket_number,status,priority,assigned_agent_id,created_at,updated_at FROM support_tickets WHERE conversation_id=? LIMIT 1", id);
        if (!linkedTickets.isEmpty()) {
            Map<String, Object> ticketRow = new LinkedHashMap<>(linkedTickets.get(0));
            List<String> executedNotes = jdbc.queryForList(
                    "SELECT note FROM support_ticket_events WHERE ticket_id=? AND note LIKE 'Support exception %' ORDER BY id DESC LIMIT 1",
                    String.class,
                    ticketRow.get("id")
            );
            if (!executedNotes.isEmpty()) {
                ticketRow.put("executed_exception", executedNotes.get(0));
            }
            result.put("ticket", ticketRow);
        }
        if (admin) result.put("events", jdbc.queryForList("SELECT * FROM support_conversation_events WHERE conversation_id=? ORDER BY id", id));
        return result;
    }

    private Map<String, Object> ticketDetail(String number, Long customerId, boolean admin) {
        Map<String, Object> t = one("SELECT t.*,u.name AS customer_name,u.email AS customer_email,a.name AS assigned_agent_name FROM support_tickets t JOIN users u ON u.id=t.customer_id LEFT JOIN users a ON a.id=t.assigned_agent_id WHERE t.ticket_number=?", number);
        if (customerId != null && ((Number)t.get("customer_id")).longValue() != customerId) throw SupportException.notFound("Ticket not found");
        long conversationId = ((Number)t.get("conversation_id")).longValue();
        Map<String, Object> result = new LinkedHashMap<>(t);
        result.put("conversation", conversationDetail(conversationId, customerId, admin, true));
        if (admin) {
            result.put("ticketEvents", jdbc.queryForList("SELECT e.*,u.name AS actor_name FROM support_ticket_events e LEFT JOIN users u ON u.id=e.actor_id WHERE e.ticket_id=? ORDER BY e.id", t.get("id")));
        } else {
            result.put("ticketEvents", jdbc.queryForList("SELECT id,event_type,old_value,new_value,created_at FROM support_ticket_events WHERE ticket_id=? AND event_type IN ('TICKET_CREATED','STATUS_CHANGED') ORDER BY id", t.get("id")));
        }
        return result;
    }

    private void event(long conversationId, Long actorId, String type, String details) {
        jdbc.update("INSERT INTO support_conversation_events(conversation_id,actor_id,event_type,details) VALUES(?,?,?,CAST(? AS JSON))", conversationId, actorId, type, details);
    }

    private void ticketEvent(long ticketId, Long actorId, String type, String oldValue, String newValue, String note) {
        jdbc.update("INSERT INTO support_ticket_events(ticket_id,actor_id,event_type,old_value,new_value,note) VALUES(?,?,?,?,?,?)", ticketId, actorId, type, oldValue, newValue, note);
    }

    private void publishConversation(long id, long actorId) {
        afterCommit(() -> {
            Map<String, Object> c = conversation(id);
            String customerEmail = String.valueOf(c.get("customer_email"));
            Map<String, Object> payload = Map.of("type", "CONVERSATION_UPDATED", "conversationId", id);
            messaging.convertAndSendToUser(customerEmail, "/queue/support", payload);
            if (c.get("assigned_agent_id") != null) {
                Long assignedId = ((Number)c.get("assigned_agent_id")).longValue();
                String agentEmail = jdbc.queryForObject("SELECT email FROM users WHERE id=?", String.class, assignedId);
                messaging.convertAndSendToUser(agentEmail, "/queue/support", payload);
            } else {
                // No assigned agent — broadcast to all agents/admins so the panel updates in real-time.
                notifyAgents(payload);
            }
        });
    }

    private void publishTicket(String number, Map<String, Object> ticket) {
        afterCommit(() -> {
            Long customerId = ((Number)ticket.get("customer_id")).longValue();
            String email = jdbc.queryForObject("SELECT email FROM users WHERE id=?", String.class, customerId);
            messaging.convertAndSendToUser(email, "/queue/support", Map.of("type", "TICKET_UPDATED", "ticketNumber", number));
            notifyAgents(Map.of("type", "TICKET_UPDATED", "ticketNumber", number));
        });
    }

    private void afterCommit(Runnable action) {
        if (org.springframework.transaction.support.TransactionSynchronizationManager.isSynchronizationActive()) {
            org.springframework.transaction.support.TransactionSynchronizationManager.registerSynchronization(
                    new org.springframework.transaction.support.TransactionSynchronization() {
                        @Override public void afterCommit() { action.run(); }
                    });
        } else {
            action.run();
        }
    }

    private void notifyAgents(Map<String, Object> payload) {
        List<String> emails = jdbc.queryForList("SELECT DISTINCT u.email FROM users u JOIN user_roles ur ON ur.user_id=u.id JOIN roles r ON r.id=ur.role_id WHERE u.enabled=TRUE AND r.name IN ('SUPPORT_AGENT','ADMIN','SUPER_ADMIN')", String.class);
        for (String email : emails) messaging.convertAndSendToUser(email, "/queue/support", payload);
    }

    private String blankToNull(String value) { return value == null || value.isBlank() ? null : value.trim(); }
}
