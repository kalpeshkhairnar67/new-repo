package com.laviab.backend.controller.admin;

import com.laviab.backend.dto.response.OrderResponse;
import com.laviab.backend.service.admin.AdminFulfilmentService;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin/orders")
@PreAuthorize("hasAnyRole('ADMIN', 'SUPER_ADMIN')")
public class AdminFulfilmentController {

    private final AdminFulfilmentService adminFulfilmentService;

    public AdminFulfilmentController(
            AdminFulfilmentService adminFulfilmentService
    ) {
        this.adminFulfilmentService = adminFulfilmentService;
    }

    /**
     * Admin updates order fulfilment status (packing, dispatch, transit, delivery).
     */
    @PatchMapping("/{orderNumber}/fulfilment-status")
    public ResponseEntity<OrderResponse> updateFulfilmentStatus(
            @PathVariable String orderNumber,
            @Valid @RequestBody UpdateFulfilmentStatusRequest request
    ) {
        return ResponseEntity.ok(
                adminFulfilmentService.updateFulfilmentStatus(
                        orderNumber,
                        request.fulfilmentStatus(),
                        request.note()
                )
        );
    }

    public record UpdateFulfilmentStatusRequest(
            @NotBlank(message = "Fulfilment status is required")
            String fulfilmentStatus,
            @Size(max = 1000, message = "Note cannot exceed 1000 characters")
            String note
    ) {
    }
}
