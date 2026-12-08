
package com.laviab.backend.controller.admin;

import com.laviab.backend.dto.request.ReviewCancellationRequest;
import com.laviab.backend.dto.request.UpdateCancellationWarehouseStatusRequest;
import com.laviab.backend.dto.request.UpdateRtoStatusRequest;
import com.laviab.backend.dto.response.CancellationRequestResponse;
import com.laviab.backend.service.admin.AdminCancellationService;

import jakarta.validation.Valid;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin/cancellation-requests")
@PreAuthorize("hasAnyRole('ADMIN', 'SUPER_ADMIN')")
public class AdminCancellationController {

    private final AdminCancellationService cancellationService;

    public AdminCancellationController(
            AdminCancellationService cancellationService) {
        this.cancellationService = cancellationService;
    }

    /**
     * Admin views cancellation requests.
     *
     * Optional filters:
     * - status
     * - stage
     * - orderNumber
     */
    @GetMapping
    public List<CancellationRequestResponse> getCancellationRequests(
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String stage,
            @RequestParam(required = false) String orderNumber) {

        return cancellationService.getAdminRequests(
                status,
                stage,
                orderNumber
        );
    }

    /**
     * Admin views a particular cancellation request.
     */
    @GetMapping("/{requestId}")
    public CancellationRequestResponse getCancellationRequest(
            @PathVariable Long requestId) {

        return cancellationService.getAdminRequest(requestId);
    }

    /**
     * Admin approves or rejects a cancellation request.
     *
     * Approval does not automatically issue a refund.
     * The workflow depends on the order's fulfilment stage.
     */
    @PatchMapping("/{requestId}/review")
    public CancellationRequestResponse reviewCancellationRequest(
            Authentication authentication,
            @PathVariable Long requestId,
            @Valid @RequestBody ReviewCancellationRequest request) {

        return cancellationService.reviewRequest(
                authentication.getName(),
                requestId,
                request
        );
    }

    /**
     * Admin records warehouse confirmation.
     *
     * Examples:
     * - Packing stopped successfully.
     * - Parcel could not be stopped.
     * - Parcel is ready for rider pickup.
     */
    @PatchMapping("/{requestId}/warehouse-status")
    public CancellationRequestResponse updateWarehouseStatus(
            Authentication authentication,
            @PathVariable Long requestId,
            @Valid @RequestBody UpdateCancellationWarehouseStatusRequest request) {

        return cancellationService.updateWarehouseStatus(
                authentication.getName(),
                requestId,
                request
        );
    }

    /**
     * Admin records the rider/provider's RTO progress.
     *
     * The admin records updates received from the rider or
     * delivery provider. Refund authorization remains separate.
     */
    @PatchMapping("/{requestId}/rto-status")
    public CancellationRequestResponse updateRtoStatus(
            Authentication authentication,
            @PathVariable Long requestId,
            @Valid @RequestBody UpdateRtoStatusRequest request) {

        return cancellationService.updateRtoStatus(
                authentication.getName(),
                requestId,
                request
        );
    }
}
