package com.laviab.backend.service.support;

import org.springframework.stereotype.Service;
import java.util.*;

@Service
public class TicketService {
    private final SupportWorkflowService workflow;

    public TicketService(SupportWorkflowService workflow) {
        this.workflow = workflow;
    }

    public Map<String, Object> escalate(long id, long customerId) {
        return workflow.escalate(id, customerId);
    }

    public Map<String, Object> createTicket(long customerId, com.laviab.backend.dto.request.CreateTicketRequest request) {
        return workflow.createTicket(customerId, request);
    }

    public List<Map<String, Object>> customerTickets(long customerId) {
        return workflow.customerTickets(customerId);
    }

    public Map<String, Object> customerTicket(String number, long customerId) {
        return workflow.customerTicket(number, customerId);
    }

    public List<Map<String, Object>> adminTickets(String status, String priority, Long agentId) {
        return workflow.adminTickets(status, priority, agentId);
    }

    public Map<String, Object> adminTicket(String number) {
        return workflow.adminTicket(number);
    }

    public void updateStatus(String number, String status, String note, long actorId) {
        workflow.updateTicketStatus(number, status, note, actorId);
    }

    public void updatePriority(String number, String priority, String note, long actorId) {
        workflow.updateTicketPriority(number, priority, note, actorId);
    }

    public void assign(String number, Long agentId, long actorId) {
        workflow.assignTicket(number, agentId, actorId);
    }
}
