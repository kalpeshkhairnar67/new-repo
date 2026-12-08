package com.laviab.backend.websocket.controller;

import com.laviab.backend.dto.request.SendMessageRequest;
import com.laviab.backend.service.support.ConversationService;
import com.laviab.backend.service.support.MessageService;

import jakarta.validation.Valid;
import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Controller;
import java.security.Principal;

@Controller
public class SupportWebSocketController {
    private final ConversationService conversations;
    private final MessageService messages;
    public SupportWebSocketController(ConversationService conversations, MessageService messages) { this.conversations=conversations; this.messages=messages; }

    public record Typing(boolean typing) {}

    @MessageMapping("/support/conversations/{conversationId}/typing")
    public void typing(@DestinationVariable long conversationId, Typing request, Principal principal) {
        if (principal == null) throw new org.springframework.messaging.MessageDeliveryException("Unauthenticated connection");
        Authentication auth = (Authentication) principal;
        boolean agent = auth.getAuthorities().stream().anyMatch(a ->
                a.getAuthority().equals("ROLE_SUPPORT_AGENT") || a.getAuthority().equals("ROLE_ADMIN") || a.getAuthority().equals("ROLE_SUPER_ADMIN"));
        messages.publishTyping(conversationId, auth.getName(), agent, request != null && request.typing());
    }

    @MessageMapping("/support/conversations/{conversationId}/messages")
    public void send(@DestinationVariable long conversationId, @Valid SendMessageRequest request, Principal principal) {
        if (principal == null) throw new org.springframework.messaging.MessageDeliveryException("Unauthenticated connection");
        Authentication auth = (Authentication) principal;
        long userId = conversations.userId(auth.getName());
        boolean agent = auth.getAuthorities().stream().anyMatch(a ->
                a.getAuthority().equals("ROLE_SUPPORT_AGENT") || a.getAuthority().equals("ROLE_ADMIN") || a.getAuthority().equals("ROLE_SUPER_ADMIN"));
        if (agent) messages.agentSend(conversationId, userId, request);
        else {
            if (Boolean.TRUE.equals(request.internal())) throw new org.springframework.messaging.MessageDeliveryException("Customers cannot send internal notes");
            messages.customerSend(conversationId, userId, request);
        }
    }
}
