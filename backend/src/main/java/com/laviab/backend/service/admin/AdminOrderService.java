
package com.laviab.backend.service.admin;

import com.laviab.backend.dto.response.OrderResponse;
import com.laviab.backend.entity.CodCollection;
import com.laviab.backend.entity.Order;
import com.laviab.backend.repository.CodCollectionRepository;
import com.laviab.backend.repository.OrderRepository;
import com.laviab.backend.service.customer.InventoryReservationService;
import com.laviab.backend.service.customer.OrderQueryService;
import com.laviab.backend.service.customer.PaymentRefundService;
import com.laviab.backend.service.customer.PromotionRedemptionService;
import com.laviab.backend.service.customer.WalletOrderReservationService;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Set;

@Service
@Transactional
public class AdminOrderService {

    private static final Set<String> VALID_STATUSES = Set.of(
            "PLACED",
            "CONFIRMED",
            "PROCESSING",
            "SHIPPED",
            "OUT_FOR_DELIVERY",
            "DELIVERED",
            "CANCELLED",
            "RETURN_REQUESTED",
            "RETURNED"
    );

    private final OrderRepository orderRepository;
    private final CodCollectionRepository codCollectionRepository;
    private final OrderQueryService orderQueryService;
    private final InventoryReservationService inventoryReservationService;
    private final PromotionRedemptionService promotionRedemptionService;
    private final WalletOrderReservationService walletOrderReservationService;
    private final PaymentRefundService paymentRefundService;

    public AdminOrderService(
            OrderRepository orderRepository,
            CodCollectionRepository codCollectionRepository,
            OrderQueryService orderQueryService,
            InventoryReservationService inventoryReservationService,
            PromotionRedemptionService promotionRedemptionService,
            WalletOrderReservationService walletOrderReservationService,
            PaymentRefundService paymentRefundService
    ) {
        this.orderRepository = orderRepository;
        this.codCollectionRepository = codCollectionRepository;
        this.orderQueryService = orderQueryService;
        this.inventoryReservationService = inventoryReservationService;
        this.promotionRedemptionService = promotionRedemptionService;
        this.walletOrderReservationService = walletOrderReservationService;
        this.paymentRefundService = paymentRefundService;
    }

