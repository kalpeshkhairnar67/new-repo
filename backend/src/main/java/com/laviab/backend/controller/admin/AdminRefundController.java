
package com.laviab.backend.controller.admin;

import com.laviab.backend.dto.request.CreateRefundAllocationRequest;
import com.laviab.backend.dto.response.RefundAllocationResponse;
import com.laviab.backend.service.admin.RefundAllocationService;

import jakarta.validation.Valid;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin/refunds")
@PreAuthorize("hasAnyRole('ADMIN', 'SUPER_ADMIN')")
public class AdminRefundController {

    private final RefundAllocationService refundAllocationService;

    public AdminRefundController(
            RefundAllocationService refundAllocationService) {
        this.refundAllocationService = refundAllocationService;
    }

    /**
     * Admin views refund allocations.
     */
    @GetMapping
    public List<RefundAllocationResponse> getRefundAllocations(
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String orderNumber) {

        return refundAllocationService.getAdminRefunds(
                status,
                orderNumber
        );
    }

    /**
     * Admin views one refund allocation.
     */
    @GetMapping("/{refundAllocationId}")
    public RefundAllocationResponse getRefundAllocation(
            @PathVariable Long refundAllocationId) {

        return refundAllocationService.getRefundAllocation(
                refundAllocationId
        );
    }

    /**
     * Admin creates and authorizes a refund allocation.
     *
     * Supported modes:
     *
     * WALLET_ONLY
     * ORIGINAL_SOURCE
     * CUSTOM_SPLIT
     * MANUAL_PAYOUT
     *
     * The service validates the refundable balance and original
     * payment contributions before processing.
     *
     * External payment gateway calls must be processed asynchronously.
     */
    @PostMapping
    public RefundAllocationResponse createRefundAllocation(
            Authentication authentication,
            @Valid @RequestBody CreateRefundAllocationRequest request) {

        return refundAllocationService.createRefundAllocation(
                authentication.getName(),
                request
        );
    }

    /**
     * Admin retries a failed refund leg.
     *
     * The service must use the original idempotency key or a
     * safely managed retry mechanism to avoid duplicate refunds.
     */
    @PostMapping("/{refundAllocationId}/retry")
    public RefundAllocationResponse retryRefund(
            Authentication authentication,
            @PathVariable Long refundAllocationId) {

        return refundAllocationService.retryRefund(
                authentication.getName(),
                refundAllocationId
        );
    }

    /**
     * Admin marks a manual COD payout leg as completed.
     */
    @PostMapping("/{refundAllocationId}/manual-complete")
    public RefundAllocationResponse completeManualPayout(
            Authentication authentication,
            @PathVariable Long refundAllocationId,
            @RequestParam(required = false) String note) {

        return refundAllocationService.completeManualPayout(
                authentication.getName(),
                refundAllocationId,
                note
        );
    }
}
