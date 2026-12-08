
package com.laviab.backend.service.admin;

import com.laviab.backend.dto.request.CreateRefundAllocationRequest;
import com.laviab.backend.dto.request.CreateReplacementRequest;
import com.laviab.backend.dto.request.ReturnInspectionRequest;
import com.laviab.backend.dto.request.ReviewReturnRequest;
import com.laviab.backend.dto.response.RefundAllocationResponse;
import com.laviab.backend.dto.response.ReturnInspectionResponse;
import com.laviab.backend.dto.response.ReturnRequestItemResponse;
import com.laviab.backend.dto.response.ReturnRequestResponse;
import com.laviab.backend.entity.ReturnInspection;
import com.laviab.backend.entity.ReturnInspectionItem;
import com.laviab.backend.entity.ReturnPickup;
import com.laviab.backend.entity.ReturnRequest;
import com.laviab.backend.entity.ReturnRequestItem;
import com.laviab.backend.entity.User;
import com.laviab.backend.enums.DeliveryProviderType;
import com.laviab.backend.enums.RefundAllocationStatus;
import com.laviab.backend.enums.ReturnCondition;
import com.laviab.backend.enums.ReturnDisposition;
import com.laviab.backend.enums.ReturnResolutionType;
import com.laviab.backend.repository.RefundAllocationRepository;
import com.laviab.backend.repository.ReplacementItemRepository;
import com.laviab.backend.repository.ReturnInspectionItemRepository;
import com.laviab.backend.repository.ReturnInspectionRepository;
import com.laviab.backend.repository.ReturnPickupRepository;
import com.laviab.backend.repository.ReturnRequestEvidenceRepository;
import com.laviab.backend.repository.ReturnRequestItemRepository;
import com.laviab.backend.repository.ReturnRequestRepository;
import com.laviab.backend.repository.UserRepository;
import com.laviab.backend.service.ReturnInventoryDispositionService;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;

@Service
public class ReturnManagementService {

    private final ReturnRequestRepository requestRepository;
    private final ReturnRequestItemRepository itemRepository;
    private final ReturnRequestEvidenceRepository evidenceRepository;
    private final ReturnInspectionRepository inspectionRepository;
    private final ReturnInspectionItemRepository inspectionItemRepository;
    private final ReturnPickupRepository pickupRepository;
    private final UserRepository userRepository;
    private final ReturnInventoryDispositionService dispositionService;
    private final RefundAllocationRepository refundAllocationRepository;
    private final RefundAllocationService refundAllocationService;
    private final ReplacementItemRepository replacementItemRepository;
    private final ReplacementService replacementService;

    public ReturnManagementService(
            ReturnRequestRepository requestRepository,
            ReturnRequestItemRepository itemRepository,
            ReturnRequestEvidenceRepository evidenceRepository,
            ReturnInspectionRepository inspectionRepository,
            ReturnInspectionItemRepository inspectionItemRepository,
            ReturnPickupRepository pickupRepository,
            UserRepository userRepository,
            ReturnInventoryDispositionService dispositionService,
            RefundAllocationRepository refundAllocationRepository,
            RefundAllocationService refundAllocationService,
            ReplacementItemRepository replacementItemRepository,
            ReplacementService replacementService
    ) {
        this.requestRepository = requestRepository;
        this.itemRepository = itemRepository;
        this.evidenceRepository = evidenceRepository;
        this.inspectionRepository = inspectionRepository;
        this.inspectionItemRepository = inspectionItemRepository;
        this.pickupRepository = pickupRepository;
        this.userRepository = userRepository;
        this.dispositionService = dispositionService;
        this.refundAllocationRepository = refundAllocationRepository;
        this.refundAllocationService = refundAllocationService;
        this.replacementItemRepository = replacementItemRepository;
        this.replacementService = replacementService;
    }

