
package com.laviab.backend.controller.customer;

import com.laviab.backend.dto.response.OrderInvoiceResponse;
import com.laviab.backend.dto.response.OrderResponse;
import com.laviab.backend.service.admin.InvoiceService;
import com.laviab.backend.service.customer.OrderQueryService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/customer/orders")
public class OrderController {

    private final OrderQueryService orderQueryService;
    private final InvoiceService invoiceService;
    private final com.laviab.backend.service.admin.AdminOrderService adminOrderService;

    public OrderController(OrderQueryService orderQueryService, InvoiceService invoiceService, com.laviab.backend.service.admin.AdminOrderService adminOrderService) {
        this.orderQueryService = orderQueryService;
        this.invoiceService = invoiceService;
        this.adminOrderService = adminOrderService;
    }

    @GetMapping
    public ResponseEntity<?> getMyOrders(
            @AuthenticationPrincipal UserDetails userDetails,
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size
    ) {
        if (page != null || size != null) {
            int pageNumber = page != null && page >= 0 ? page : 0;
            int pageSize = size != null && size > 0 ? size : 10;
            return ResponseEntity.ok(
                    orderQueryService.getMyOrders(
                            userDetails.getUsername(),
                            org.springframework.data.domain.PageRequest.of(pageNumber, pageSize)
                    )
            );
        }
        return ResponseEntity.ok(
                orderQueryService.getMyOrders(userDetails.getUsername())
        );
    }

    @PostMapping("/{orderNumber}/cancel")
    public ResponseEntity<OrderResponse> cancelMyOrder(
            @AuthenticationPrincipal UserDetails userDetails,
            @PathVariable String orderNumber,
            @RequestBody(required = false) java.util.Map<String, String> body
    ) {
        // Verify customer owns the order
        orderQueryService.getMyOrder(userDetails.getUsername(), orderNumber);
        String reason = body != null && body.get("reason") != null && !body.get("reason").isBlank()
                ? body.get("reason").trim()
                : "Cancelled by customer";
        return ResponseEntity.ok(
                adminOrderService.updateOrderStatus(orderNumber, "CANCELLED", reason)
        );
    }

    @GetMapping("/{orderNumber}")
    public ResponseEntity<OrderResponse> getMyOrder(
            @AuthenticationPrincipal UserDetails userDetails,
            @PathVariable String orderNumber
    ) {
        return ResponseEntity.ok(
                orderQueryService.getMyOrder(
                        userDetails.getUsername(),
                        orderNumber
                )
        );
    }

    @GetMapping("/{orderNumber}/invoice")
    public ResponseEntity<OrderInvoiceResponse> getMyOrderInvoice(
            @AuthenticationPrincipal UserDetails userDetails,
            @PathVariable String orderNumber
    ) {
        // First verify ownership of order
        orderQueryService.getMyOrder(userDetails.getUsername(), orderNumber);
        return ResponseEntity.ok(
                invoiceService.getCustomerInvoice(orderNumber)
        );
    }
}

