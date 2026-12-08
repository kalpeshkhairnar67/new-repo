
package com.laviab.backend.controller.admin;

import com.laviab.backend.dto.request.AssignAgentRequest;
import com.laviab.backend.dto.request.UpdateConversationStatusRequest;
import com.laviab.backend.service.support.ConversationService;

import jakarta.validation.Valid;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin/support/conversations")
@PreAuthorize("hasAnyRole('ADMIN', 'SUPER_ADMIN', 'SUPPORT_AGENT')")
public class AdminConversationController {

    private final ConversationService conversationService;

    public AdminConversationController(ConversationService conversationService) {
        this.conversationService = conversationService;
    }

    @GetMapping
    public List<Map<String, Object>> inbox(
            @RequestParam(required = false) String status,
            @RequestParam(required = false) Long agentId) {

        return conversationService.adminInbox(status, agentId);
    }

    @GetMapping("/{id}")
    public Map<String, Object> detail(@PathVariable long id) {
        return conversationService.adminDetail(id);
    }

    @PatchMapping("/{id}/assignment")
    public Map<String, Object> assign(
            Authentication auth,
            @PathVariable long id,
            @Valid @RequestBody AssignAgentRequest request) {

        conversationService.assign(
                id,
                request.agentId(),
                conversationService.userId(auth.getName())
        );

        return conversationService.adminDetail(id);
    }

    @PatchMapping("/{id}/status")
    public Map<String, Object> updateStatus(
            Authentication auth,
            @PathVariable long id,
            @Valid @RequestBody UpdateConversationStatusRequest request) {

        conversationService.updateStatus(
                id,
                request.status(),
                conversationService.userId(auth.getName())
        );

        return conversationService.adminDetail(id);
    }
}
