
package com.laviab.backend.controller.admin;

import com.laviab.backend.dto.request.CreateReplacementRequest;
import com.laviab.backend.dto.response.ReplacementResponse;
import com.laviab.backend.service.admin.ReplacementService;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin/replacements")
@PreAuthorize("hasAnyRole('ADMIN', 'SUPER_ADMIN')")
public class AdminReplacementController {

    private final ReplacementService replacementService;

    public AdminReplacementController(
            ReplacementService replacementService) {
        this.replacementService = replacementService;
    }

    /**
     * Admin views replacement requests.
     */
    @GetMapping
    public List<ReplacementResponse> getReplacementRequests(
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String orderNumber) {

        return replacementService.getReplacementRequests(
                status,
                orderNumber
        );
    }

    /**
     * Admin views replacement details.
     */
    @GetMapping("/{replacementItemId}")
    public ReplacementResponse getReplacement(
            @PathVariable Long replacementItemId) {

        return replacementService.getReplacement(replacementItemId);
    }

    /**
     * Admin approves and creates a replacement order.
     *
     * Supports:
     * - Selecting replacement product.
     * - Selecting replacement variant.
     * - Selecting replacement quantity.
     * - Checking replacement stock.
     * - Reserving replacement inventory.
     * - Creating a linked zero-value child order.
     *
     * The original order payment is not modified.
     */
    @PostMapping
    public ReplacementResponse createReplacement(
            Authentication authentication,
            @Valid @RequestBody CreateReplacementRequest request) {

        return replacementService.createReplacement(
                authentication.getName(),
                request
        );
    }

    /**
     * Admin views all replacements linked to an original order.
     */
    @GetMapping("/orders/{orderNumber}")
    public List<ReplacementResponse> getOrderReplacements(
            @PathVariable String orderNumber) {

        return replacementService.getOrderReplacements(orderNumber);
    }

    /**
     * Admin cancels a replacement that has not been dispatched.
     */
    @PatchMapping("/{replacementItemId}/cancel")
    public ReplacementResponse cancelReplacement(
            Authentication authentication,
            @PathVariable Long replacementItemId,
            @RequestParam(required = false) String reason) {

        return replacementService.cancelReplacement(
                authentication.getName(),
                replacementItemId,
                reason
        );
    }

    /**
     * Admin updates replacement shipment progress and advances replacement status.
     */
    @PatchMapping("/{replacementItemId}/shipment")
    public ReplacementResponse updateReplacementShipment(
            Authentication authentication,
            @PathVariable Long replacementItemId,
            @Valid @RequestBody UpdateReplacementShipmentRequest request) {

        return replacementService.updateShipmentStatus(
                authentication.getName(),
                replacementItemId,
                request.shipmentStatus(),
                request.providerType(),
                request.providerName(),
                request.trackingNumber(),
                request.shippingAwb(),
                request.failureReason()
        );
    }

    public record UpdateReplacementShipmentRequest(
            @NotBlank(message = "Shipment status is required")
            String shipmentStatus,
            String providerType,
            String providerName,
            String trackingNumber,
            String shippingAwb,
            String failureReason
    ) {
    }
}
