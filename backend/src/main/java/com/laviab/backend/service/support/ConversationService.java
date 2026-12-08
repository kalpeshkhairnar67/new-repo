package com.laviab.backend.service.support;

import com.laviab.backend.dto.request.CreateConversationRequest;
import org.springframework.stereotype.Service;
import java.util.*;

@Service
public class ConversationService {
    private final SupportWorkflowService workflow;

    public ConversationService(SupportWorkflowService workflow) {
        this.workflow = workflow;
    }

    public long userId(String email) {
        return workflow.userId(email);
    }

    public Map<String, Object> create(long customerId, CreateConversationRequest request) {
        return workflow.createConversation(customerId, request);
    }

    public List<Map<String, Object>> customerHistory(long customerId) {
        return workflow.customerConversations(customerId);
    }

    public Map<String, Object> customerDetail(long id, long customerId) {
        return workflow.customerConversation(id, customerId);
    }

    public List<Map<String, Object>> adminInbox(String status, Long agentId) {
        return workflow.adminConversations(status, agentId);
    }

    public Map<String, Object> adminDetail(long id) {
        return workflow.adminConversation(id);
    }

    public void assign(long id, Long agentId, long actorId) {
        workflow.assignConversation(id, agentId, actorId);
    }

    public void updateStatus(long id, String status, long actorId) {
        workflow.setConversationStatus(id, status, actorId);
    }
}
