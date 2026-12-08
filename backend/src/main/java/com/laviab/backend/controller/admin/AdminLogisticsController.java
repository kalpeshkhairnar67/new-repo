package com.laviab.backend.controller.admin;

import com.laviab.backend.dto.request.UpdateCancellationWarehouseStatusRequest;
import com.laviab.backend.dto.request.UpdateRtoStatusRequest;
import com.laviab.backend.dto.response.CancellationRequestResponse;
import com.laviab.backend.dto.response.OrderResponse;
import com.laviab.backend.dto.response.ReplacementResponse;
import com.laviab.backend.dto.response.ReturnRequestResponse;
import com.laviab.backend.service.logistics.LogisticsAdapterRouter;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin/logistics")
@PreAuthorize("hasAnyRole('ADMIN', 'SUPER_ADMIN')")
public class AdminLogisticsController {

    private final LogisticsAdapterRouter router;

    public AdminLogisticsController(LogisticsAdapterRouter router) {
        this.router = router;
    }

    @PatchMapping("/orders/{orderNumber}/fulfilment")
    public ResponseEntity<OrderResponse> updateForwardFulfilment(
            @PathVariable String orderNumber,
            @Valid @RequestBody ForwardFulfilmentRequest request
    ) {
        return ResponseEntity.ok(
                router.resolve(request.providerType()).updateForwardFulfilment(
                        orderNumber,
                        request.fulfilmentStatus(),
                        request.note()
                )
        );
    }

    @PatchMapping("/orders/{orderNumber}/cod-collected")
    public ResponseEntity<OrderResponse> collectCod(
            Authentication authentication,
            @PathVariable String orderNumber,
            @RequestBody(required = false) CodCollectionRequest request
    ) {
        return ResponseEntity.ok(
                router.resolve(request == null ? null : request.providerType()).collectCodPayment(
                        orderNumber,
                        request == null ? null : request.collectionMode(),
                        request == null ? null : request.referenceNote(),
                        authentication == null ? null : authentication.getName()
                )
        );
    }

    @PatchMapping("/cancellations/{requestId}/warehouse")
    public ResponseEntity<CancellationRequestResponse> updateCancellationWarehouse(
            Authentication authentication,
            @PathVariable Long requestId,
            @RequestParam(required = false) String providerType,
            @Valid @RequestBody UpdateCancellationWarehouseStatusRequest request
    ) {
        return ResponseEntity.ok(
                router.resolve(providerType).notifyCancellationIntercept(
                        authentication.getName(),
                        requestId,
                        request
                )
        );
    }

    @PostMapping("/cancellations/{requestId}/rto")
    public ResponseEntity<CancellationRequestResponse> updateCancellationRto(
            Authentication authentication,
            @PathVariable Long requestId,
            @RequestParam(required = false) String providerType,
            @Valid @RequestBody UpdateRtoStatusRequest request
    ) {
        return ResponseEntity.ok(
                router.resolve(providerType).syncRtoStatus(
                        authentication.getName(),
                        requestId,
                        request
                )
        );
    }

    @PatchMapping("/returns/{requestId}/pickup")
    public ResponseEntity<ReturnRequestResponse> updateReturnPickup(
            Authentication authentication,
            @PathVariable Long requestId,
            @Valid @RequestBody ReturnPickupRequest request
    ) {
        return ResponseEntity.ok(
                router.resolve(request.providerType()).updateReturnPickup(
                        authentication.getName(),
                        requestId,
                        request.pickupStatus(),
                        request.providerName(),
                        request.riderId(),
                        request.trackingNumber(),
                        request.shippingAwb(),
                        request.failureReason()
                )
        );
    }

    @PatchMapping("/replacements/{replacementItemId}/shipment")
    public ResponseEntity<ReplacementResponse> updateReplacementShipment(
            Authentication authentication,
            @PathVariable Long replacementItemId,
            @Valid @RequestBody ReplacementShipmentRequest request
    ) {
        return ResponseEntity.ok(
                router.resolve(request.providerType()).updateReplacementShipment(
                        authentication.getName(),
                        replacementItemId,
                        request.shipmentStatus(),
                        request.providerName(),
                        request.trackingNumber(),
                        request.shippingAwb(),
                        request.failureReason()
                )
        );
    }

    public record ForwardFulfilmentRequest(
            @NotBlank(message = "Fulfilment status is required")
            String fulfilmentStatus,
            @Size(max = 1000)
            String note,
            String providerType
    ) {}

    public record CodCollectionRequest(
            String collectionMode,
            String referenceNote,
            String providerType
    ) {}

    public record ReturnPickupRequest(
            @NotBlank(message = "Pickup status is required")
            String pickupStatus,
            String providerType,
            String providerName,
            Long riderId,
            String trackingNumber,
            String shippingAwb,
            String failureReason
    ) {}

    public record ReplacementShipmentRequest(
            @NotBlank(message = "Shipment status is required")
            String shipmentStatus,
            String providerType,
            String providerName,
            String trackingNumber,
            String shippingAwb,
            String failureReason
    ) {}
}
