package com.laviab.backend.controller.admin;

import com.laviab.backend.service.catalogue.InventoryLogService;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin/inventory/logs")
public class InventoryLogController {

    private final InventoryLogService logService;

    public InventoryLogController(InventoryLogService logService) {
        this.logService = logService;
    }

    @GetMapping
    public List<Map<String, Object>> getRecentLogs() {
        return logService.getRecentLogs();
    }

    @GetMapping("/product/{productId}")
    public List<Map<String, Object>> getProductLogs(@PathVariable Long productId) {
        return logService.getLogsForProduct(productId);
    }

    @GetMapping("/paged")
    public Map<String, Object> getLogsPaged(
            @RequestParam(required = false) Long productId,
            @RequestParam(required = false) String q,
            org.springframework.data.domain.Pageable pageable
    ) {
        return logService.getLogsPaged(
                productId,
                q,
                pageable.getPageNumber(),
                pageable.getPageSize()
        );
    }
}
