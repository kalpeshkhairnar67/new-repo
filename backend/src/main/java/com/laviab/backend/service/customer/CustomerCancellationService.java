
package com.laviab.backend.service.customer;

import com.laviab.backend.dto.request.CreateCancellationRequest;
import com.laviab.backend.dto.response.CancellationRequestItemResponse;
import com.laviab.backend.dto.response.CancellationRequestResponse;
import com.laviab.backend.entity.*;
import com.laviab.backend.enums.*;
import com.laviab.backend.repository.*;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class CustomerCancellationService {

    private final UserRepository userRepository;
    private final OrderRepository orderRepository;
    private final OrderItemRepository orderItemRepository;
    private final OrderCancellationRequestRepository requestRepository;
    private final OrderCancellationRequestItemRepository itemRepository;
    private final InventoryReservationService inventoryReservationService;
    private final PaymentRefundService paymentRefundService;
    private final WalletRepository walletRepository;
    private final WalletTransactionRepository walletTransactionRepository;
    private final RefundAllocationRepository refundAllocationRepository;

    public CustomerCancellationService(
            UserRepository userRepository,
            OrderRepository orderRepository,
            OrderItemRepository orderItemRepository,
            OrderCancellationRequestRepository requestRepository,
            OrderCancellationRequestItemRepository itemRepository,
            InventoryReservationService inventoryReservationService,
            PaymentRefundService paymentRefundService,
            WalletRepository walletRepository,
            WalletTransactionRepository walletTransactionRepository,
            RefundAllocationRepository refundAllocationRepository
    ) {
        this.userRepository = userRepository;
        this.orderRepository = orderRepository;
        this.orderItemRepository = orderItemRepository;
        this.requestRepository = requestRepository;
        this.itemRepository = itemRepository;
        this.inventoryReservationService = inventoryReservationService;
        this.paymentRefundService = paymentRefundService;
        this.walletRepository = walletRepository;
        this.walletTransactionRepository = walletTransactionRepository;
        this.refundAllocationRepository = refundAllocationRepository;
    }

    @Transactional
    public CancellationRequestResponse createRequest(
            String email,
            String orderNumber,
            CreateCancellationRequest request
    ) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Customer not found"
                ));

        Order order = orderRepository
                .findByOrderNumberAndUserIdForUpdate(
                        orderNumber, user.getId()
                )
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Order not found"
                ));

        String key = request.idempotencyKey();

        if (key != null && !key.isBlank()) {
            Optional<OrderCancellationRequest> existing =
                    requestRepository.findByIdempotencyKey(key);

            if (existing.isPresent()) {
                OrderCancellationRequest saved = existing.get();

                if (!saved.getOrder().getId().equals(order.getId())
                        || !saved.getUser().getId().equals(user.getId())) {
                    throw new ResponseStatusException(
                            HttpStatus.CONFLICT,
                            "Idempotency key was already used"
                    );
                }

                return toResponse(saved);
            }
        } else {
            key = UUID.randomUUID().toString();
        }

        if ("DELIVERED".equalsIgnoreCase(order.getOrderStatus())
                || "CANCELLED".equalsIgnoreCase(order.getOrderStatus())
                || "RETURNED".equalsIgnoreCase(order.getOrderStatus())
                || "RETURN_REQUESTED".equalsIgnoreCase(order.getOrderStatus())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "This order cannot be cancelled through a cancellation request"
            );
        }

        String currentOrderStatus = order.getOrderStatus() == null
                ? "" : order.getOrderStatus().trim().toUpperCase(Locale.ROOT);
        String currentFulfilmentStatus = order.getFulfilmentStatus() == null
                ? "NOT_STARTED" : order.getFulfilmentStatus().trim().toUpperCase(Locale.ROOT);
        if (Set.of("SHIPPED", "OUT_FOR_DELIVERY").contains(currentOrderStatus)
                || Set.of("PICKED_UP", "DISPATCHED", "IN_TRANSIT", "OUT_FOR_DELIVERY", "DELIVERED",
                        "RTO_REQUESTED", "RTO_IN_TRANSIT", "RTO_RECEIVED", "RTO_DELIVERED", "CANCELLED")
                        .contains(currentFulfilmentStatus)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "This order has already been dispatched. Please refuse delivery or request a return after delivery."
            );
        }

        if ("REPLACEMENT".equalsIgnoreCase(
                order.getPaymentMethod()
        )) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Replacement orders cannot be cancelled through this endpoint"
            );
        }

        CancellationType type;
        try {
            type = CancellationType.valueOf(
                    request.cancellationType().toUpperCase(Locale.ROOT)
            );
        } catch (IllegalArgumentException ex) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid cancellation type"
            );
        }

        List<OrderItem> orderItems =
                orderItemRepository.findByOrderIdOrderByIdAsc(order.getId());

        if (orderItems.isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "Order has no items"
            );
        }

        Map<Long, Integer> requestedQuantities = new LinkedHashMap<>();

        if (type == CancellationType.FULL) {
            for (OrderItem item : orderItems) {
                requestedQuantities.put(item.getId(), item.getQuantity());
            }
        } else {
            if (request.items() == null || request.items().isEmpty()) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "At least one item is required for partial cancellation"
                );
            }

            for (CreateCancellationRequest.CancellationItemRequest item
                    : request.items()) {

                if (requestedQuantities.put(
                        item.orderItemId(), item.quantity()
                ) != null) {
                    throw new ResponseStatusException(
                            HttpStatus.BAD_REQUEST,
                            "Duplicate order item in request"
                    );
                }
            }
        }

        Map<Long, OrderItem> itemMap = orderItems.stream()
                .collect(Collectors.toMap(OrderItem::getId, item -> item));

        OrderCancellationRequest cancellation =
                new OrderCancellationRequest();

        cancellation.setOrder(order);
        cancellation.setUser(user);
        cancellation.setCancellationType(type);
        cancellation.setReasonCode(request.reasonCode());
        cancellation.setCustomerReason(request.customerReason());
        cancellation.setIdempotencyKey(key);
        cancellation.setRequestStage(determineStage(order));
        cancellation.setRequestStatus(CancellationRequestStatus.PENDING);

        BigDecimal totalRefund = BigDecimal.ZERO;

        List<OrderCancellationRequestItem> requestItems =
                new ArrayList<>();

        for (Map.Entry<Long, Integer> entry
                : requestedQuantities.entrySet()) {

            OrderItem orderItem = itemMap.get(entry.getKey());

            if (orderItem == null) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "An item does not belong to this order"
                );
            }

            int quantity = entry.getValue();

            if (quantity <= 0 || quantity > orderItem.getQuantity()) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Invalid cancellation quantity"
                );
            }

            int previouslyRequested =
                    getPreviouslyRequestedQuantity(orderItem.getId());

            if (previouslyRequested + quantity > orderItem.getQuantity()) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Cancellation quantity exceeds the remaining quantity"
                );
            }

            BigDecimal unitAmount = getUnitNetPaidAmount(orderItem);

            BigDecimal itemAmount = unitAmount.multiply(
                    BigDecimal.valueOf(quantity)
            );

            OrderCancellationRequestItem requestItem =
                    new OrderCancellationRequestItem();

            requestItem.setCancellationRequest(cancellation);
            requestItem.setOrderItem(orderItem);
            requestItem.setRequestedQuantity(quantity);
            requestItem.setApprovedQuantity(0);
            requestItem.setUnitNetPaidAmount(unitAmount);
            requestItem.setApprovedRefundAmount(BigDecimal.ZERO);
            requestItem.setItemStatus(CancellationItemStatus.PENDING);

            requestItems.add(requestItem);
            totalRefund = totalRefund.add(itemAmount);
        }

        if (type == CancellationType.FULL
                && cancellation.getRequestStage() != CancellationRequestStage.RTO
                && order.getTotalAmount() != null
                && order.getTotalAmount().compareTo(totalRefund) > 0) {
            totalRefund = order.getTotalAmount();
        }

        cancellation.setRequestedRefundAmount(totalRefund);
        cancellation.setApprovedRefundAmount(BigDecimal.ZERO);

        boolean instantEligible = isEligibleForInstantCancellation(order, type);

        if (instantEligible) {
            cancellation.setRequestStage(CancellationRequestStage.PRE_DISPATCH);
            cancellation.setRequestStatus(CancellationRequestStatus.COMPLETED);
            cancellation.setApprovedRefundAmount(totalRefund);
            cancellation.setReviewedAt(LocalDateTime.now());
            cancellation.setCompletedAt(LocalDateTime.now());

            for (OrderCancellationRequestItem item : requestItems) {
                item.setApprovedQuantity(item.getRequestedQuantity());
                item.setApprovedRefundAmount(
                        item.getUnitNetPaidAmount().multiply(
                                BigDecimal.valueOf(item.getRequestedQuantity())
                        )
                );
                item.setItemStatus(CancellationItemStatus.APPROVED);
            }

            OrderCancellationRequest saved =
                    requestRepository.save(cancellation);

            for (OrderCancellationRequestItem item : requestItems) {
                item.setCancellationRequest(saved);
                itemRepository.save(item);
            }

            executeInstantCancellation(order, user, saved, request.customerReason(), request.reasonCode());

            return toResponse(saved);
        }

        if (!instantEligible && cancellation.getRequestStage() == CancellationRequestStage.WAREHOUSE_REVIEW) {
            cancellation.setRequestStatus(CancellationRequestStatus.WAREHOUSE_REVIEW);
            if (type == CancellationType.FULL) {
                cancellation.setApprovedRefundAmount(totalRefund);
                for (OrderCancellationRequestItem item : requestItems) {
                    item.setApprovedQuantity(item.getRequestedQuantity());
                    item.setApprovedRefundAmount(
                            item.getUnitNetPaidAmount().multiply(
                                    BigDecimal.valueOf(item.getRequestedQuantity())
                            )
                    );
                    item.setItemStatus(CancellationItemStatus.APPROVED);
                }
            }
        }

        OrderCancellationRequest saved =
                requestRepository.save(cancellation);

        for (OrderCancellationRequestItem item : requestItems) {
            item.setCancellationRequest(saved);
            itemRepository.save(item);
        }

        return toResponse(saved);
    }

    private boolean isEligibleForInstantCancellation(
            Order order,
            CancellationType type
    ) {
        if (type != CancellationType.FULL) {
            return false;
        }

        String orderStatus = order.getOrderStatus() == null
                ? ""
                : order.getOrderStatus().trim().toUpperCase(Locale.ROOT);
        String fulfilmentStatus = order.getFulfilmentStatus() == null
                ? "NOT_STARTED"
                : order.getFulfilmentStatus().trim().toUpperCase(Locale.ROOT);

        boolean prePackOrderStatus = Set.of(
                "PLACED", "CONFIRMED", "PENDING_PAYMENT"
        ).contains(orderStatus);

        boolean notPackedOrShipped = "NOT_STARTED".equals(fulfilmentStatus);

        return prePackOrderStatus && notPackedOrShipped;
    }

    private void executeInstantCancellation(
            Order order,
            User user,
            OrderCancellationRequest saved,
            String customerReason,
            String reasonCode
    ) {
        inventoryReservationService.restockOrderForCancellation(order.getId());

        order.setOrderStatus("CANCELLED");
        order.setFulfilmentStatus("CANCELLED");
        order.setCancelledAt(LocalDateTime.now());
        if (customerReason != null && !customerReason.isBlank()) {
            order.setCancellationReason(customerReason);
        }

        BigDecimal walletUsed = order.getWalletAmountUsed() == null
                ? BigDecimal.ZERO
                : order.getWalletAmountUsed();
        BigDecimal razorpayPaid = order.getRazorpayAmount() == null
                ? BigDecimal.ZERO
                : order.getRazorpayAmount();

        boolean paid = "PAID".equalsIgnoreCase(order.getPaymentStatus());
        boolean hasWalletRefund = paid && walletUsed.signum() > 0;
        boolean hasRazorpayRefund = paid && razorpayPaid.signum() > 0
                && order.getRazorpayPaymentId() != null
                && !order.getRazorpayPaymentId().isBlank();

        if (hasWalletRefund) {
            creditWalletForInstantCancel(user, order, saved.getIdempotencyKey(), walletUsed);
        }

        RefundAllocation allocation = null;
        if (hasWalletRefund || hasRazorpayRefund) {
            allocation = recordInstantRefundAllocation(
                    order,
                    user,
                    saved,
                    hasWalletRefund ? walletUsed : BigDecimal.ZERO,
                    hasRazorpayRefund ? razorpayPaid : BigDecimal.ZERO,
                    customerReason
            );
        }

        if (hasRazorpayRefund) {
            String gatewayKey = UUID.nameUUIDFromBytes(
                    (saved.getIdempotencyKey() + ":INSTANT-RAZORPAY")
                            .getBytes(StandardCharsets.UTF_8)
            ).toString();

            paymentRefundService.queueRefund(
                    order,
                    order.getRazorpayPaymentId(),
                    razorpayPaid,
                    reasonCode == null || reasonCode.isBlank()
                            ? "CUSTOMER_INSTANT_CANCELLATION"
                            : reasonCode,
                    allocation,
                    gatewayKey
            );
        } else if (hasWalletRefund) {
            order.setPaymentStatus("REFUNDED");
            saved.setRequestStatus(CancellationRequestStatus.REFUNDED);
            requestRepository.save(saved);
        }

        orderRepository.save(order);
    }

    private RefundAllocation recordInstantRefundAllocation(
            Order order,
            User customer,
            OrderCancellationRequest saved,
            BigDecimal walletAmount,
            BigDecimal razorpayAmount,
            String customerReason
    ) {
        String allocationKey = "INSTANT-CANCEL-" + order.getId() + "-" + saved.getId();
        Optional<RefundAllocation> existing =
                refundAllocationRepository.findByIdempotencyKey(allocationKey);
        if (existing.isPresent()) {
            return existing.get();
        }

        boolean hasWallet = walletAmount.signum() > 0;
        boolean hasRazorpay = razorpayAmount.signum() > 0;

        RefundAllocation allocation = new RefundAllocation();
        allocation.setOrder(order);
        allocation.setCancellationRequest(saved);
        allocation.setRefundMode(RefundMode.ORIGINAL_SOURCE);
        allocation.setRefundReason(RefundReason.CANCELLATION);
        allocation.setTotalRefundAmount(walletAmount.add(razorpayAmount));
        allocation.setWalletAmount(walletAmount);
        allocation.setRazorpayAmount(razorpayAmount);
        allocation.setManualAmount(BigDecimal.ZERO);
        allocation.setWalletStatus(
                hasWallet ? RefundLegStatus.PROCESSED : RefundLegStatus.NOT_REQUIRED
        );
        allocation.setRazorpayStatus(
                hasRazorpay ? RefundLegStatus.PENDING : RefundLegStatus.NOT_REQUIRED
        );
        allocation.setManualStatus(RefundLegStatus.NOT_REQUIRED);
        if (hasRazorpay) {
            allocation.setAllocationStatus(
                    hasWallet
                            ? RefundAllocationStatus.PARTIALLY_PROCESSED
                            : RefundAllocationStatus.PROCESSING
            );
        } else {
            allocation.setAllocationStatus(RefundAllocationStatus.PROCESSED);
            allocation.setProcessedAt(LocalDateTime.now());
        }
        allocation.setRequestedBy(customer);
        allocation.setCustomerNote(customerReason);
        allocation.setAdminNote("Auto-created from instant cancellation #" + saved.getId());
        allocation.setIdempotencyKey(allocationKey);

        return refundAllocationRepository.save(allocation);
    }

    private void creditWalletForInstantCancel(
            User customer,
            Order order,
            String idempotencyKey,
            BigDecimal amount
    ) {
        String walletKey = idempotencyKey + "-WALLET";
        if (walletTransactionRepository.findByIdempotencyKey(walletKey).isPresent()) {
            return;
        }

        Wallet wallet = walletRepository.findByUser_Id(customer.getId())
                .orElseGet(() -> {
                    Wallet created = new Wallet();
                    created.setUser(customer);
                    created.setBalance(BigDecimal.ZERO);
                    created.setCurrency("INR");
                    created.setStatus(WalletStatus.ACTIVE);
                    return walletRepository.save(created);
                });

        wallet = walletRepository.findByIdForUpdate(wallet.getId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.CONFLICT, "Customer wallet is unavailable"
                ));

        if (wallet.getStatus() != WalletStatus.ACTIVE) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "Customer wallet is not active"
            );
        }

        BigDecimal before = wallet.getBalance() == null
                ? BigDecimal.ZERO
                : wallet.getBalance();
        BigDecimal after = before.add(amount);

        wallet.setBalance(after);
        walletRepository.save(wallet);

        WalletTransaction transaction = new WalletTransaction();
        transaction.setWallet(wallet);
        transaction.setTransactionType(WalletTransactionType.REFUND);
        transaction.setAmount(amount);
        transaction.setBalanceBefore(before);
        transaction.setBalanceAfter(after);
        transaction.setReferenceType("ORDER_INSTANT_CANCELLATION");
        transaction.setReferenceId(order.getOrderNumber());
        transaction.setIdempotencyKey(walletKey);
        transaction.setDescription(
                "Instant cancellation refund for order " + order.getOrderNumber()
        );
        walletTransactionRepository.save(transaction);
    }

    @Transactional(readOnly = true)
    public List<CancellationRequestResponse> getOrderRequests(
            String email,
            String orderNumber
    ) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Customer not found"
                ));

        Order order = orderRepository.findByOrderNumberAndUserId(
                        orderNumber, user.getId()
                )
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Order not found"
                ));

        return requestRepository
                .findByOrder_IdOrderByCreatedAtDesc(order.getId())
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public CancellationRequestResponse getCustomerRequest(
            String email,
            Long requestId
    ) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Customer not found"
                ));

        OrderCancellationRequest request =
                requestRepository.findById(requestId)
                        .orElseThrow(() -> new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Cancellation request not found"
                        ));

        if (!request.getUser().getId().equals(user.getId())) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND, "Cancellation request not found"
            );
        }

        return toResponse(request);
    }

    private int getPreviouslyRequestedQuantity(Long orderItemId) {
    return itemRepository.findByOrderItem_Id(orderItemId)
            .stream()
            .filter(item -> item.getItemStatus()
                    != CancellationItemStatus.REJECTED)
            .mapToInt(OrderCancellationRequestItem::getRequestedQuantity)
            .sum();
}

    private BigDecimal getUnitNetPaidAmount(OrderItem item) {
        if (item.getLineTotal() == null || item.getQuantity() == null
                || item.getQuantity() <= 0) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Order item payment details are incomplete"
            );
        }

        return item.getLineTotal().divide(
                BigDecimal.valueOf(item.getQuantity()),
                2,
                RoundingMode.HALF_UP
        );
    }

    private CancellationRequestStage determineStage(Order order) {
        String status = order.getOrderStatus() == null
                ? ""
                : order.getOrderStatus().toUpperCase(Locale.ROOT);

        if (Set.of("SHIPPED", "DISPATCHED", "IN_TRANSIT",
                "OUT_FOR_DELIVERY").contains(status)) {
            return CancellationRequestStage.RTO;
        }

        if (Set.of("PACKED", "READY_FOR_PICKUP",
                "MANIFESTED").contains(status)) {
            return CancellationRequestStage.WAREHOUSE_REVIEW;
        }

        return CancellationRequestStage.PRE_DISPATCH;
    }

    private CancellationRequestResponse toResponse(
            OrderCancellationRequest request
    ) {
        List<CancellationRequestItemResponse> items =
                itemRepository
                        .findByCancellationRequest_IdOrderByIdAsc(
                                request.getId()
                        )
                        .stream()
                        .map(this::toItemResponse)
                        .toList();

        return new CancellationRequestResponse(
                request.getId(),
                request.getOrder().getId(),
                request.getOrder().getOrderNumber(),
                request.getCancellationType(),
                request.getRequestStage(),
                request.getRequestStatus(),
                request.getReasonCode(),
                request.getCustomerReason(),
                request.getRequestedRefundAmount(),
                request.getApprovedRefundAmount(),
                request.getAdminNote(),
                request.getRequestedAt(),
                request.getReviewedAt(),
                request.getReviewedBy() == null
                        ? null : request.getReviewedBy().toString(),
                items
        );
    }

    private CancellationRequestItemResponse toItemResponse(
            OrderCancellationRequestItem item
    ) {
        OrderItem orderItem = item.getOrderItem();

        return new CancellationRequestItemResponse(
                item.getId(),
                orderItem.getId(),
                orderItem.getProduct() == null
                        ? null : orderItem.getProduct().getId(),
                orderItem.getProductName(),
                orderItem.getVariantName(),
                item.getRequestedQuantity(),
                item.getApprovedQuantity(),
                item.getUnitNetPaidAmount(),
                item.getApprovedRefundAmount(),
                item.getItemStatus()
        );
    }
}
