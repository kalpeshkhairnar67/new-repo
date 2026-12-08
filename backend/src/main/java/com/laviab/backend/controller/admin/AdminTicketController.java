
package com.laviab.backend.controller.admin;

import com.laviab.backend.dto.request.AssignAgentRequest;
import com.laviab.backend.dto.request.UpdateTicketPriorityRequest;
import com.laviab.backend.dto.request.UpdateTicketStatusRequest;
import com.laviab.backend.dto.response.OrderResponse;
import com.laviab.backend.service.support.ConversationService;
import com.laviab.backend.service.support.SupportExceptionResolutionService;
import com.laviab.backend.service.support.TicketService;

import jakarta.validation.Valid;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin/support/tickets")
@PreAuthorize("hasAnyRole('ADMIN', 'SUPER_ADMIN', 'SUPPORT_AGENT')")
public class AdminTicketController {

    private final TicketService ticketService;
    private final ConversationService conversationService;
    private final SupportExceptionResolutionService exceptionResolutionService;

    public AdminTicketController(
            TicketService ticketService,
            ConversationService conversationService,
            SupportExceptionResolutionService exceptionResolutionService) {
        this.ticketService = ticketService;
        this.conversationService = conversationService;
        this.exceptionResolutionService = exceptionResolutionService;
    }

    @GetMapping
    public List<Map<String, Object>> list(
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String priority,
            @RequestParam(required = false) Long agentId) {

        return ticketService.adminTickets(status, priority, agentId);
    }

    @GetMapping("/{ticketNumber}")
    public Map<String, Object> detail(
            @PathVariable String ticketNumber) {

        return ticketService.adminTicket(ticketNumber);
    }

    @PatchMapping("/{ticketNumber}/status")
    public Map<String, Object> updateStatus(
            Authentication authentication,
            @PathVariable String ticketNumber,
            @Valid @RequestBody UpdateTicketStatusRequest request) {

        ticketService.updateStatus(
                ticketNumber,
                request.status(),
                request.note(),
                conversationService.userId(authentication.getName())
        );

        return ticketService.adminTicket(ticketNumber);
    }

    @PatchMapping("/{ticketNumber}/priority")
    public Map<String, Object> updatePriority(
            Authentication authentication,
            @PathVariable String ticketNumber,
            @Valid @RequestBody UpdateTicketPriorityRequest request) {

        ticketService.updatePriority(
                ticketNumber,
                request.priority(),
                request.note(),
                conversationService.userId(authentication.getName())
        );

        return ticketService.adminTicket(ticketNumber);
    }

    @PatchMapping("/{ticketNumber}/assignment")
    public Map<String, Object> assign(
            Authentication authentication,
            @PathVariable String ticketNumber,
            @Valid @RequestBody AssignAgentRequest request) {

        ticketService.assign(
                ticketNumber,
                request.agentId(),
                conversationService.userId(authentication.getName())
        );

        return ticketService.adminTicket(ticketNumber);
    }

    @GetMapping("/{ticketNumber}/customer-orders")
    public List<OrderResponse> customerOrders(
            @PathVariable String ticketNumber) {
        return exceptionResolutionService.getCustomerOrdersForTicket(ticketNumber);
    }

    @PostMapping("/{ticketNumber}/exception-action")
    public Map<String, Object> executeExceptionAction(
            Authentication authentication,
            @PathVariable String ticketNumber,
            @RequestBody SupportExceptionResolutionService.ExceptionActionRequest request) {
        return exceptionResolutionService.executeExceptionAction(
                authentication.getName(),
                ticketNumber,
                request
        );
    }
}