    @Transactional(readOnly = true)
    public List<ReturnRequestResponse> getAdminRequests(
            String status,
            String resolutionType,
            String orderNumber
    ) {
        List<ReturnRequest> requests =
                status == null || status.isBlank()
                        ? requestRepository.findAll()
                        : requestRepository
                                .findByRequestStatusOrderByRequestedAtAsc(
                                        status.toUpperCase(Locale.ROOT)
                                );

        return requests.stream()
                .sorted(java.util.Comparator
                        .comparing(ReturnRequest::getRequestedAt, java.util.Comparator.nullsLast(java.util.Comparator.reverseOrder()))
                        .thenComparing(ReturnRequest::getId, java.util.Comparator.reverseOrder()))
                .filter(request -> orderNumber == null
                        || orderNumber.isBlank()
                        || request.getOrder().getOrderNumber()
                        .equalsIgnoreCase(orderNumber))
                .filter(request -> resolutionType == null
                        || resolutionType.isBlank()
                        || itemRepository
                                .findByReturnRequest_IdOrderByIdAsc(
                                        request.getId()
                                )
                                .stream()
                                .anyMatch(item -> item.getResolutionType()
                                        .name()
                                        .equalsIgnoreCase(resolutionType)))
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public ReturnRequestResponse getAdminRequest(Long requestId) {
        return toResponse(getRequest(requestId));
    }

    @Transactional
    public ReturnRequestResponse reviewRequest(
            String adminEmail,
            Long requestId,
            ReviewReturnRequest input
    ) {
        User admin = getUser(adminEmail);

        ReturnRequest request =
                requestRepository.findByIdForUpdate(requestId)
                        .orElseThrow(() -> notFound(
                                "Return request not found"
                        ));

        if (!"REQUESTED".equals(request.getRequestStatus())
                && !"UNDER_REVIEW".equals(request.getRequestStatus())) {
            throw conflict(
                    "Return request is no longer awaiting review"
            );
        }

        if ("REJECT".equalsIgnoreCase(input.decision())) {
            request.setRequestStatus("REJECTED");
            request.setAdminNote(input.adminNote());
            request.setReviewedBy(admin.getId());
            requestRepository.save(request);

            return toResponse(request);
        }

        if (!"APPROVE".equalsIgnoreCase(input.decision())) {
            throw badRequest("Decision must be APPROVE or REJECT");
        }

        List<ReturnRequestItem> items =
                itemRepository
                        .findByReturnRequest_IdOrderByIdAsc(
                                request.getId()
                        );

        if (input.approvedItems() == null
                || input.approvedItems().isEmpty()) {
            throw badRequest(
                    "Approved item quantities and resolutions are required"
            );
        }

        for (ReviewReturnRequest.ApprovedReturnItem approved
                : input.approvedItems()) {

            ReturnRequestItem item = items.stream()
                    .filter(existing -> existing.getId().equals(
                            approved.returnRequestItemId()
                    ))
                    .findFirst()
                    .orElseThrow(() -> badRequest(
                            "Return item does not belong to this request"
                    ));

            if (approved.approvedQuantity()
                    > item.getRequestedQuantity()) {
                throw badRequest(
                        "Approved quantity exceeds requested quantity"
                );
            }

            ReturnResolutionType resolution;

            try {
                resolution = ReturnResolutionType.valueOf(
                        approved.resolutionType()
                                .toUpperCase(Locale.ROOT)
                );
            } catch (IllegalArgumentException ex) {
                throw badRequest("Invalid resolution type");
            }

            item.setApprovedQuantity(approved.approvedQuantity());
            item.setResolutionType(resolution);
            item.setAdminNote(approved.adminNote());

            if (approved.approvedQuantity() == 0) {
                item.setItemStatus("REJECTED");
                item.setApprovedRefundAmount(BigDecimal.ZERO);
            } else if (resolution == ReturnResolutionType.REFUND) {
                item.setItemStatus("APPROVED");
                item.setApprovedRefundAmount(
                        item.getUnitNetPaidAmount().multiply(
                                BigDecimal.valueOf(
                                        approved.approvedQuantity()
                                )
                        )
                );
            } else {
                item.setItemStatus("APPROVED");
                item.setApprovedRefundAmount(BigDecimal.ZERO);
            }

            itemRepository.save(item);
        }

        for (ReturnRequestItem item : items) {
            boolean included = input.approvedItems().stream()
                    .anyMatch(approved ->
                            approved.returnRequestItemId()
                                    .equals(item.getId()));

            if (!included) {
                item.setApprovedQuantity(0);
                item.setApprovedRefundAmount(BigDecimal.ZERO);
                item.setItemStatus("REJECTED");
                itemRepository.save(item);
            }
        }

        boolean anyApproved = items.stream()
                .anyMatch(item -> item.getApprovedQuantity() != null
                        && item.getApprovedQuantity() > 0);

        if (!anyApproved) {
            throw badRequest(
                    "At least one return item must be approved"
            );
        }

        request.setRequestStatus("APPROVED");
        request.setPickupStatus("SCHEDULED");
        request.setAdminNote(input.adminNote());
        request.setApprovedAt(LocalDateTime.now());
        request.setReviewedBy(admin.getId());

        requestRepository.save(request);

        if (pickupRepository.findByReturnRequest_IdOrderByCreatedAtDesc(
                request.getId()).isEmpty()) {
            ReturnPickup pickup = new ReturnPickup();
            pickup.setReturnRequest(request);
            pickup.setProviderType(DeliveryProviderType.INTERNAL);
            pickup.setPickupStatus("SCHEDULED");
            pickup.setScheduledAt(LocalDateTime.now());
            pickupRepository.save(pickup);
        }

        boolean anyReplacementCreated = false;
        boolean anyRefundApproved = false;
        for (ReturnRequestItem item : items) {
            if (item.getApprovedQuantity() == null || item.getApprovedQuantity() <= 0) {
                continue;
            }
            if (item.getResolutionType() == ReturnResolutionType.REFUND) {
                anyRefundApproved = true;
            } else if (item.getResolutionType() == ReturnResolutionType.REPLACEMENT
                    && item.getOrderItem().getProduct() != null) {
                item.setItemStatus("REPLACEMENT_PENDING");
                itemRepository.save(item);
                if (replacementItemRepository.findByReturnRequestItem_Id(item.getId()).isEmpty()) {
                    replacementService.createReplacement(
                            adminEmail,
                            new CreateReplacementRequest(
                                    item.getId(),
                                    item.getOrderItem().getProduct().getId(),
                                    item.getOrderItem().getVariantId(),
                                    item.getApprovedQuantity(),
                                    "Simultaneous doorstep exchange for return #" + request.getId()
                            )
                    );
                }
                anyReplacementCreated = true;
            }
        }

        if (anyReplacementCreated && !anyRefundApproved) {
            request.setRequestStatus("REPLACEMENT_PENDING");
            requestRepository.save(request);
        }

        return toResponse(request);
    }

    @Transactional
    public ReturnRequestResponse updatePickupStatus(
            String adminEmail,
            Long requestId,
            String pickupStatus,
            String providerType,
            String providerName,
            Long riderId,
            String trackingNumber,
            String shippingAwb,
            String failureReason
    ) {
        getUser(adminEmail);

        ReturnRequest request =
                requestRepository.findByIdForUpdate(requestId)
                        .orElseThrow(() -> notFound(
                                "Return request not found"
                        ));

        if ("REQUESTED".equals(request.getRequestStatus())
                || "UNDER_REVIEW".equals(request.getRequestStatus())
                || "REJECTED".equals(request.getRequestStatus())
                || "CANCELLED".equals(request.getRequestStatus())) {
            throw conflict(
                    "Pickup can only be updated for an approved return request"
            );
        }

        String normalized = pickupStatus == null
                ? ""
                : pickupStatus.trim().toUpperCase(Locale.ROOT);

        if (!List.of(
                "SCHEDULED", "ASSIGNED", "PICKED_UP", "RECEIVED", "FAILED", "CANCELLED"
        ).contains(normalized)) {
            throw badRequest("Invalid pickup status: " + pickupStatus);
        }

        ReturnPickup pickup = pickupRepository
                .findByReturnRequest_IdOrderByCreatedAtDesc(request.getId())
                .stream()
                .findFirst()
                .orElseGet(() -> {
                    ReturnPickup created = new ReturnPickup();
                    created.setReturnRequest(request);
                    created.setProviderType(DeliveryProviderType.INTERNAL);
                    created.setScheduledAt(LocalDateTime.now());
                    return created;
                });

        if (providerType != null && !providerType.isBlank()) {
            try {
                pickup.setProviderType(
                        DeliveryProviderType.valueOf(
                                providerType.trim().toUpperCase(Locale.ROOT)
                        )
                );
            } catch (IllegalArgumentException ex) {
                throw badRequest("Invalid delivery provider type");
            }
        }
        if (providerName != null && !providerName.isBlank()) {
            pickup.setProviderName(providerName.trim());
        }
        if (riderId != null) {
            pickup.setRiderId(riderId);
        }
        if (trackingNumber != null && !trackingNumber.isBlank()) {
            pickup.setTrackingNumber(trackingNumber.trim());
        }
        if (shippingAwb != null && !shippingAwb.isBlank()) {
            pickup.setShippingAwb(shippingAwb.trim());
        }

        LocalDateTime now = LocalDateTime.now();
        pickup.setPickupStatus(normalized);
        switch (normalized) {
            case "SCHEDULED" -> {
                if (pickup.getScheduledAt() == null) {
                    pickup.setScheduledAt(now);
                }
                request.setPickupStatus("SCHEDULED");
                request.setRequestStatus("PICKUP_SCHEDULED");
            }
            case "ASSIGNED" -> {
                pickup.setAssignedAt(now);
                request.setPickupStatus("ASSIGNED");
                request.setRequestStatus("PICKUP_SCHEDULED");
            }
            case "PICKED_UP" -> {
                pickup.setPickedUpAt(now);
                request.setPickupStatus("PICKED_UP");
                request.setRequestStatus("PICKED_UP");
            }
            case "RECEIVED" -> {
                pickup.setReceivedAt(now);
                request.setPickupStatus("RECEIVED");
                request.setRequestStatus("RECEIVED");
            }
            case "FAILED" -> {
                pickup.setFailedAt(now);
                pickup.setFailureReason(failureReason);
                request.setPickupStatus("FAILED");
                request.setRequestStatus("FAILED");
            }
            case "CANCELLED" -> {
                request.setPickupStatus("CANCELLED");
                request.setRequestStatus("CANCELLED");
            }
        }

        pickupRepository.save(pickup);
        requestRepository.save(request);

        if ("PICKED_UP".equals(normalized) || "RECEIVED".equals(normalized)) {
            List<ReturnRequestItem> items =
                    itemRepository.findByReturnRequest_IdOrderByIdAsc(
                            request.getId()
                    );
            for (ReturnRequestItem item : items) {
                if ("APPROVED".equals(item.getItemStatus())
                        || "PICKUP_PENDING".equals(item.getItemStatus())
                        || "PICKED_UP".equals(item.getItemStatus())) {
                    item.setItemStatus(normalized);
                    itemRepository.save(item);
                }
            }
        }

        return toResponse(request);
    }

    @Transactional
    public ReturnInspectionResponse recordInspection(
            String adminEmail,
            Long requestId,
            ReturnInspectionRequest input
    ) {
        User admin = getUser(adminEmail);

        ReturnRequest request =
                requestRepository.findByIdForUpdate(requestId)
                        .orElseThrow(() -> notFound(
                                "Return request not found"
                        ));

        if (!"RECEIVED".equals(request.getPickupStatus())
                && !"RECEIVED".equals(request.getRequestStatus())
                && !"INSPECTION_PENDING".equals(
                        request.getRequestStatus())) {
            throw conflict(
                    "Return must be received at the warehouse before inspection"
            );
        }

        ReturnInspection inspection = new ReturnInspection();
        inspection.setReturnRequest(request);
        inspection.setInspectedBy(admin);
        inspection.setInspectedAt(LocalDateTime.now());
        inspection.setWarehouseLocation(input.warehouseLocation());
        inspection.setGeneralNote(input.generalNote());
        inspection.setInspectionStatus("IN_PROGRESS");

        ReturnInspection saved =
                inspectionRepository.save(inspection);

        List<ReturnRequestItem> requestItems =
                itemRepository.findByReturnRequest_IdOrderByIdAsc(
                        request.getId()
                );

        List<ReturnRequestItem> approvedItems = requestItems.stream()
                .filter(item -> item.getApprovedQuantity() != null
                        && item.getApprovedQuantity() > 0)
                .toList();

        if (approvedItems.isEmpty()) {
            throw conflict("Return has no approved items to inspect");
        }

        java.util.Set<Long> seenItemIds = new java.util.HashSet<>();
        for (ReturnInspectionRequest.InspectionItemRequest inputItem
                : input.items()) {
            if (!seenItemIds.add(inputItem.returnRequestItemId())) {
                throw badRequest(
                        "Duplicate return request item in inspection"
                );
            }
        }

        for (ReturnRequestItem approvedItem : approvedItems) {
            if (!seenItemIds.contains(approvedItem.getId())) {
                throw badRequest(
                        "All approved return items must be inspected together"
                );
            }
        }

        for (ReturnInspectionRequest.InspectionItemRequest inputItem
                : input.items()) {

            ReturnRequestItem requestItem = requestItems.stream()
                    .filter(item -> item.getId().equals(
                            inputItem.returnRequestItemId()
                    ))
                    .findFirst()
                    .orElseThrow(() -> badRequest(
                            "Inspection item does not belong to this return"
                    ));

            if (requestItem.getApprovedQuantity() == null
                    || requestItem.getApprovedQuantity() <= 0) {
                throw badRequest(
                        "Rejected return items cannot be inspected"
                );
            }

            if (!inputItem.inspectedQuantity()
                    .equals(requestItem.getApprovedQuantity())) {
                throw badRequest(
                        "Inspected quantity must match approved quantity for every item"
                );
            }

            if (inputItem.acceptedQuantity()
                    + inputItem.rejectedQuantity()
                    != inputItem.inspectedQuantity()) {
                throw badRequest(
                        "Accepted and rejected quantities must equal inspected quantity"
                );
            }

            ReturnInspectionItem inspectionItem =
                    new ReturnInspectionItem();

            inspectionItem.setInspection(saved);
            inspectionItem.setReturnRequestItem(requestItem);
            inspectionItem.setInspectedQuantity(
                    inputItem.inspectedQuantity()
            );
            inspectionItem.setAcceptedQuantity(
                    inputItem.acceptedQuantity()
            );
            inspectionItem.setRejectedQuantity(
                    inputItem.rejectedQuantity()
            );

            inspectionItem.setConditionReceived(
                    ReturnCondition.valueOf(
                            inputItem.conditionReceived()
                                    .toUpperCase(Locale.ROOT)
                    )
            );

            inspectionItem.setDisposition(
                    ReturnDisposition.valueOf(
                            inputItem.disposition()
                                    .toUpperCase(Locale.ROOT)
                    )
            );

            inspectionItem.setInspectionNote(
                    inputItem.inspectionNote()
            );

            inspectionItemRepository.save(inspectionItem);

            if (inputItem.acceptedQuantity() == 0) {
                requestItem.setItemStatus("INSPECTION_FAILED");
            } else if (inputItem.rejectedQuantity() > 0) {
                requestItem.setItemStatus(
                        "INSPECTION_PARTIALLY_PASSED"
                );
            } else {
                requestItem.setItemStatus("INSPECTION_PASSED");
            }

            itemRepository.save(requestItem);
        }

        boolean allPassed = input.items().stream()
                .allMatch(item ->
                        item.acceptedQuantity().equals(
                                item.inspectedQuantity()
                        ));

        boolean anyAccepted = input.items().stream()
                .anyMatch(item -> item.acceptedQuantity() > 0);

        if (!anyAccepted) {
            saved.setInspectionStatus("FAILED");
            request.setInspectionStatus("FAILED");
            request.setRequestStatus("INSPECTION_FAILED");
        } else if (allPassed) {
            saved.setInspectionStatus("PASSED");
            request.setInspectionStatus("PASSED");
            request.setRequestStatus("INSPECTION_PASSED");
        } else {
            saved.setInspectionStatus("PARTIALLY_PASSED");
            request.setInspectionStatus("PARTIALLY_PASSED");
            request.setRequestStatus("INSPECTION_PASSED");
        }

        requestRepository.save(request);
        inspectionRepository.save(saved);
        
        if ("PASSED".equals(saved.getInspectionStatus())
                || "PARTIALLY_PASSED".equals(saved.getInspectionStatus())) {

            dispositionService.applyInspectionDisposition(saved.getId());
            triggerAutoRefundAfterInspection(
                    adminEmail,
                    request,
                    requestItems,
                    input.items()
            );
            triggerAutoReplacementAfterInspection(
                    adminEmail,
                    request,
                    requestItems,
                    input.items()
            );
        }
        return toInspectionResponse(saved);
    }

    private void triggerAutoReplacementAfterInspection(
            String adminEmail,
            ReturnRequest request,
            List<ReturnRequestItem> requestItems,
            List<ReturnInspectionRequest.InspectionItemRequest> inspectedItems
    ) {
        boolean anyReplacement = false;

        for (ReturnInspectionRequest.InspectionItemRequest insp : inspectedItems) {
            if (insp.acceptedQuantity() == null || insp.acceptedQuantity() <= 0) {
                continue;
            }
            ReturnRequestItem reqItem = requestItems.stream()
                    .filter(i -> i.getId().equals(insp.returnRequestItemId()))
                    .findFirst()
                    .orElse(null);

            if (reqItem == null
                    || reqItem.getResolutionType()
                            != ReturnResolutionType.REPLACEMENT
                    || reqItem.getOrderItem().getProduct() == null) {
                continue;
            }

            anyReplacement = true;
            if (replacementItemRepository
                    .findByReturnRequestItem_Id(reqItem.getId())
                    .isPresent()) {
                continue;
            }

            replacementService.createReplacement(
                    adminEmail,
                    new CreateReplacementRequest(
                            reqItem.getId(),
                            reqItem.getOrderItem().getProduct().getId(),
                            reqItem.getOrderItem().getVariantId(),
                            insp.acceptedQuantity(),
                            "Auto-created from return #" + request.getId()
                    )
            );
        }

        if (anyReplacement && !"REFUND_PENDING".equals(request.getRequestStatus())) {
            request.setRequestStatus("REPLACEMENT_PENDING");
            requestRepository.save(request);
        }
    }

    private void triggerAutoRefundAfterInspection(
            String adminEmail,
            ReturnRequest request,
            List<ReturnRequestItem> requestItems,
            List<ReturnInspectionRequest.InspectionItemRequest> inspectedItems
    ) {
        if (!"PAID".equalsIgnoreCase(request.getOrder().getPaymentStatus())) {
            return;
        }
        if (!refundAllocationRepository
                .findByReturnRequest_IdOrderByCreatedAtDesc(request.getId())
                .isEmpty()) {
            return;
        }

        BigDecimal refundTotal = BigDecimal.ZERO;
        for (ReturnInspectionRequest.InspectionItemRequest insp : inspectedItems) {
            if (insp.acceptedQuantity() == null || insp.acceptedQuantity() <= 0) {
                continue;
            }
            ReturnRequestItem reqItem = requestItems.stream()
                    .filter(i -> i.getId().equals(insp.returnRequestItemId()))
                    .findFirst()
                    .orElse(null);
            if (reqItem != null
                    && reqItem.getResolutionType() == ReturnResolutionType.REFUND) {
                BigDecimal lineRefund = reqItem.getUnitNetPaidAmount().multiply(
                        BigDecimal.valueOf(insp.acceptedQuantity())
                );
                reqItem.setApprovedRefundAmount(lineRefund);
                itemRepository.save(reqItem);
                refundTotal = refundTotal.add(lineRefund);
            }
        }

        if (refundTotal.signum() <= 0) {
            return;
        }

        boolean allWalletPreferred = requestItems.stream()
                .filter(i -> i.getResolutionType() == ReturnResolutionType.REFUND)
                .allMatch(i -> "WALLET".equalsIgnoreCase(i.getRefundDestination()));
        String refundMode = (allWalletPreferred
                || "WALLET".equalsIgnoreCase(request.getOrder().getPaymentMethod())
                || "COD".equalsIgnoreCase(request.getOrder().getPaymentMethod()))
                ? "WALLET_ONLY"
                : "ORIGINAL_SOURCE";

        RefundAllocationResponse allocation =
                refundAllocationService.createRefundAllocation(
                        adminEmail,
                        new CreateRefundAllocationRequest(
                                request.getOrder().getId(),
                                request.getId(),
                                null,
                                refundMode,
                                "RETURN",
                                refundTotal,
                                BigDecimal.ZERO,
                                BigDecimal.ZERO,
                                BigDecimal.ZERO,
                                request.getCustomerNote(),
                                "Auto-created from return #" + request.getId(),
                                "AUTO-RETURN-" + request.getOrder().getId() + "-" + request.getId() + "-" + refundTotal.toPlainString()
                        )
                );

        if (allocation.allocationStatus() == RefundAllocationStatus.PROCESSED) {
            for (ReturnRequestItem item : requestItems) {
                if ("REFUND_PENDING".equals(item.getItemStatus())) {
                    item.setItemStatus("REFUNDED");
                    itemRepository.save(item);
                }
            }
            boolean anyPendingReplacement = requestItems.stream()
                    .anyMatch(i -> "REPLACEMENT_PENDING".equals(i.getItemStatus()));
            request.setRequestStatus(
                    anyPendingReplacement ? "REPLACEMENT_PENDING" : "COMPLETED"
            );
        } else {
            request.setRequestStatus("REFUND_PENDING");
        }
        requestRepository.save(request);
    }

    @Transactional(readOnly = true)
    public List<ReturnInspectionResponse> getInspectionHistory(
            Long requestId
    ) {
        getRequest(requestId);

        return inspectionRepository
                .findByReturnRequest_IdOrderByCreatedAtDesc(requestId)
                .stream()
                .map(this::toInspectionResponse)
                .toList();
    }

    private ReturnRequest getRequest(Long id) {
        return requestRepository.findById(id)
                .orElseThrow(() -> notFound(
                        "Return request not found"
                ));
    }

    private User getUser(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> notFound("Admin user not found"));
    }

