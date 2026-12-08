
package com.laviab.backend.service;

import com.laviab.backend.entity.Order;
import com.laviab.backend.entity.OrderCancellationRequest;
import com.laviab.backend.enums.CancellationRequestStage;
import com.laviab.backend.enums.CancellationRequestStatus;
import com.laviab.backend.enums.RtoStatus;
import com.laviab.backend.enums.WarehouseCancellationAction;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;

@Service
public class CancellationWorkflowService {

    public void approve(OrderCancellationRequest request) {
        requirePending(request);

        Order order = request.getOrder();

        String fulfilment = normalize(order.getFulfilmentStatus());

        if (isDelivered(fulfilment)) {
            throw conflict(
                    "Delivered orders must use the return workflow"
            );
        }

        if (isRtoStage(fulfilment)) {
            request.setRequestStage(CancellationRequestStage.RTO);
            request.setRequestStatus(
                    CancellationRequestStatus.RTO_REQUESTED
            );
            order.setFulfilmentStatus("RTO_REQUESTED");
            return;
        }

        if (isWarehouseStage(fulfilment)) {
            request.setRequestStage(
                    CancellationRequestStage.WAREHOUSE_REVIEW
            );
            request.setRequestStatus(
                    CancellationRequestStatus.WAREHOUSE_REVIEW
            );
            return;
        }

        request.setRequestStage(
                CancellationRequestStage.PRE_DISPATCH
        );
        request.setRequestStatus(
                CancellationRequestStatus.APPROVED
        );
    }

    public void reject(OrderCancellationRequest request) {
        if (isTerminal(request.getRequestStatus())) {
            throw conflict("Cancellation request is already closed");
        }

        request.setRequestStatus(
                CancellationRequestStatus.REJECTED
        );

        request.setReviewedAt(LocalDateTime.now());
    }

    public void applyWarehouseAction(
            OrderCancellationRequest request,
            WarehouseCancellationAction action
    ) {
        if (request.getRequestStatus()
                == CancellationRequestStatus.REJECTED
                || request.getRequestStatus()
                == CancellationRequestStatus.CANCELLED
                || request.getRequestStatus()
                == CancellationRequestStatus.COMPLETED) {
            throw conflict("Cancellation request is already closed");
        }

        Order order = request.getOrder();

        switch (action) {

            case STOPPED_SUCCESSFULLY -> {
                if (isRtoStage(normalize(order.getFulfilmentStatus()))) {
                    throw conflict(
                            "A parcel already handed to the delivery provider "
                                    + "cannot be marked as stopped at the warehouse"
                    );
                }

                order.setOrderStatus("CANCELLED");
                order.setFulfilmentStatus("CANCELLED");
                order.setCancelledAt(LocalDateTime.now());

                request.setRequestStatus(
                        CancellationRequestStatus.COMPLETED
                );
                request.setCompletedAt(LocalDateTime.now());
            }

            case PACKING_ALREADY_COMPLETED -> {
                request.setRequestStage(
                        CancellationRequestStage.WAREHOUSE_REVIEW
                );
                request.setRequestStatus(
                        CancellationRequestStatus.WAREHOUSE_REVIEW
                );
            }

            case READY_FOR_RIDER_PICKUP,
                 PARCEL_HANDED_TO_RIDER,
                 UNABLE_TO_STOP -> {

                request.setRequestStage(
                        CancellationRequestStage.RTO
                );

                request.setRequestStatus(
                        CancellationRequestStatus.RTO_REQUESTED
                );

                order.setFulfilmentStatus("RTO_REQUESTED");
            }
        }
    }

    public void applyRtoStatus(
            OrderCancellationRequest request,
            RtoStatus status
    ) {
        if (request.getRequestStatus()
                == CancellationRequestStatus.REJECTED
                || request.getRequestStatus()
                == CancellationRequestStatus.CANCELLED
                || request.getRequestStatus()
                == CancellationRequestStatus.COMPLETED
                || request.getRequestStatus()
                == CancellationRequestStatus.REFUNDED) {
            throw conflict("Cancellation request is already closed");
        }

        Order order = request.getOrder();

        request.setRequestStage(CancellationRequestStage.RTO);

        switch (status) {

            case RTO_REQUESTED -> {
                request.setRequestStatus(
                        CancellationRequestStatus.RTO_REQUESTED
                );
                order.setFulfilmentStatus("RTO_REQUESTED");
            }

            case RTO_IN_TRANSIT -> {
                request.setRequestStatus(
                        CancellationRequestStatus.RTO_IN_TRANSIT
                );
                order.setFulfilmentStatus("RTO_IN_TRANSIT");
            }

            case RTO_RECEIVED -> {
                request.setRequestStatus(
                        CancellationRequestStatus.RTO_RECEIVED
                );
                order.setFulfilmentStatus("RTO_RECEIVED");
            }

            case QC_PENDING -> {
                request.setRequestStatus(
                        CancellationRequestStatus.QC_PENDING
                );
                order.setFulfilmentStatus("RTO_RECEIVED");
            }

            case QC_PASSED -> {
                request.setRequestStatus(
                        CancellationRequestStatus.COMPLETED
                );
                request.setCompletedAt(LocalDateTime.now());
                order.setFulfilmentStatus("RTO_QC_PASSED");
            }

            case QC_FAILED -> {
                request.setRequestStatus(
                        CancellationRequestStatus.FAILED
                );
                order.setFulfilmentStatus("RTO_QC_FAILED");
            }
        }
    }

    private void requirePending(OrderCancellationRequest request) {
        if (request.getRequestStatus()
                != CancellationRequestStatus.PENDING
                && request.getRequestStatus()
                != CancellationRequestStatus.WAREHOUSE_REVIEW) {
            throw conflict(
                    "Cancellation request is not awaiting review"
            );
        }
    }

    private boolean isTerminal(CancellationRequestStatus status) {
        return status == CancellationRequestStatus.REJECTED
                || status == CancellationRequestStatus.CANCELLED
                || status == CancellationRequestStatus.COMPLETED
                || status == CancellationRequestStatus.REFUNDED;
    }

    private boolean isDelivered(String status) {
        return "DELIVERED".equals(status);
    }

    private boolean isRtoStage(String status) {
        return "PICKED_UP".equals(status)
                || "IN_TRANSIT".equals(status)
                || "OUT_FOR_DELIVERY".equals(status)
                || "RTO_REQUESTED".equals(status)
                || "RTO_IN_TRANSIT".equals(status)
                || "RTO_RECEIVED".equals(status);
    }

    private boolean isWarehouseStage(String status) {
        return "PACKING_STARTED".equals(status)
                || "PACKED".equals(status)
                || "MANIFESTED".equals(status);
    }

    private String normalize(String value) {
        return value == null
                ? ""
                : value.trim().toUpperCase();
    }

    private ResponseStatusException conflict(String message) {
        return new ResponseStatusException(
                HttpStatus.CONFLICT,
                message
        );
    }
}
