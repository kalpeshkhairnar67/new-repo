package com.laviab.backend.service.support;

import org.springframework.stereotype.Service;
import java.util.*;

@Service
public class AttachmentService {
    private final SupportWorkflowService workflow;

    public AttachmentService(SupportWorkflowService workflow) {
        this.workflow = workflow;
    }

    public Map<String, Object> register(long conversationId, long userId, boolean agent, String filename, String key,
            String contentType, long size) {
        return workflow.uploadAttachment(conversationId, userId, agent, filename, key, contentType, size);
    }

    public String folder(long conversationId) {
        return workflow.attachmentFolder(conversationId);
    }

    public Map<String, Object> get(long attachmentId) {
        return workflow.attachment(attachmentId);
    }
}
