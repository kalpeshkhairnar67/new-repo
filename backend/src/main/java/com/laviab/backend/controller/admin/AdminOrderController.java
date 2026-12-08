
package com.laviab.backend.controller.admin;

import com.laviab.backend.dto.response.OrderInvoiceResponse;
import com.laviab.backend.dto.response.OrderResponse;
import com.laviab.backend.service.admin.AdminOrderService;
import com.laviab.backend.service.admin.InvoiceService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin/orders")
@Validated
public class AdminOrderController {

    private final AdminOrderService adminOrderService;
    private final InvoiceService invoiceService;

    public AdminOrderController(AdminOrderService adminOrderService, InvoiceService invoiceService) {
        this.adminOrderService = adminOrderService;
        this.invoiceService = invoiceService;
    }

    @GetMapping
    public ResponseEntity<List<OrderResponse>> getAllOrders(
            @RequestParam(required = false) String orderStatus,
            @RequestParam(required = false) String paymentStatus
    ) {
        return ResponseEntity.ok(
                adminOrderService.getAllOrders(orderStatus, paymentStatus)
        );
    }

    @GetMapping("/paged")
    public ResponseEntity<org.springframework.data.domain.Page<OrderResponse>> getOrdersPaged(
            @RequestParam(required = false) String orderStatus,
            @RequestParam(required = false) String paymentStatus,
            @RequestParam(required = false) String q,
            org.springframework.data.domain.Pageable pageable
    ) {
        return ResponseEntity.ok(
                adminOrderService.getAdminOrdersPaged(
                        orderStatus,
                        paymentStatus,
                        q,
                        pageable.getPageNumber(),
                        pageable.getPageSize()
                )
        );
    }

    @GetMapping("/{orderNumber}")
    public ResponseEntity<OrderResponse> getOrder(
            @PathVariable String orderNumber
    ) {
        return ResponseEntity.ok(
                adminOrderService.getOrder(orderNumber)
        );
    }

    @GetMapping("/{orderNumber}/invoice")
    public ResponseEntity<OrderInvoiceResponse> getOrderInvoice(
            @PathVariable String orderNumber
    ) {
        return ResponseEntity.ok(
                invoiceService.getInvoice(orderNumber)
        );
    }

    @PatchMapping("/{orderNumber}/status")
    public ResponseEntity<OrderResponse> updateOrderStatus(
            @PathVariable String orderNumber,
            @Valid @RequestBody UpdateOrderStatusRequest request
    ) {
        return ResponseEntity.ok(
                adminOrderService.updateOrderStatus(
                        orderNumber,
                        request.getStatus(),
                        request.getCancellationReason()
                )
        );
    }

    @PatchMapping("/{orderNumber}/cod-collected")
    public ResponseEntity<OrderResponse> markCodCollected(
            org.springframework.security.core.Authentication authentication,
            @PathVariable String orderNumber,
            @RequestBody(required = false) MarkCodCollectedRequest request
    ) {
        return ResponseEntity.ok(
                adminOrderService.markCodCollected(
                        orderNumber,
                        request == null ? null : request.collectionMode(),
                        request == null ? null : request.referenceNote(),
                        authentication == null ? null : authentication.getName()
                )
        );
    }

    public record MarkCodCollectedRequest(String collectionMode, String referenceNote) {
    }

    public static class UpdateOrderStatusRequest {

        @NotBlank
        private String status;

        private String cancellationReason;

        public String getStatus() {
            return status;
        }

        public void setStatus(String status) {
            this.status = status;
        }

        public String getCancellationReason() {
            return cancellationReason;
        }

        public void setCancellationReason(String cancellationReason) {
            this.cancellationReason = cancellationReason;
        }
    }
}
