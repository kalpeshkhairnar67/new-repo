package com.laviab.backend.service.support;

import org.springframework.stereotype.Service;
import java.util.*;

@Service
public class AgentService {
    private final SupportWorkflowService workflow;

    public AgentService(SupportWorkflowService workflow) {
        this.workflow = workflow;
    }

    public List<Map<String, Object>> listAgents() {
        return workflow.agents();
    }
}
