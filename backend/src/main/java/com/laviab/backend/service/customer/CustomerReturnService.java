
package com.laviab.backend.service.customer;

import com.laviab.backend.dto.request.CreateReplacementRequest;
import com.laviab.backend.dto.request.CreateReturnRequest;
import com.laviab.backend.dto.response.ReturnRequestItemResponse;
import com.laviab.backend.dto.response.ReturnRequestResponse;
import com.laviab.backend.entity.*;
import com.laviab.backend.enums.*;
import com.laviab.backend.repository.*;
import com.laviab.backend.service.admin.ReplacementService;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class CustomerReturnService {

    private final UserRepository userRepository;
    private final OrderRepository orderRepository;
    private final OrderItemRepository orderItemRepository;
    private final ReturnRequestRepository requestRepository;
    private final ReturnRequestItemRepository itemRepository;
    private final ReturnRequestEvidenceRepository evidenceRepository;
    private final ReturnPickupRepository pickupRepository;
    private final ReplacementService replacementService;

    public CustomerReturnService(
            UserRepository userRepository,
            OrderRepository orderRepository,
            OrderItemRepository orderItemRepository,
            ReturnRequestRepository requestRepository,
            ReturnRequestItemRepository itemRepository,
            ReturnRequestEvidenceRepository evidenceRepository,
            ReturnPickupRepository pickupRepository,
            ReplacementService replacementService
    ) {
        this.userRepository = userRepository;
        this.orderRepository = orderRepository;
        this.orderItemRepository = orderItemRepository;
        this.requestRepository = requestRepository;
        this.itemRepository = itemRepository;
        this.evidenceRepository = evidenceRepository;
        this.pickupRepository = pickupRepository;
        this.replacementService = replacementService;
    }

    @Transactional
    public ReturnRequestResponse createRequest(
            String email,
            String orderNumber,
            CreateReturnRequest request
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

        if ("REPLACEMENT".equalsIgnoreCase(order.getOrderType())
                || "REPLACEMENT".equalsIgnoreCase(order.getPaymentMethod())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Replacement orders are not eligible for return or replacement"
            );
        }

        if (!"DELIVERED".equalsIgnoreCase(order.getOrderStatus())
                && order.getDeliveredAt() == null) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Returns and replacements are available only after delivery"
            );
        }

        String key = request.idempotencyKey();

        if (key != null && !key.isBlank()) {
            Optional<ReturnRequest> existing =
                    requestRepository.findByIdempotencyKey(key);

            if (existing.isPresent()) {
                ReturnRequest saved = existing.get();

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

        if (order.getDeliveredAt() == null) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Order delivery date is not available"
            );
        }

        List<OrderItem> orderItems =
                orderItemRepository.findByOrderIdOrderByIdAsc(order.getId());

        Map<Long, OrderItem> itemMap = orderItems.stream()
                .collect(Collectors.toMap(OrderItem::getId, item -> item));

        Set<Long> seenItems = new HashSet<>();

        ReturnRequest returnRequest = new ReturnRequest();
        returnRequest.setOrder(order);
        returnRequest.setUser(user);
        returnRequest.setRequestNumber(
                "RET-" + UUID.randomUUID()
                        .toString().replace("-", "")
                        .substring(0, 16).toUpperCase(Locale.ROOT)
        );
        returnRequest.setRequestStatus("APPROVED");
        returnRequest.setPickupStatus("SCHEDULED");
        returnRequest.setApprovedAt(LocalDateTime.now());
        returnRequest.setCustomerNote(request.customerNote());
        returnRequest.setIdempotencyKey(key);

        List<ReturnRequestItem> newItems = new ArrayList<>();

        for (CreateReturnRequest.ReturnItemRequest input : request.items()) {

            if (!seenItems.add(input.orderItemId())) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Duplicate order item in request"
                );
            }

            OrderItem orderItem = itemMap.get(input.orderItemId());

            if (orderItem == null) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "An item does not belong to this order"
                );
            }

            Product product = orderItem.getProduct();

            if (product == null) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Product policy is unavailable for this item"
                );
            }

            ReturnResolutionType resolution;
            ReturnCondition condition;

            try {
                resolution = ReturnResolutionType.valueOf(
                        input.resolutionType().toUpperCase(Locale.ROOT)
                );
                condition = ReturnCondition.valueOf(
                        input.conditionAtRequest().toUpperCase(Locale.ROOT)
                );
            } catch (IllegalArgumentException ex) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Invalid return resolution or condition"
                );
            }

            validateCurrentProductPolicy(
                    product, resolution, order.getDeliveredAt()
            );

            int quantity = input.quantity();

            if (quantity <= 0 || quantity > orderItem.getQuantity()) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Invalid return quantity"
                );
            }

            int previouslyRequested =
                    getPreviouslyRequestedQuantity(orderItem.getId());

            if (previouslyRequested + quantity > orderItem.getQuantity()) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Requested quantity exceeds the remaining quantity"
                );
            }

            ReturnRequestItem returnItem = new ReturnRequestItem();

            BigDecimal unitNet = getUnitNetPaidAmount(orderItem);
            returnItem.setReturnRequest(returnRequest);
            returnItem.setOrderItem(orderItem);
            returnItem.setRequestedQuantity(quantity);
            returnItem.setApprovedQuantity(quantity);
            returnItem.setResolutionType(resolution);
            returnItem.setReasonCode(input.reasonCode());
            returnItem.setCustomerDescription(
                    input.customerDescription()
            );
            returnItem.setConditionAtRequest(condition);
            returnItem.setUnitNetPaidAmount(unitNet);
            returnItem.setApprovedRefundAmount(
                    resolution == ReturnResolutionType.REFUND
                            ? unitNet.multiply(BigDecimal.valueOf(quantity))
                            : BigDecimal.ZERO
            );
            returnItem.setItemStatus(
                    resolution == ReturnResolutionType.REPLACEMENT
                            ? "REPLACEMENT_PENDING"
                            : "APPROVED"
            );
            String requestedDestination = "WALLET".equalsIgnoreCase(order.getPaymentMethod())
                    || "WALLET".equalsIgnoreCase(input.refundDestination())
                    ? "WALLET"
                    : "ORIGINAL_SOURCE";
            returnItem.setRefundDestination(requestedDestination);

            newItems.add(returnItem);
        }

        ReturnRequest saved = requestRepository.save(returnRequest);

        ReturnPickup pickup = new ReturnPickup();
        pickup.setReturnRequest(saved);
        pickup.setProviderType(DeliveryProviderType.INTERNAL);
        pickup.setPickupStatus("SCHEDULED");
        pickup.setScheduledAt(LocalDateTime.now());
        pickupRepository.save(pickup);

        boolean anyReplacementCreated = false;
        boolean anyRefundApproved = false;

        for (int i = 0; i < newItems.size(); i++) {
            ReturnRequestItem item = newItems.get(i);
            item.setReturnRequest(saved);
            ReturnRequestItem savedItem = itemRepository.save(item);

            List<String> evidenceUrls = request.items().get(i).evidenceUrls();
            if (evidenceUrls != null && !evidenceUrls.isEmpty()) {
                for (String url : evidenceUrls) {
                    ReturnRequestEvidence evidence = new ReturnRequestEvidence();
                    evidence.setReturnRequest(saved);
                    evidence.setReturnRequestItem(savedItem);
                    evidence.setFileUrl(url.trim());
                    evidence.setFileType(inferFileType(url));
                    evidence.setUploadedBy(user);
                    evidenceRepository.save(evidence);
                }
            }

            if (savedItem.getResolutionType() == ReturnResolutionType.REFUND) {
                anyRefundApproved = true;
            } else if (savedItem.getResolutionType() == ReturnResolutionType.REPLACEMENT
                    && savedItem.getOrderItem().getProduct() != null) {
                try {
                    replacementService.createReplacement(
                            email,
                            new CreateReplacementRequest(
                                    savedItem.getId(),
                                    savedItem.getOrderItem().getProduct().getId(),
                                    savedItem.getOrderItem().getVariantId(),
                                    savedItem.getApprovedQuantity(),
                                    "Auto-created on replacement request #" + saved.getId()
                            )
                    );
                    anyReplacementCreated = true;
                } catch (ResponseStatusException ex) {
                    savedItem.setItemStatus("APPROVED");
                    savedItem.setAdminNote("Replacement stock unavailable — convert to refund");
                    itemRepository.save(savedItem);
                }
            }
        }

        if (anyReplacementCreated && !anyRefundApproved) {
            saved.setRequestStatus("REPLACEMENT_PENDING");
            requestRepository.save(saved);
        }

        return toResponse(saved);
    }

    @Transactional
    public ReturnRequestResponse addEvidence(
            String email,
            Long requestId,
            Long returnRequestItemId,
            String fileUrl,
            String fileType
    ) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Customer not found"
                ));

        ReturnRequest request = requestRepository.findById(requestId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Return request not found"
                ));

        if (!request.getUser().getId().equals(user.getId())) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND, "Return request not found"
            );
        }

        if ("REJECTED".equals(request.getRequestStatus())
                || "CANCELLED".equals(request.getRequestStatus())
                || "COMPLETED".equals(request.getRequestStatus())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Evidence cannot be added to a closed return request"
            );
        }

        ReturnRequestItem item = null;
        if (returnRequestItemId != null) {
            item = itemRepository.findById(returnRequestItemId)
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.NOT_FOUND, "Return request item not found"
                    ));
            if (!item.getReturnRequest().getId().equals(request.getId())) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Return item does not belong to this request"
                );
            }
        }

        ReturnRequestEvidence evidence = new ReturnRequestEvidence();
        evidence.setReturnRequest(request);
        evidence.setReturnRequestItem(item);
        evidence.setFileUrl(fileUrl.trim());
        evidence.setFileType(
                fileType == null || fileType.isBlank()
                        ? inferFileType(fileUrl)
                        : fileType.trim().toUpperCase(Locale.ROOT)
        );
        evidence.setUploadedBy(user);
        evidenceRepository.save(evidence);

        return toResponse(request);
    }

    private String inferFileType(String url) {
        String lower = url.toLowerCase(Locale.ROOT);
        if (lower.endsWith(".mp4") || lower.endsWith(".mov")
                || lower.endsWith(".webm")) {
            return "VIDEO";
        }
        return "IMAGE";
    }

    @Transactional(readOnly = true)
    public List<ReturnRequestResponse> getOrderRequests(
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
    public ReturnRequestResponse getCustomerRequest(
            String email,
            Long requestId
    ) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Customer not found"
                ));

        ReturnRequest request = requestRepository.findById(requestId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Return request not found"
                ));

        if (!request.getUser().getId().equals(user.getId())) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND, "Return request not found"
            );
        }

        return toResponse(request);
    }

    private void validateCurrentProductPolicy(
            Product product,
            ReturnResolutionType resolution,
            LocalDateTime deliveredAt
    ) {
        boolean enabled;
        Integer windowDays;

        if (resolution == ReturnResolutionType.REFUND) {
            enabled = Boolean.TRUE.equals(product.getReturnable());
            windowDays = product.getReturnWindowDays();
        } else {
            enabled = Boolean.TRUE.equals(product.getReplaceable());
            windowDays = product.getReplacementWindowDays();
        }

        if (!enabled) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    resolution == ReturnResolutionType.REFUND
                            ? "This product is currently not returnable"
                            : "This product is currently not replaceable"
            );
        }

        if (windowDays == null || windowDays <= 0) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "The product return or replacement window is not configured"
            );
        }

        if (LocalDateTime.now().isAfter(deliveredAt.plusDays(windowDays))) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "The product return or replacement window has expired"
            );
        }
    }

    private int getPreviouslyRequestedQuantity(Long orderItemId) {
        return itemRepository.findByOrderItem_Id(orderItemId)
                .stream()
                .filter(item -> !"REJECTED".equals(item.getItemStatus()))
                .filter(item -> !"CANCELLED".equals(item.getItemStatus()))
                .filter(item -> !"FAILED".equals(item.getItemStatus()))
                .mapToInt(ReturnRequestItem::getRequestedQuantity)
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

    private ReturnRequestResponse toResponse(ReturnRequest request) {
        List<ReturnRequestItemResponse> items =
                itemRepository
                        .findByReturnRequest_IdOrderByIdAsc(request.getId())
                        .stream()
                        .map(this::toItemResponse)
                        .toList();

        return new ReturnRequestResponse(
                request.getId(),
                request.getOrder().getId(),
                request.getOrder().getOrderNumber(),
                request.getUser().getId(),
                toResponseStatus(request.getRequestStatus()),
                sanitizeCustomerNote(request.getCustomerNote()),
                null,
                request.getRequestedAt(),
                request.getApprovedAt(),
                null,
                items
        );
    }

    private String sanitizeCustomerNote(String note) {
        if (note == null || note.isBlank()) {
            return null;
        }
        String trimmed = note.trim();
        if (trimmed.matches("(?i)^Support ticket\\s+[A-Z0-9-]+\\s+exception\\b.*")) {
            int colon = trimmed.indexOf(':');
            if (colon == -1) {
                return null;
            }
            String after = trimmed.substring(colon + 1).trim();
            return after.isEmpty() ? null : after;
        }
        return trimmed;
    }

    private ReturnRequestItemResponse toItemResponse(
            ReturnRequestItem item
    ) {
        OrderItem orderItem = item.getOrderItem();

        List<String> evidenceUrls =
                evidenceRepository
                        .findByReturnRequestItem_IdOrderByUploadedAtDesc(
                                item.getId()
                        )
                        .stream()
                        .map(ReturnRequestEvidence::getFileUrl)
                        .toList();

        return new ReturnRequestItemResponse(
                item.getId(),
                orderItem.getId(),
                orderItem.getProduct() == null
                        ? null : orderItem.getProduct().getId(),
                orderItem.getProductName(),
                orderItem.getVariantName(),
                item.getRequestedQuantity(),
                item.getApprovedQuantity(),
                item.getResolutionType(),
                item.getConditionAtRequest(),
                item.getReasonCode(),
                sanitizeCustomerNote(item.getCustomerDescription()),
                item.getUnitNetPaidAmount(),
                item.getApprovedRefundAmount(),
                toItemStatus(item.getItemStatus()),
                evidenceUrls,
                item.getRefundDestination(),
                false
        );
    }

    private ReturnRequestStatus toResponseStatus(String status) {
        return switch (status) {
            case "REQUESTED" -> ReturnRequestStatus.PENDING;
            case "UNDER_REVIEW" -> ReturnRequestStatus.UNDER_REVIEW;
            case "APPROVED" -> ReturnRequestStatus.APPROVED;
            case "REJECTED" -> ReturnRequestStatus.REJECTED;
            case "PICKUP_PENDING" -> ReturnRequestStatus.PICKUP_PENDING;
            case "PICKUP_SCHEDULED" -> ReturnRequestStatus.PICKUP_SCHEDULED;
            case "PICKED_UP", "RECEIVED", "INSPECTION_PENDING", "INSPECTION_PASSED", "INSPECTION_PARTIALLY_PASSED" ->
                    ReturnRequestStatus.PICKED_UP;
            case "REFUND_PENDING" -> ReturnRequestStatus.REFUND_PENDING;
            case "REPLACEMENT_PENDING" ->
                    ReturnRequestStatus.REPLACEMENT_PENDING;
            case "COMPLETED" -> ReturnRequestStatus.COMPLETED;
            case "CANCELLED" -> ReturnRequestStatus.CANCELLED;
            case "FAILED", "INSPECTION_FAILED" -> ReturnRequestStatus.FAILED;
            default -> ReturnRequestStatus.PENDING;
        };
    }

    private ReturnItemStatus toItemStatus(String status) {
        return switch (status) {
            case "REQUESTED" -> ReturnItemStatus.PENDING;
            case "UNDER_REVIEW" -> ReturnItemStatus.PENDING;
            case "APPROVED" -> ReturnItemStatus.APPROVED;
            case "REJECTED" -> ReturnItemStatus.REJECTED;
            case "PICKUP_PENDING" -> ReturnItemStatus.PICKUP_PENDING;
            case "PICKED_UP", "RECEIVED" -> ReturnItemStatus.RECEIVED;
            case "INSPECTION_PENDING" ->
                    ReturnItemStatus.INSPECTION_PENDING;
            case "INSPECTION_PASSED",
                    "INSPECTION_PARTIALLY_PASSED" ->
                    ReturnItemStatus.INSPECTED;
            case "REFUND_PENDING" -> ReturnItemStatus.REFUND_PENDING;
            case "REPLACEMENT_PENDING" ->
                    ReturnItemStatus.REPLACEMENT_PENDING;
            case "COMPLETED", "REFUNDED", "REPLACED" ->
                    ReturnItemStatus.COMPLETED;
            case "CANCELLED" -> ReturnItemStatus.CANCELLED;
            default -> ReturnItemStatus.PENDING;
        };
    }
}
