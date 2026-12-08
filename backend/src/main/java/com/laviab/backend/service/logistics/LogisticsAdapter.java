package com.laviab.backend.service.logistics;

import com.laviab.backend.dto.request.UpdateCancellationWarehouseStatusRequest;
import com.laviab.backend.dto.request.UpdateRtoStatusRequest;
import com.laviab.backend.dto.response.CancellationRequestResponse;
import com.laviab.backend.dto.response.OrderResponse;
import com.laviab.backend.dto.response.ReplacementResponse;
import com.laviab.backend.dto.response.ReturnRequestResponse;
import com.laviab.backend.enums.DeliveryProviderType;

/**
 * Unified logistics adapter contract for both internal warehouse/rider operations
 * and future third-party courier providers (e.g., Shiprocket, Delhivery, Bluedart).
 */
public interface LogisticsAdapter {

    DeliveryProviderType providerType();

    OrderResponse updateForwardFulfilment(String orderNumber, String fulfilmentStatus, String note);

    OrderResponse collectCodPayment(
            String orderNumber,
            String collectionMode,
            String referenceNote,
            String actorEmail
    );

    CancellationRequestResponse notifyCancellationIntercept(
            String actorEmail,
            Long cancellationRequestId,
            UpdateCancellationWarehouseStatusRequest request
    );

    CancellationRequestResponse syncRtoStatus(
            String actorEmail,
            Long cancellationRequestId,
            UpdateRtoStatusRequest request
    );

    ReturnRequestResponse updateReturnPickup(
            String actorEmail,
            Long returnRequestId,
            String pickupStatus,
            String providerName,
            Long riderId,
            String trackingNumber,
            String shippingAwb,
            String failureReason
    );

    ReplacementResponse updateReplacementShipment(
            String actorEmail,
            Long replacementItemId,
            String shipmentStatus,
            String providerName,
            String trackingNumber,
            String shippingAwb,
            String failureReason
    );
}