    private ReturnRequestResponse toResponse(ReturnRequest request) {
        List<ReturnRequestItemResponse> items =
                itemRepository
                        .findByReturnRequest_IdOrderByIdAsc(
                                request.getId()
                        )
                        .stream()
                        .map(this::toItemResponse)
                        .toList();

        return new ReturnRequestResponse(
                request.getId(),
                request.getOrder().getId(),
                request.getOrder().getOrderNumber(),
                request.getUser().getId(),
                mapRequestStatus(request.getRequestStatus()),
                request.getCustomerNote(),
                request.getAdminNote(),
                request.getRequestedAt(),
                request.getApprovedAt(),
                request.getReviewedBy() == null
                        ? null : request.getReviewedBy().toString(),
                items
        );
    }

    private ReturnRequestItemResponse toItemResponse(
            ReturnRequestItem item
    ) {
        List<String> evidence =
                evidenceRepository
                        .findByReturnRequestItem_IdOrderByUploadedAtDesc(
                                item.getId()
                        )
                        .stream()
                        .map(e -> e.getFileUrl())
                        .toList();

        return new ReturnRequestItemResponse(
                item.getId(),
                item.getOrderItem().getId(),
                item.getOrderItem().getProduct() == null
                        ? null
                        : item.getOrderItem().getProduct().getId(),
                item.getOrderItem().getProductName(),
                item.getOrderItem().getVariantName(),
                item.getRequestedQuantity(),
                item.getApprovedQuantity(),
                item.getResolutionType(),
                item.getConditionAtRequest(),
                item.getReasonCode(),
                item.getCustomerDescription(),
                item.getUnitNetPaidAmount(),
                item.getApprovedRefundAmount(),
                mapItemStatus(item.getItemStatus()),
                evidence,
                item.getRefundDestination(),
                replacementItemRepository.findByReturnRequestItem_Id(item.getId()).isPresent()
        );
    }

