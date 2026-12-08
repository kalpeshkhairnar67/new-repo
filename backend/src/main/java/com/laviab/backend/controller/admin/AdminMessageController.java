
package com.laviab.backend.controller.admin;

import com.laviab.backend.dto.request.SendMessageRequest;
import com.laviab.backend.service.support.ConversationService;
import com.laviab.backend.service.support.MessageService;

import jakarta.validation.Valid;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin/support/conversations/{id}/messages")
@PreAuthorize("hasAnyRole('ADMIN', 'SUPER_ADMIN', 'SUPPORT_AGENT')")
public class AdminMessageController {

    private final ConversationService conversationService;
    private final MessageService messageService;

    public AdminMessageController(
            ConversationService conversationService,
            MessageService messageService) {
        this.conversationService = conversationService;
        this.messageService = messageService;
    }

    @GetMapping
    public List<Map<String, Object>> history(@PathVariable long id) {
        return messageService.adminHistory(id);
    }

    @PostMapping
    public Map<String, Object> reply(
            Authentication authentication,
            @PathVariable long id,
            @Valid @RequestBody SendMessageRequest request) {

        return messageService.agentSend(
                id,
                conversationService.userId(authentication.getName()),
                request
        );
    }
}
