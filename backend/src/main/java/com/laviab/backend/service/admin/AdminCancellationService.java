
package com.laviab.backend.service.admin;

import com.laviab.backend.dto.request.CreateRefundAllocationRequest;
import com.laviab.backend.dto.request.ReviewCancellationRequest;
import com.laviab.backend.dto.request.UpdateCancellationWarehouseStatusRequest;
import com.laviab.backend.dto.request.UpdateRtoStatusRequest;
import com.laviab.backend.dto.response.CancellationRequestItemResponse;
import com.laviab.backend.dto.response.CancellationRequestResponse;
import com.laviab.backend.dto.response.RefundAllocationResponse;
import com.laviab.backend.entity.Order;
import com.laviab.backend.entity.OrderCancellationRequest;
import com.laviab.backend.entity.OrderCancellationRequestItem;
import com.laviab.backend.entity.User;
import com.laviab.backend.enums.CancellationItemStatus;
import com.laviab.backend.enums.CancellationRequestStage;
import com.laviab.backend.enums.CancellationRequestStatus;
import com.laviab.backend.enums.CancellationType;
import com.laviab.backend.enums.RefundAllocationStatus;
import com.laviab.backend.enums.RtoStatus;
import com.laviab.backend.enums.WarehouseCancellationAction;
import com.laviab.backend.repository.OrderCancellationRequestItemRepository;
import com.laviab.backend.repository.OrderCancellationRequestRepository;
import com.laviab.backend.repository.OrderRepository;
import com.laviab.backend.repository.RefundAllocationRepository;
import com.laviab.backend.repository.UserRepository;
import com.laviab.backend.service.CancellationWorkflowService;
import com.laviab.backend.service.customer.InventoryReservationService;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;

@Service
public class AdminCancellationService {

    private final OrderCancellationRequestRepository requestRepository;
    private final OrderCancellationRequestItemRepository itemRepository;
    private final OrderRepository orderRepository;
    private final UserRepository userRepository;
    private final CancellationWorkflowService workflowService;
    private final RefundAllocationRepository refundAllocationRepository;
    private final RefundAllocationService refundAllocationService;
    private final InventoryReservationService inventoryReservationService;

    public AdminCancellationService(
            OrderCancellationRequestRepository requestRepository,
            OrderCancellationRequestItemRepository itemRepository,
            OrderRepository orderRepository,
            UserRepository userRepository,
            CancellationWorkflowService workflowService,
            RefundAllocationRepository refundAllocationRepository,
            RefundAllocationService refundAllocationService,
            InventoryReservationService inventoryReservationService
    ) {
        this.requestRepository = requestRepository;
        this.itemRepository = itemRepository;
        this.orderRepository = orderRepository;
        this.userRepository = userRepository;
        this.workflowService = workflowService;
        this.refundAllocationRepository = refundAllocationRepository;
        this.refundAllocationService = refundAllocationService;
        this.inventoryReservationService = inventoryReservationService;
    }

