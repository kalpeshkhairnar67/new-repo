package com.laviab.backend.service.support;

import org.springframework.stereotype.Service;
import java.util.*;

@Service
public class DashboardService {
    private final SupportWorkflowService workflow;

    public DashboardService(SupportWorkflowService workflow) {
        this.workflow = workflow;
    }

    public Map<String, Object> summary() {
        return workflow.adminDashboard();
    }
}
