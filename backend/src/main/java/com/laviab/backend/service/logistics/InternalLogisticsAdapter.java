package com.laviab.backend.service.logistics;

import com.laviab.backend.dto.request.UpdateCancellationWarehouseStatusRequest;
import com.laviab.backend.dto.request.UpdateRtoStatusRequest;
import com.laviab.backend.dto.response.CancellationRequestResponse;
import com.laviab.backend.dto.response.OrderResponse;
import com.laviab.backend.dto.response.ReplacementResponse;
import com.laviab.backend.dto.response.ReturnRequestResponse;
import com.laviab.backend.enums.DeliveryProviderType;
import com.laviab.backend.service.admin.AdminCancellationService;
import com.laviab.backend.service.admin.AdminFulfilmentService;
import com.laviab.backend.service.admin.AdminOrderService;
import com.laviab.backend.service.admin.ReplacementService;
import com.laviab.backend.service.admin.ReturnManagementService;
import org.springframework.stereotype.Component;

@Component
public class InternalLogisticsAdapter implements LogisticsAdapter {

    private final AdminFulfilmentService adminFulfilmentService;
    private final AdminOrderService adminOrderService;
    private final AdminCancellationService adminCancellationService;
    private final ReturnManagementService returnManagementService;
    private final ReplacementService replacementService;

    public InternalLogisticsAdapter(
            AdminFulfilmentService adminFulfilmentService,
            AdminOrderService adminOrderService,
            AdminCancellationService adminCancellationService,
            ReturnManagementService returnManagementService,
            ReplacementService replacementService
    ) {
        this.adminFulfilmentService = adminFulfilmentService;
        this.adminOrderService = adminOrderService;
        this.adminCancellationService = adminCancellationService;
        this.returnManagementService = returnManagementService;
        this.replacementService = replacementService;
    }

    @Override
    public DeliveryProviderType providerType() {
        return DeliveryProviderType.INTERNAL;
    }

    @Override
    public OrderResponse updateForwardFulfilment(String orderNumber, String fulfilmentStatus, String note) {
        return adminFulfilmentService.updateFulfilmentStatus(orderNumber, fulfilmentStatus, note);
    }

    @Override
    public OrderResponse collectCodPayment(
            String orderNumber,
            String collectionMode,
            String referenceNote,
            String actorEmail
    ) {
        return adminOrderService.markCodCollected(orderNumber, collectionMode, referenceNote, actorEmail);
    }

    @Override
    public CancellationRequestResponse notifyCancellationIntercept(
            String actorEmail,
            Long cancellationRequestId,
            UpdateCancellationWarehouseStatusRequest request
    ) {
        return adminCancellationService.updateWarehouseStatus(actorEmail, cancellationRequestId, request);
    }

    @Override
    public CancellationRequestResponse syncRtoStatus(
            String actorEmail,
            Long cancellationRequestId,
            UpdateRtoStatusRequest request
    ) {
        return adminCancellationService.updateRtoStatus(actorEmail, cancellationRequestId, request);
    }

    @Override
    public ReturnRequestResponse updateReturnPickup(
            String actorEmail,
            Long returnRequestId,
            String pickupStatus,
            String providerName,
            Long riderId,
            String trackingNumber,
            String shippingAwb,
            String failureReason
    ) {
        return returnManagementService.updatePickupStatus(
                actorEmail,
                returnRequestId,
                pickupStatus,
                DeliveryProviderType.INTERNAL.name(),
                providerName != null && !providerName.isBlank() ? providerName : "Internal Rider",
                riderId,
                trackingNumber,
                shippingAwb,
                failureReason
        );
    }

    @Override
    public ReplacementResponse updateReplacementShipment(
            String actorEmail,
            Long replacementItemId,
            String shipmentStatus,
            String providerName,
            String trackingNumber,
            String shippingAwb,
            String failureReason
    ) {
        return replacementService.updateShipmentStatus(
                actorEmail,
                replacementItemId,
                shipmentStatus,
                DeliveryProviderType.INTERNAL.name(),
                providerName != null && !providerName.isBlank() ? providerName : "Internal Rider",
                trackingNumber,
                shippingAwb,
                failureReason
        );
    }
}
