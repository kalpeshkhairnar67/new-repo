package com.laviab.backend.service.admin;

import com.laviab.backend.dto.response.OrderResponse;
import com.laviab.backend.entity.Order;
import com.laviab.backend.repository.OrderRepository;
import com.laviab.backend.service.customer.OrderQueryService;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.Locale;
import java.util.Set;

/**
 * Handles admin-driven order fulfilment status updates until the external
 * delivery-provider adapter layer is wired in.
 */
@Service
@Transactional
public class AdminFulfilmentService {

    private static final Set<String> VALID_FULFILMENT_STATUSES = Set.of(
            "NOT_STARTED",
            "PACKING_STARTED",
            "PACKED",
            "READY_FOR_PICKUP",
            "MANIFESTED",
            "PICKED_UP",
            "DISPATCHED",
            "IN_TRANSIT",
            "OUT_FOR_DELIVERY",
            "DELIVERED",
            "RTO_REQUESTED",
            "RTO_IN_TRANSIT",
            "RTO_DELIVERED",
            "CANCELLED"
    );

    private final OrderRepository orderRepository;
    private final OrderQueryService orderQueryService;

    public AdminFulfilmentService(
            OrderRepository orderRepository,
            OrderQueryService orderQueryService
    ) {
        this.orderRepository = orderRepository;
        this.orderQueryService = orderQueryService;
    }

    public OrderResponse updateFulfilmentStatus(
            String orderNumber,
            String fulfilmentStatus,
            String note
    ) {
        if (fulfilmentStatus == null || fulfilmentStatus.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Fulfilment status is required"
            );
        }

        String normalized = fulfilmentStatus.trim().toUpperCase(Locale.ROOT);
        if (!VALID_FULFILMENT_STATUSES.contains(normalized)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid fulfilment status: " + fulfilmentStatus
            );
        }

        Order order = orderRepository.findByOrderNumberForUpdate(orderNumber)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Order not found"
                ));

        if ("CANCELLED".equalsIgnoreCase(order.getOrderStatus())
                && !"CANCELLED".equals(normalized)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Cancelled order fulfilment status cannot be updated"
            );
        }

        LocalDateTime now = LocalDateTime.now();
        order.setFulfilmentStatus(normalized);

        switch (normalized) {
            case "PACKING_STARTED", "PACKED", "READY_FOR_PICKUP", "MANIFESTED" -> {
                if ("PLACED".equalsIgnoreCase(order.getOrderStatus())
                        || "CONFIRMED".equalsIgnoreCase(order.getOrderStatus())) {
                    order.setOrderStatus("PROCESSING");
                }
            }
            case "PICKED_UP", "DISPATCHED", "IN_TRANSIT" -> {
                order.setOrderStatus("SHIPPED");
                if (order.getShippedAt() == null) {
                    order.setShippedAt(now);
                }
            }
            case "OUT_FOR_DELIVERY" -> {
                order.setOrderStatus("OUT_FOR_DELIVERY");
                if (order.getShippedAt() == null) {
                    order.setShippedAt(now);
                }
            }
            case "DELIVERED" -> {
                order.setOrderStatus("DELIVERED");
                if (order.getShippedAt() == null) {
                    order.setShippedAt(now);
                }
                if (order.getDeliveredAt() == null) {
                    order.setDeliveredAt(now);
                }
            }
            case "CANCELLED" -> {
                order.setOrderStatus("CANCELLED");
                if (order.getCancelledAt() == null) {
                    order.setCancelledAt(now);
                }
                if (note != null && !note.isBlank()) {
                    order.setCancellationReason(note.trim());
                }
            }
            default -> {
                // NOT_STARTED and RTO_* keep the existing orderStatus
            }
        }

        Order saved = orderRepository.save(order);
        return orderQueryService.toResponse(saved);
    }
}