    @Transactional(readOnly = true)
    public List<OrderResponse> getAllOrders(
            String orderStatus,
            String paymentStatus
    ) {
        List<Order> orders;

        if (orderStatus != null && !orderStatus.isBlank()) {
            orders = orderRepository.findByOrderStatusOrderByCreatedAtDesc(
                    orderStatus.trim().toUpperCase()
            );
        } else {
            orders = orderRepository.findAllByOrderByCreatedAtDesc();
        }

        if (paymentStatus != null && !paymentStatus.isBlank()) {
            String filter = paymentStatus.trim().toUpperCase();
            orders = orders.stream()
                    .filter(order -> filter.equals(order.getPaymentStatus()))
                    .toList();
        }

        return orders.stream()
                .map(orderQueryService::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public org.springframework.data.domain.Page<OrderResponse> getAdminOrdersPaged(
            String orderStatus,
            String paymentStatus,
            String q,
            int page,
            int size
    ) {
        String normalizedOrderStatus = (orderStatus == null || orderStatus.isBlank() || "ALL".equalsIgnoreCase(orderStatus.trim()))
                ? null : orderStatus.trim().toUpperCase();
        String normalizedPaymentStatus = (paymentStatus == null || paymentStatus.isBlank() || "ALL".equalsIgnoreCase(paymentStatus.trim()))
                ? null : paymentStatus.trim().toUpperCase();
        String query = (q == null || q.isBlank()) ? null : q.trim();

        int safePage = Math.max(0, page);
        int safeSize = Math.min(Math.max(1, size), 100);
        org.springframework.data.domain.Pageable pageable =
                org.springframework.data.domain.PageRequest.of(safePage, safeSize);

        return orderRepository
                .searchAdminOrders(normalizedOrderStatus, normalizedPaymentStatus, query, pageable)
                .map(orderQueryService::toResponse);
    }

    @Transactional(readOnly = true)
    public OrderResponse getOrder(String orderNumber) {
        Order order = findOrder(orderNumber);
        return orderQueryService.toResponse(order);
    }

    public OrderResponse updateOrderStatus(
            String orderNumber,
            String status,
            String cancellationReason
    ) {
        if (status == null || status.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Order status is required"
            );
        }

        String newStatus = status.trim().toUpperCase();

        if (!VALID_STATUSES.contains(newStatus)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid order status"
            );
        }

        Order order = orderRepository.findByOrderNumberForUpdate(orderNumber)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Order not found"
                ));

        if ("DELIVERED".equals(order.getOrderStatus()) ||
                "CANCELLED".equals(order.getOrderStatus()) ||
                "RETURNED".equals(order.getOrderStatus())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "This order is already in a final status"
            );
        }

        if ("CANCELLED".equals(newStatus) &&
                (cancellationReason == null ||
                        cancellationReason.isBlank())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Please provide a cancellation reason"
            );
        }

        if ("CANCELLED".equals(newStatus) &&
                Set.of(
                        "SHIPPED",
                        "OUT_FOR_DELIVERY",
                        "DELIVERED",
                        "RETURN_REQUESTED",
                        "RETURNED"
                ).contains(order.getOrderStatus())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "This order cannot be cancelled after shipment"
            );
        }

        if ("CANCELLED".equals(newStatus)) {
            if ("PAID".equals(order.getPaymentStatus()) &&
                    "RAZORPAY".equals(order.getPaymentMethod()) &&
                    order.getRazorpayAmount() != null &&
                    order.getRazorpayAmount().signum() > 0 &&
                    (order.getRazorpayPaymentId() == null ||
                            order.getRazorpayPaymentId().isBlank())) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "The captured Razorpay payment cannot be identified for refund"
                );
            }

            inventoryReservationService.restockOrderForCancellation(
                    order.getId()
            );
            promotionRedemptionService.releaseForOrder(order.getId());
            walletOrderReservationService
                    .refundOrReleaseForCancellation(order);

            if ("PAID".equals(order.getPaymentStatus())) {
                if ("RAZORPAY".equals(order.getPaymentMethod()) &&
                        order.getRazorpayAmount() != null &&
                        order.getRazorpayAmount().signum() > 0) {
                    paymentRefundService.queueRefund(
                            order,
                            order.getRazorpayPaymentId(),
                            order.getRazorpayAmount(),
                            cancellationReason.trim()
                    );
                } else if ("WALLET".equals(order.getPaymentMethod())) {
                    order.setPaymentStatus("REFUNDED");
                }
            } else {
                order.setPaymentStatus("FAILED");
            }
        }

        order.setOrderStatus(newStatus);

        if ("CANCELLED".equals(newStatus)) {
            order.setCancellationReason(cancellationReason.trim());
            order.setCancelledAt(LocalDateTime.now());
        } else if ("SHIPPED".equals(newStatus)) {
            order.setShippedAt(LocalDateTime.now());
        } else if ("DELIVERED".equals(newStatus)) {
            order.setDeliveredAt(LocalDateTime.now());
        }

        orderRepository.save(order);

        return orderQueryService.toResponse(order);
    }

    public OrderResponse markCodCollected(
            String orderNumber,
            String collectionMode,
            String referenceNote,
            String collectedByEmail
    ) {
        Order order = orderRepository.findByOrderNumberForUpdate(orderNumber)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Order not found"
                ));

        if (!"COD".equalsIgnoreCase(order.getPaymentMethod())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Only Cash on Delivery orders can be marked as COD collected"
            );
        }

        if ("CANCELLED".equalsIgnoreCase(order.getOrderStatus())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Cannot mark COD collected on a cancelled order"
            );
        }

        if (!"DELIVERED".equalsIgnoreCase(order.getOrderStatus())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "COD payment can only be marked received after the order is delivered"
            );
        }

        if ("PAID".equalsIgnoreCase(order.getPaymentStatus())) {
            return orderQueryService.toResponse(order);
        }

        String normalizedMode = "UPI_ON_DELIVERY".equalsIgnoreCase(collectionMode)
                ? "UPI_ON_DELIVERY"
                : "CASH";

        if (codCollectionRepository.findByOrder_Id(order.getId()).isEmpty()) {
            CodCollection collection = new CodCollection();
            collection.setOrder(order);
            collection.setAmount(
                    order.getCodAmount() != null && order.getCodAmount().signum() > 0
                            ? order.getCodAmount()
                            : order.getTotalAmount()
            );
            collection.setCollectionMode(normalizedMode);
            collection.setCollectedByEmail(collectedByEmail);
            collection.setReferenceNote(
                    referenceNote != null && !referenceNote.isBlank() ? referenceNote.trim() : null
            );
            codCollectionRepository.save(collection);
        }

        order.setPaymentStatus("PAID");
        if (order.getPaidAt() == null) {
            order.setPaidAt(LocalDateTime.now());
        }
        orderRepository.save(order);

        return orderQueryService.toResponse(order);
    }

    private Order findOrder(String orderNumber) {
        return orderRepository.findByOrderNumber(orderNumber)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Order not found"
                ));
    }
}