    @Transactional(readOnly = true)
    public List<CancellationRequestResponse> getAdminRequests(
            String status,
            String stage,
            String orderNumber
    ) {
        List<OrderCancellationRequest> requests;

        if (status != null && !status.isBlank()) {
            CancellationRequestStatus parsed =
                    parseStatus(status);

            requests = requestRepository
                    .findByRequestStatusOrderByRequestedAtAsc(parsed);
        } else {
            requests = requestRepository.findAll();
        }

        return requests.stream()
                .filter(request -> stage == null || stage.isBlank()
                        || request.getRequestStage().name()
                        .equalsIgnoreCase(stage))
                .filter(request -> orderNumber == null
                        || orderNumber.isBlank()
                        || request.getOrder().getOrderNumber()
                        .equalsIgnoreCase(orderNumber))
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public CancellationRequestResponse getAdminRequest(Long requestId) {
        return toResponse(getRequest(requestId));
    }

    @Transactional
    public CancellationRequestResponse reviewRequest(
            String adminEmail,
            Long requestId,
            ReviewCancellationRequest input
    ) {
        User admin = getUser(adminEmail);

        OrderCancellationRequest request =
                requestRepository.findByIdForUpdate(requestId)
                        .orElseThrow(() -> notFound(
                                "Cancellation request not found"
                        ));

        if ("REJECT".equalsIgnoreCase(input.decision())) {
            workflowService.reject(request);
            request.setAdminNote(input.adminNote());
            request.setReviewedBy(admin.getId());
            request.setReviewedAt(LocalDateTime.now());

            requestRepository.save(request);
            return toResponse(request);
        }

        if (!"APPROVE".equalsIgnoreCase(input.decision())) {
            throw badRequest("Decision must be APPROVE or REJECT");
        }

        List<OrderCancellationRequestItem> items =
                itemRepository
                        .findByCancellationRequest_IdOrderByIdAsc(
                                request.getId()
                        );

        if (items.isEmpty()) {
            throw conflict("Cancellation request has no items");
        }

        BigDecimal approvedTotal = BigDecimal.ZERO;

        if (input.approvedItems() != null
                && !input.approvedItems().isEmpty()) {

            for (ReviewCancellationRequest.ApprovedCancellationItem approved
                    : input.approvedItems()) {

                OrderCancellationRequestItem item = items.stream()
                        .filter(existing -> existing.getOrderItem()
                                .getId().equals(approved.orderItemId()))
                        .findFirst()
                        .orElseThrow(() -> badRequest(
                                "Approved item does not belong to this request"
                        ));

                int quantity = approved.approvedQuantity();

                if (quantity > item.getRequestedQuantity()) {
                    throw badRequest(
                            "Approved quantity exceeds requested quantity"
                    );
                }

                item.setApprovedQuantity(quantity);

                if (quantity == 0) {
                    item.setItemStatus(CancellationItemStatus.REJECTED);
                    item.setApprovedRefundAmount(BigDecimal.ZERO);
                } else {
                    item.setItemStatus(CancellationItemStatus.APPROVED);

                    item.setApprovedRefundAmount(
                            item.getUnitNetPaidAmount()
                                    .multiply(BigDecimal.valueOf(quantity))
                    );
                }

                approvedTotal = approvedTotal.add(
                        item.getApprovedRefundAmount()
                );

                itemRepository.save(item);
            }

            for (OrderCancellationRequestItem item : items) {
                boolean included = input.approvedItems().stream()
                        .anyMatch(approved ->
                                approved.orderItemId().equals(
                                        item.getOrderItem().getId()
                                ));

                if (!included) {
                    item.setApprovedQuantity(0);
                    item.setApprovedRefundAmount(BigDecimal.ZERO);
                    item.setItemStatus(CancellationItemStatus.REJECTED);
                    itemRepository.save(item);
                }
            }

        } else {
            for (OrderCancellationRequestItem item : items) {
                item.setApprovedQuantity(item.getRequestedQuantity());
                item.setApprovedRefundAmount(
                        item.getUnitNetPaidAmount().multiply(
                                BigDecimal.valueOf(
                                        item.getRequestedQuantity()
                                )
                        )
                );
                item.setItemStatus(CancellationItemStatus.APPROVED);

                approvedTotal = approvedTotal.add(
                        item.getApprovedRefundAmount()
                );

                itemRepository.save(item);
            }
        }

        if (request.getCancellationType() == CancellationType.FULL
                && request.getRequestStage() != CancellationRequestStage.RTO
                && request.getRequestedRefundAmount() != null
                && request.getRequestedRefundAmount().compareTo(approvedTotal) > 0
                && (input.approvedItems() == null || input.approvedItems().isEmpty())) {
            approvedTotal = request.getRequestedRefundAmount();
        }

        if (approvedTotal.signum() <= 0) {
            throw badRequest(
                    "At least one cancellation item must be approved"
            );
        }

        request.setApprovedRefundAmount(approvedTotal);
        request.setAdminNote(input.adminNote());
        request.setReviewedBy(admin.getId());
        request.setReviewedAt(LocalDateTime.now());

        workflowService.approve(request);

        requestRepository.save(request);

        if (request.getRequestStatus() == CancellationRequestStatus.APPROVED) {
            triggerAutoRefundIfEligible(adminEmail, request);
        }

        return toResponse(request);
    }

    @Transactional
    public CancellationRequestResponse updateWarehouseStatus(
            String adminEmail,
            Long requestId,
            UpdateCancellationWarehouseStatusRequest input
    ) {
        User admin = getUser(adminEmail);

        OrderCancellationRequest request =
                requestRepository.findByIdForUpdate(requestId)
                        .orElseThrow(() -> notFound(
                                "Cancellation request not found"
                        ));

        WarehouseCancellationAction action;

        try {
            action = WarehouseCancellationAction.valueOf(
                    input.warehouseAction().toUpperCase(Locale.ROOT)
            );
        } catch (IllegalArgumentException ex) {
            throw badRequest("Invalid warehouse action");
        }

        workflowService.applyWarehouseAction(request, action);

        request.setWarehouseNote(input.warehouseNote());
        request.setReviewedBy(admin.getId());

        Order order = request.getOrder();
        if (action == WarehouseCancellationAction.STOPPED_SUCCESSFULLY
                && request.getCancellationType() == CancellationType.FULL) {
            inventoryReservationService.restockOrderForCancellation(order.getId());
        }

        orderRepository.save(order);
        requestRepository.save(request);

        if (action == WarehouseCancellationAction.STOPPED_SUCCESSFULLY) {
            ensureApprovedRefundAmount(request);
            triggerAutoRefundIfEligible(adminEmail, request);
        }

        return toResponse(request);
    }

    @Transactional
    public CancellationRequestResponse updateRtoStatus(
            String adminEmail,
            Long requestId,
            UpdateRtoStatusRequest input
    ) {
        User admin = getUser(adminEmail);

        OrderCancellationRequest request =
                requestRepository.findByIdForUpdate(requestId)
                        .orElseThrow(() -> notFound(
                                "Cancellation request not found"
                        ));

        RtoStatus status;

        try {
            status = RtoStatus.valueOf(
                    input.rtoStatus().toUpperCase(Locale.ROOT)
            );
        } catch (IllegalArgumentException ex) {
            throw badRequest("Invalid RTO status");
        }

        workflowService.applyRtoStatus(request, status);

        if (input.adminNote() != null
                && !input.adminNote().isBlank()) {
            request.setAdminNote(input.adminNote());
        }

        request.setReviewedBy(admin.getId());

        if (input.trackingReference() != null
                && !input.trackingReference().isBlank()) {
            request.getOrder().setTrackingNumber(
                    input.trackingReference()
            );
        }

        orderRepository.save(request.getOrder());
        requestRepository.save(request);

        if (status == RtoStatus.QC_PASSED) {
            ensureApprovedRefundAmount(request);

            if (request.getCancellationType() == CancellationType.FULL) {
                inventoryReservationService.restockOrderForCancellation(
                        request.getOrder().getId()
                );
            }
            triggerAutoRefundIfEligible(adminEmail, request);
        }

        return toResponse(request);
    }

    private void triggerAutoRefundIfEligible(
            String adminEmail,
            OrderCancellationRequest request
    ) {
        Order order = request.getOrder();
        if (!"PAID".equalsIgnoreCase(order.getPaymentStatus())) {
            return;
        }
        if (request.getApprovedRefundAmount() == null
                || request.getApprovedRefundAmount().signum() <= 0) {
            return;
        }
        if (!refundAllocationRepository
                .findByCancellationRequest_IdOrderByCreatedAtDesc(request.getId())
                .isEmpty()) {
            return;
        }

        String reason = request.getRequestStage() == CancellationRequestStage.RTO
                ? "RTO"
                : "CANCELLATION";

        RefundAllocationResponse allocation = refundAllocationService.createRefundAllocation(
                adminEmail,
                new CreateRefundAllocationRequest(
                        order.getId(),
                        null,
                        request.getId(),
                        "ORIGINAL_SOURCE",
                        reason,
                        request.getApprovedRefundAmount(),
                        BigDecimal.ZERO,
                        BigDecimal.ZERO,
                        BigDecimal.ZERO,
                        request.getCustomerReason(),
                        "Auto-created from cancellation #" + request.getId(),
                        "AUTO-CANCEL-" + order.getId() + "-" + request.getId() + "-" + reason + "-" + request.getApprovedRefundAmount().toPlainString()
                )
        );

        if (allocation != null && allocation.allocationStatus() == RefundAllocationStatus.PROCESSED) {
            order.setPaymentStatus("REFUNDED");
            orderRepository.save(order);
            request.setRequestStatus(CancellationRequestStatus.REFUNDED);
            requestRepository.save(request);
        }
    }

    private void ensureApprovedRefundAmount(OrderCancellationRequest request) {
        if (request.getApprovedRefundAmount() != null
                && request.getApprovedRefundAmount().signum() > 0) {
            return;
        }
        List<OrderCancellationRequestItem> items =
                itemRepository.findByCancellationRequest_IdOrderByIdAsc(request.getId());
        for (OrderCancellationRequestItem item : items) {
            if (item.getApprovedQuantity() == null || item.getApprovedQuantity() <= 0) {
                item.setApprovedQuantity(item.getRequestedQuantity());
                item.setApprovedRefundAmount(
                        item.getUnitNetPaidAmount().multiply(
                                BigDecimal.valueOf(item.getRequestedQuantity())
                        )
                );
                item.setItemStatus(CancellationItemStatus.APPROVED);
                itemRepository.save(item);
            }
        }
        request.setApprovedRefundAmount(request.getRequestedRefundAmount());
        requestRepository.save(request);
    }

    private OrderCancellationRequest getRequest(Long id) {
        return requestRepository.findById(id)
                .orElseThrow(() -> notFound(
                        "Cancellation request not found"
                ));
    }

    private User getUser(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> notFound("Admin user not found"));
    }

    private CancellationRequestStatus parseStatus(String status) {
        try {
            return CancellationRequestStatus.valueOf(
                    status.toUpperCase(Locale.ROOT)
            );
        } catch (IllegalArgumentException ex) {
            throw badRequest("Invalid cancellation request status");
        }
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
        return new CancellationRequestItemResponse(
                item.getId(),
                item.getOrderItem().getId(),
                item.getOrderItem().getProduct() == null
                        ? null
                        : item.getOrderItem().getProduct().getId(),
                item.getOrderItem().getProductName(),
                item.getOrderItem().getVariantName(),
                item.getRequestedQuantity(),
                item.getApprovedQuantity(),
                item.getUnitNetPaidAmount(),
                item.getApprovedRefundAmount(),
                item.getItemStatus()
        );
    }

    private ResponseStatusException notFound(String message) {
        return new ResponseStatusException(
                HttpStatus.NOT_FOUND, message
        );
    }

    private ResponseStatusException badRequest(String message) {
        return new ResponseStatusException(
                HttpStatus.BAD_REQUEST, message
        );
    }

    private ResponseStatusException conflict(String message) {
        return new ResponseStatusException(
                HttpStatus.CONFLICT, message
        );
    }
}
