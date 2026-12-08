package com.laviab.backend.service.support;

import com.laviab.backend.dto.request.SendMessageRequest;
import org.springframework.stereotype.Service;
import java.util.*;

@Service
public class MessageService {
    private final SupportWorkflowService workflow;

    public MessageService(SupportWorkflowService workflow) {
        this.workflow = workflow;
    }

    public List<Map<String, Object>> customerHistory(long id, long customerId) {
        return workflow.customerMessages(id, customerId);
    }

    public Map<String, Object> customerSend(long id, long customerId, SendMessageRequest request) {
        return workflow.customerSendMessage(id, customerId, request);
    }

    public List<Map<String, Object>> adminHistory(long id) {
        return workflow.adminMessages(id);
    }

    public Map<String, Object> agentSend(long id, long agentId, SendMessageRequest request) {
        return workflow.agentSendMessage(id, agentId, request);
    }

    public void publishTyping(long id, String email, boolean agent, boolean typing) {
        workflow.publishTyping(id, email, agent, typing);
    }
}
