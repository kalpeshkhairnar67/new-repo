
package com.laviab.backend.enums;

public enum CancellationRequestStatus {
    PENDING,
    WAREHOUSE_REVIEW,
    APPROVED,
    REJECTED,
    STOPPING_FULFILMENT,
    RTO_REQUESTED,
    RTO_IN_TRANSIT,
    RTO_RECEIVED,
    QC_PENDING,
    COMPLETED,
    REFUND_PENDING,
    REFUNDED,
    FAILED,
    CANCELLED
}