    @Transactional
    public ReturnRequestResponse convertReplacementToRefund(
            String adminEmail,
            Long requestId,
            Long itemId,
            String note
    ) {
        ReturnRequest request = requestRepository.findById(requestId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Return request not found"
                ));

        ReturnRequestItem item = itemRepository.findByIdForUpdate(itemId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Return request item not found"
                ));

        if (!item.getReturnRequest().getId().equals(request.getId())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Item does not belong to this return request"
            );
        }

        if (item.getResolutionType() != ReturnResolutionType.REPLACEMENT) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "Only replacement items can be converted to refund"
            );
        }

        if (replacementItemRepository.findByReturnRequestItem_Id(item.getId()).isPresent()) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "A replacement order already exists for this item"
            );
        }

        int qty = item.getApprovedQuantity() != null && item.getApprovedQuantity() > 0
                ? item.getApprovedQuantity()
                : item.getRequestedQuantity();
        if (item.getApprovedQuantity() == null || item.getApprovedQuantity() <= 0) {
            item.setApprovedQuantity(qty);
        }

        BigDecimal refundAmount = item.getUnitNetPaidAmount()
                .multiply(BigDecimal.valueOf(qty));

        item.setResolutionType(ReturnResolutionType.REFUND);
        item.setApprovedRefundAmount(refundAmount);
        item.setItemStatus("REFUND_PENDING");
        if (note != null && !note.isBlank()) {
            item.setAdminNote(note.trim());
        } else if (item.getAdminNote() == null || item.getAdminNote().isBlank()) {
            item.setAdminNote("Converted to refund due to replacement stock unavailability");
        }
        itemRepository.save(item);

        if ("PAID".equalsIgnoreCase(request.getOrder().getPaymentStatus())
                && refundAmount.signum() > 0) {
            String refundMode = ("WALLET".equalsIgnoreCase(item.getRefundDestination())
                    || "WALLET".equalsIgnoreCase(request.getOrder().getPaymentMethod())
                    || "COD".equalsIgnoreCase(request.getOrder().getPaymentMethod()))
                    ? "WALLET_ONLY"
                    : "ORIGINAL_SOURCE";

            RefundAllocationResponse allocation =
                    refundAllocationService.createRefundAllocation(
                            adminEmail,
                            new CreateRefundAllocationRequest(
                                    request.getOrder().getId(),
                                    request.getId(),
                                    null,
                                    refundMode,
                                    "RETURN",
                                    refundAmount,
                                    BigDecimal.ZERO,
                                    BigDecimal.ZERO,
                                    BigDecimal.ZERO,
                                    request.getCustomerNote(),
                                    item.getAdminNote(),
                                    "CONVERT-REP-REFUND-" + item.getId()
                            )
                    );

            if (allocation.allocationStatus() == RefundAllocationStatus.PROCESSED) {
                item.setItemStatus("REFUNDED");
                itemRepository.save(item);
            }
        }

        List<ReturnRequestItem> allItems =
                itemRepository.findByReturnRequest_IdOrderByIdAsc(request.getId());
        boolean anyPending = allItems.stream()
                .anyMatch(i -> "REPLACEMENT_PENDING".equals(i.getItemStatus())
                        || "REFUND_PENDING".equals(i.getItemStatus())
                        || "REQUESTED".equals(i.getItemStatus())
                        || "UNDER_REVIEW".equals(i.getItemStatus())
                        || "APPROVED".equals(i.getItemStatus()));
        if (!anyPending) {
            request.setRequestStatus("COMPLETED");
            if (request.getCompletedAt() == null) {
                request.setCompletedAt(LocalDateTime.now());
            }
        } else if ("REFUND_PENDING".equals(item.getItemStatus())) {
            request.setRequestStatus("REFUND_PENDING");
        }
        requestRepository.save(request);

        return toResponse(request);
    }

    private ReturnInspectionResponse toInspectionResponse(
            ReturnInspection inspection
    ) {
        List<ReturnInspectionResponse.ReturnInspectionItemResponse> items =
                inspectionItemRepository
                        .findByInspection_IdOrderByIdAsc(
                                inspection.getId()
                        )
                        .stream()
                        .map(item ->
                                new ReturnInspectionResponse
                                        .ReturnInspectionItemResponse(
                                        item.getId(),
                                        item.getReturnRequestItem().getId(),
                                        item.getInspectedQuantity(),
                                        item.getAcceptedQuantity(),
                                        item.getRejectedQuantity(),
                                        item.getConditionReceived().name(),
                                        item.getDisposition(),
                                        item.getInspectionNote()
                                ))
                        .toList();

        return new ReturnInspectionResponse(
                inspection.getId(),
                inspection.getReturnRequest().getId(),
                mapInspectionStatus(inspection.getInspectionStatus()),
                inspection.getWarehouseLocation(),
                inspection.getGeneralNote(),
                inspection.getInspectedBy() == null
                        ? null : inspection.getInspectedBy().getId(),
                inspection.getInspectedAt(),
                items
        );
    }

    private com.laviab.backend.enums.ReturnRequestStatus mapRequestStatus(
            String status
    ) {
        return switch (status) {
            case "REQUESTED" -> com.laviab.backend.enums.ReturnRequestStatus.PENDING;
            case "UNDER_REVIEW" -> com.laviab.backend.enums.ReturnRequestStatus.UNDER_REVIEW;
            case "APPROVED" -> com.laviab.backend.enums.ReturnRequestStatus.APPROVED;
            case "REJECTED" -> com.laviab.backend.enums.ReturnRequestStatus.REJECTED;
            case "PICKUP_PENDING" -> com.laviab.backend.enums.ReturnRequestStatus.PICKUP_PENDING;
            case "PICKUP_SCHEDULED" -> com.laviab.backend.enums.ReturnRequestStatus.PICKUP_SCHEDULED;
            case "PICKED_UP" -> com.laviab.backend.enums.ReturnRequestStatus.PICKED_UP;
            case "RECEIVED" -> com.laviab.backend.enums.ReturnRequestStatus.RECEIVED_AT_WAREHOUSE;
            case "INSPECTION_PENDING" -> com.laviab.backend.enums.ReturnRequestStatus.INSPECTION_PENDING;
            case "INSPECTION_PASSED", "INSPECTION_PARTIALLY_PASSED" ->
                    com.laviab.backend.enums.ReturnRequestStatus.INSPECTION_COMPLETED;
            case "REFUND_PENDING" -> com.laviab.backend.enums.ReturnRequestStatus.REFUND_PENDING;
            case "REPLACEMENT_PENDING" -> com.laviab.backend.enums.ReturnRequestStatus.REPLACEMENT_PENDING;
            case "COMPLETED" -> com.laviab.backend.enums.ReturnRequestStatus.COMPLETED;
            case "CANCELLED" -> com.laviab.backend.enums.ReturnRequestStatus.CANCELLED;
            case "FAILED", "INSPECTION_FAILED" -> com.laviab.backend.enums.ReturnRequestStatus.FAILED;
            default -> com.laviab.backend.enums.ReturnRequestStatus.PENDING;
        };
    }

    private com.laviab.backend.enums.ReturnItemStatus mapItemStatus(
            String status
    ) {
        return switch (status) {
            case "APPROVED" -> com.laviab.backend.enums.ReturnItemStatus.APPROVED;
            case "REJECTED" -> com.laviab.backend.enums.ReturnItemStatus.REJECTED;
            case "PICKUP_PENDING" -> com.laviab.backend.enums.ReturnItemStatus.PICKUP_PENDING;
            case "PICKED_UP", "RECEIVED" -> com.laviab.backend.enums.ReturnItemStatus.RECEIVED;
            case "INSPECTION_PENDING" -> com.laviab.backend.enums.ReturnItemStatus.INSPECTION_PENDING;
            case "INSPECTION_PASSED", "INSPECTION_PARTIALLY_PASSED" -> com.laviab.backend.enums.ReturnItemStatus.INSPECTED;
            case "REFUND_PENDING" -> com.laviab.backend.enums.ReturnItemStatus.REFUND_PENDING;
            case "REPLACEMENT_PENDING" -> com.laviab.backend.enums.ReturnItemStatus.REPLACEMENT_PENDING;
            case "COMPLETED", "REFUNDED", "REPLACED" -> com.laviab.backend.enums.ReturnItemStatus.COMPLETED;
            case "CANCELLED" -> com.laviab.backend.enums.ReturnItemStatus.CANCELLED;
            default -> com.laviab.backend.enums.ReturnItemStatus.PENDING;
        };
    }

    private com.laviab.backend.enums.ReturnInspectionStatus mapInspectionStatus(
            String status
    ) {
        return switch (status) {
            case "PASSED", "PARTIALLY_PASSED" -> com.laviab.backend.enums.ReturnInspectionStatus.COMPLETED;
            case "FAILED" -> com.laviab.backend.enums.ReturnInspectionStatus.FAILED;
            default -> com.laviab.backend.enums.ReturnInspectionStatus.IN_PROGRESS;
        };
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
