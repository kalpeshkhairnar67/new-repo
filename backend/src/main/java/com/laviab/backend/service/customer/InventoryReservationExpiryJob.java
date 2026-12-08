
package com.laviab.backend.service.customer;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
public class InventoryReservationExpiryJob {

    private final InventoryReservationService inventoryReservationService;

    public InventoryReservationExpiryJob(
            InventoryReservationService inventoryReservationService
    ) {
        this.inventoryReservationService = inventoryReservationService;
    }

    @Scheduled(fixedDelayString = "${checkout.inventory.expiry-scan-ms:30000}")
    public void releaseExpiredReservations() {
        inventoryReservationService.releaseExpiredReservations();
    }
}
