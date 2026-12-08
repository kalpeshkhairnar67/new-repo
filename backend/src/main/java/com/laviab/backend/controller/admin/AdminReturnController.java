
package com.laviab.backend.controller.admin;

import com.laviab.backend.dto.request.ReviewReturnRequest;
import com.laviab.backend.dto.request.ReturnInspectionRequest;
import com.laviab.backend.dto.response.ReturnInspectionResponse;
import com.laviab.backend.dto.response.ReturnRequestResponse;
import com.laviab.backend.service.admin.ReturnManagementService;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin/return-requests")
@PreAuthorize("hasAnyRole('ADMIN', 'SUPER_ADMIN')")
public class AdminReturnController {

    private final ReturnManagementService returnManagementService;

    public AdminReturnController(
            ReturnManagementService returnManagementService) {
        this.returnManagementService = returnManagementService;
    }

    /**
     * Admin views return and replacement requests.
     */
    @GetMapping
    public List<ReturnRequestResponse> getReturnRequests(
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String resolutionType,
            @RequestParam(required = false) String orderNumber) {

        return returnManagementService.getAdminRequests(
                status,
                resolutionType,
                orderNumber
        );
    }

    /**
     * Admin views a specific return request.
     */
    @GetMapping("/{requestId}")
    public ReturnRequestResponse getReturnRequest(
            @PathVariable Long requestId) {

        return returnManagementService.getAdminRequest(requestId);
    }

    /**
     * Admin approves or rejects a return/replacement request.
     */
    @PatchMapping("/{requestId}/review")
    public ReturnRequestResponse reviewReturnRequest(
            Authentication authentication,
            @PathVariable Long requestId,
            @Valid @RequestBody ReviewReturnRequest request) {

        return returnManagementService.reviewRequest(
                authentication.getName(),
                requestId,
                request
        );
    }

    /**
     * Admin records warehouse inspection results.
     *
     * Supports accepted and rejected quantities.
     * Inventory disposition is handled separately.
     */
    @PostMapping("/{requestId}/inspections")
    public ReturnInspectionResponse recordInspection(
            Authentication authentication,
            @PathVariable Long requestId,
            @Valid @RequestBody ReturnInspectionRequest request) {

        return returnManagementService.recordInspection(
                authentication.getName(),
                requestId,
                request
        );
    }

    /**
     * Admin views inspection history for a return request.
     */
    @GetMapping("/{requestId}/inspections")
    public List<ReturnInspectionResponse> getInspectionHistory(
            @PathVariable Long requestId) {

        return returnManagementService.getInspectionHistory(requestId);
    }

    /**
     * Admin updates return pickup progress (scheduled, assigned, picked up, received, failed).
     */
    @PatchMapping("/{requestId}/pickup")
    public ReturnRequestResponse updatePickupStatus(
            Authentication authentication,
            @PathVariable Long requestId,
            @Valid @RequestBody UpdateReturnPickupRequest request) {

        return returnManagementService.updatePickupStatus(
                authentication.getName(),
                requestId,
                request.pickupStatus(),
                request.providerType(),
                request.providerName(),
                request.riderId(),
                request.trackingNumber(),
                request.shippingAwb(),
                request.failureReason()
        );
    }

    @PostMapping("/{requestId}/items/{itemId}/convert-to-refund")
    public ReturnRequestResponse convertReplacementToRefund(
            Authentication authentication,
            @PathVariable Long requestId,
            @PathVariable Long itemId,
            @RequestBody(required = false) ConvertToRefundRequest request) {

        return returnManagementService.convertReplacementToRefund(
                authentication.getName(),
                requestId,
                itemId,
                request == null ? null : request.note()
        );
    }

    public record ConvertToRefundRequest(String note) {
    }

    public record UpdateReturnPickupRequest(
            @NotBlank(message = "Pickup status is required")
            String pickupStatus,
            String providerType,
            String providerName,
            Long riderId,
            String trackingNumber,
            String shippingAwb,
            String failureReason
    ) {
    }
}
