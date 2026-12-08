
package com.laviab.backend.service.admin;

import com.laviab.backend.dto.request.CreateReplacementRequest;
import com.laviab.backend.dto.response.ReplacementResponse;
import com.laviab.backend.entity.*;
import com.laviab.backend.enums.DeliveryProviderType;
import com.laviab.backend.enums.ReplacementStatus;
import com.laviab.backend.repository.*;
import com.laviab.backend.service.customer.InventoryReservationService;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

@Service
public class ReplacementService {

    private final ReplacementItemRepository replacementRepository;
    private final ReplacementShipmentRepository shipmentRepository;
    private final ReturnPickupRepository returnPickupRepository;
    private final ReturnRequestItemRepository returnItemRepository;
    private final ReturnRequestRepository returnRequestRepository;
    private final OrderRepository orderRepository;
    private final ProductRepository productRepository;
    private final ProductVariantRepository variantRepository;
    private final UserRepository userRepository;
    private final InventoryReservationService inventoryReservationService;

    public ReplacementService(
            ReplacementItemRepository replacementRepository,
            ReplacementShipmentRepository shipmentRepository,
            ReturnPickupRepository returnPickupRepository,
            ReturnRequestItemRepository returnItemRepository,
            ReturnRequestRepository returnRequestRepository,
            OrderRepository orderRepository,
            ProductRepository productRepository,
            ProductVariantRepository variantRepository,
            UserRepository userRepository,
            InventoryReservationService inventoryReservationService
    ) {
        this.replacementRepository = replacementRepository;
        this.shipmentRepository = shipmentRepository;
        this.returnPickupRepository = returnPickupRepository;
        this.returnItemRepository = returnItemRepository;
        this.returnRequestRepository = returnRequestRepository;
        this.orderRepository = orderRepository;
        this.productRepository = productRepository;
        this.variantRepository = variantRepository;
        this.userRepository = userRepository;
        this.inventoryReservationService = inventoryReservationService;
    }

    @Transactional
    public ReplacementResponse createReplacement(
            String adminEmail,
            CreateReplacementRequest input
    ) {
        User admin = getUser(adminEmail);

        ReturnRequestItem returnItem =
                returnItemRepository.findByIdForUpdate(
                        input.returnRequestItemId()
                ).orElseThrow(() -> notFound(
                        "Return request item not found"
                ));

        if (returnItem.getResolutionType()
                != com.laviab.backend.enums.ReturnResolutionType.REPLACEMENT) {
            throw conflict(
                    "This return item was not approved for replacement"
            );
        }

        if (!"APPROVED".equals(returnItem.getItemStatus())
                && !"INSPECTION_PASSED".equals(returnItem.getItemStatus())
                && !"INSPECTION_PARTIALLY_PASSED".equals(
                        returnItem.getItemStatus())
                && !"REPLACEMENT_PENDING".equals(returnItem.getItemStatus())) {
            throw conflict(
                    "Return item must be approved or inspected before replacement"
            );
        }

        if (replacementRepository
                .findByReturnRequestItem_Id(returnItem.getId())
                .isPresent()) {
            throw conflict(
                    "A replacement already exists for this return item"
            );
        }

        if (input.replacementQuantity()
                > returnItem.getApprovedQuantity()) {
            throw badRequest(
                    "Replacement quantity exceeds approved quantity"
            );
        }

        Product product = productRepository
                .findById(input.replacementProductId())
                .orElseThrow(() -> notFound(
                        "Replacement product not found"
                ));

        if (!Boolean.TRUE.equals(product.getActive())
                || !Boolean.TRUE.equals(product.getAvailableForSale())) {
            throw conflict(
                    "Replacement product is not available for sale"
            );
        }

        ProductVariant variant = null;

        if (input.replacementVariantId() != null) {
            variant = variantRepository
                    .findById(input.replacementVariantId())
                    .orElseThrow(() -> notFound(
                            "Replacement variant not found"
                    ));

            if (!variant.getProduct().getId().equals(product.getId())) {
                throw badRequest(
                        "Replacement variant does not belong to the selected product"
                );
            }

            if (!Boolean.TRUE.equals(variant.getActive())
                    || !Boolean.TRUE.equals(
                            variant.getAvailableForSale())) {
                throw conflict(
                        "Replacement variant is not available"
                );
            }
        }

        Order originalOrder = returnItem.getReturnRequest()
                .getOrder();

        Order replacementOrder = createZeroValueOrder(
                originalOrder,
                product,
                variant,
                input.replacementQuantity()
        );

        orderRepository.save(replacementOrder);

        ReplacementItem replacement = new ReplacementItem();
        replacement.setReturnRequestItem(returnItem);
        replacement.setReplacementProduct(product);
        replacement.setReplacementVariant(variant);
        replacement.setReplacementQuantity(
                input.replacementQuantity()
        );
        replacement.setReplacementOrder(replacementOrder);
        replacement.setReplacementStatus(
                ReplacementStatus.APPROVED
        );
        replacement.setAdminNote(input.adminNote());
        replacement.setApprovedBy(admin);
        replacement.setApprovedAt(LocalDateTime.now());

        ReplacementItem saved =
                replacementRepository.save(replacement);

        /*
         * This uses the existing inventory reservation system.
         * If stock cannot be reserved, the transaction rolls back.
         */
        inventoryReservationService.reserveOrderInventory(
                replacementOrder.getId(),
                false
        );

        saved.setReplacementStatus(
                ReplacementStatus.STOCK_RESERVED
        );

        saved.setReplacementStatus(
                ReplacementStatus.ORDER_CREATED
        );

        ReplacementItem finalSaved = replacementRepository.save(saved);

        ReplacementShipment shipment = new ReplacementShipment();
        shipment.setReplacementOrder(replacementOrder);
        shipment.setReturnRequest(returnItem.getReturnRequest());
        returnPickupRepository
                .findByReturnRequest_IdOrderByCreatedAtDesc(
                        returnItem.getReturnRequest().getId()
                )
                .stream()
                .findFirst()
                .ifPresent(shipment::setReturnPickup);
        shipment.setProviderType(DeliveryProviderType.INTERNAL);
        shipment.setShipmentStatus("CREATED");
        shipmentRepository.save(shipment);

        return toResponse(finalSaved);
    }

    @Transactional
    public ReplacementResponse updateShipmentStatus(
            String adminEmail,
            Long replacementItemId,
            String shipmentStatus,
            String providerType,
            String providerName,
            String trackingNumber,
            String shippingAwb,
            String failureReason
    ) {
        getUser(adminEmail);

        ReplacementItem replacement =
                replacementRepository.findByIdForUpdate(replacementItemId)
                        .orElseThrow(() -> notFound(
                                "Replacement not found"
                        ));

        if (replacement.getReplacementStatus()
                == ReplacementStatus.CANCELLED) {
            throw conflict(
                    "Cannot update shipment for a cancelled replacement"
            );
        }

        Order childOrder = replacement.getReplacementOrder();
        if (childOrder == null) {
            throw conflict("Replacement has no linked order");
        }

        String normalized = shipmentStatus == null
                ? ""
                : shipmentStatus.trim().toUpperCase(Locale.ROOT);

        if (!List.of(
                "CREATED", "READY_FOR_PICKUP", "PICKED_UP",
                "IN_TRANSIT", "OUT_FOR_DELIVERY", "DELIVERED",
                "FAILED", "RTO_REQUESTED", "RTO_RECEIVED"
        ).contains(normalized)) {
            throw badRequest(
                    "Invalid replacement shipment status: " + shipmentStatus
            );
        }

        ReplacementShipment shipment = shipmentRepository
                .findByReplacementOrder_Id(childOrder.getId())
                .orElseGet(() -> {
                    ReplacementShipment created = new ReplacementShipment();
                    created.setReplacementOrder(childOrder);
                    created.setReturnRequest(
                            replacement.getReturnRequestItem()
                                    .getReturnRequest()
                    );
                    created.setProviderType(DeliveryProviderType.INTERNAL);
                    return created;
                });

        if (providerType != null && !providerType.isBlank()) {
            try {
                shipment.setProviderType(
                        DeliveryProviderType.valueOf(
                                providerType.trim().toUpperCase(Locale.ROOT)
                        )
                );
            } catch (IllegalArgumentException ex) {
                throw badRequest("Invalid delivery provider type");
            }
        }
        if (providerName != null && !providerName.isBlank()) {
            shipment.setProviderName(providerName.trim());
        }
        if (trackingNumber != null && !trackingNumber.isBlank()) {
            shipment.setTrackingNumber(trackingNumber.trim());
        }
        if (shippingAwb != null && !shippingAwb.isBlank()) {
            shipment.setShippingAwb(shippingAwb.trim());
        }

        LocalDateTime now = LocalDateTime.now();
        shipment.setShipmentStatus(normalized);

        switch (normalized) {
            case "READY_FOR_PICKUP" -> {
                childOrder.setFulfilmentStatus("PACKED");
                childOrder.setOrderStatus("PROCESSING");
            }
            case "PICKED_UP", "IN_TRANSIT", "OUT_FOR_DELIVERY" -> {
                if (shipment.getDispatchedAt() == null) {
                    shipment.setDispatchedAt(now);
                }
                replacement.setReplacementStatus(ReplacementStatus.DISPATCHED);
                childOrder.setFulfilmentStatus(normalized);
                childOrder.setOrderStatus(
                        "OUT_FOR_DELIVERY".equals(normalized)
                                ? "OUT_FOR_DELIVERY"
                                : "SHIPPED"
                );
                if (childOrder.getShippedAt() == null) {
                    childOrder.setShippedAt(now);
                }
            }
            case "DELIVERED" -> {
                if (shipment.getDispatchedAt() == null) {
                    shipment.setDispatchedAt(now);
                }
                shipment.setDeliveredAt(now);
                replacement.setReplacementStatus(ReplacementStatus.DELIVERED);
                childOrder.setFulfilmentStatus("DELIVERED");
                childOrder.setOrderStatus("DELIVERED");
                childOrder.setDeliveredAt(now);

                ReturnRequestItem returnItem =
                        replacement.getReturnRequestItem();
                returnItem.setItemStatus("REPLACED");
                returnItemRepository.save(returnItem);
            }
            case "FAILED", "RTO_REQUESTED", "RTO_RECEIVED" -> {
                shipment.setFailedAt(now);
                shipment.setFailureReason(failureReason);
                replacement.setReplacementStatus(ReplacementStatus.FAILED);
                childOrder.setFulfilmentStatus(
                        "FAILED".equals(normalized) ? "DELIVERY_FAILED" : normalized
                );
            }
            default -> {
                // CREATED: keep ORDER_CREATED
            }
        }

        shipmentRepository.save(shipment);
        orderRepository.save(childOrder);

        return toResponse(replacementRepository.save(replacement));
    }

    @Transactional(readOnly = true)
    public List<ReplacementResponse> getReplacementRequests(
            String status,
            String orderNumber
    ) {
        List<ReplacementItem> replacements;

        if (status == null || status.isBlank()) {
            replacements = replacementRepository.findAll();
        } else {
            ReplacementStatus parsed;

            try {
                parsed = ReplacementStatus.valueOf(
                        status.toUpperCase(Locale.ROOT)
                );
            } catch (IllegalArgumentException ex) {
                throw badRequest("Invalid replacement status");
            }

            replacements = replacementRepository
                    .findByReplacementStatusOrderByCreatedAtAsc(parsed);
        }

        return replacements.stream()
                .sorted(java.util.Comparator
                        .comparing(ReplacementItem::getCreatedAt, java.util.Comparator.nullsLast(java.util.Comparator.reverseOrder()))
                        .thenComparing(ReplacementItem::getId, java.util.Comparator.reverseOrder()))
                .filter(item -> orderNumber == null
                        || orderNumber.isBlank()
                        || item.getReturnRequestItem()
                                .getReturnRequest()
                                .getOrder()
                                .getOrderNumber()
                                .equalsIgnoreCase(orderNumber))
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public ReplacementResponse getReplacement(Long replacementItemId) {
        return toResponse(getReplacementEntity(replacementItemId));
    }

    @Transactional(readOnly = true)
    public List<ReplacementResponse> getOrderReplacements(
            String orderNumber
    ) {
        Order order = orderRepository.findByOrderNumber(orderNumber)
                .orElseThrow(() -> notFound("Order not found"));

        return returnRequestRepository
                .findByOrder_IdOrderByCreatedAtDesc(order.getId())
                .stream()
                .flatMap(request ->
                        returnItemRepository
                                .findByReturnRequest_IdOrderByIdAsc(
                                        request.getId()
                                )
                                .stream()
                )
                .map(item ->
                        replacementRepository
                                .findByReturnRequestItem_Id(item.getId())
                                .orElse(null)
                )
                .filter(java.util.Objects::nonNull)
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public ReplacementResponse cancelReplacement(
            String adminEmail,
            Long replacementItemId,
            String reason
    ) {
        getUser(adminEmail);

        ReplacementItem replacement =
                replacementRepository.findByIdForUpdate(
                        replacementItemId
                ).orElseThrow(() -> notFound(
                        "Replacement not found"
                ));

        if (replacement.getReplacementStatus()
                == ReplacementStatus.DISPATCHED
                || replacement.getReplacementStatus()
                == ReplacementStatus.DELIVERED) {
            throw conflict(
                    "A dispatched or delivered replacement cannot be cancelled here"
            );
        }

        if (replacement.getReplacementStatus()
                == ReplacementStatus.CANCELLED) {
            return toResponse(replacement);
        }

        Order childOrder = replacement.getReplacementOrder();

        if (childOrder != null) {
            String fulfilment = childOrder.getFulfilmentStatus();

            if (fulfilment != null
                    && !List.of("NOT_STARTED", "PACKING_STARTED")
                    .contains(fulfilment.toUpperCase(Locale.ROOT))) {
                throw conflict(
                        "Replacement can no longer be cancelled at this fulfilment stage"
                );
            }

            inventoryReservationService
                    .restockOrderForCancellation(childOrder.getId());

            childOrder.setOrderStatus("CANCELLED");
            childOrder.setFulfilmentStatus("CANCELLED");
            childOrder.setCancelledAt(LocalDateTime.now());

            if (reason != null && !reason.isBlank()) {
                childOrder.setCancellationReason(reason);
            }

            orderRepository.save(childOrder);
        }

        replacement.setReplacementStatus(
                ReplacementStatus.CANCELLED
        );

        if (reason != null && !reason.isBlank()) {
            replacement.setAdminNote(reason);
        }

        return toResponse(
                replacementRepository.save(replacement)
        );
    }

    private Order createZeroValueOrder(
            Order original,
            Product product,
            ProductVariant variant,
            Integer quantity
    ) {
        Order child = new Order();

        child.setOrderNumber(generateReplacementOrderNumber());
        child.setUser(original.getUser());
        child.setAddress(original.getAddress());

        child.setOrderType("REPLACEMENT");
        child.setParentOrder(original);

        child.setOrderStatus("PLACED");
        child.setFulfilmentStatus("NOT_STARTED");

        child.setPaymentMethod("REPLACEMENT");
        child.setPaymentStatus("NOT_REQUIRED");
        child.setPaymentInstrument(null);

        child.setCurrency(original.getCurrency());

        child.setMrpTotal(BigDecimal.ZERO);
        child.setProductDiscountAmount(BigDecimal.ZERO);
        child.setSubtotal(BigDecimal.ZERO);
        child.setCouponDiscountAmount(BigDecimal.ZERO);
        child.setShippingCharge(BigDecimal.ZERO);
        child.setFreeShipping(true);

        child.setTaxInclusive(true);
        child.setTaxableAmount(BigDecimal.ZERO);
        child.setCgstAmount(BigDecimal.ZERO);
        child.setSgstAmount(BigDecimal.ZERO);
        child.setIgstAmount(BigDecimal.ZERO);
        child.setTaxAmount(BigDecimal.ZERO);
        child.setTotalAmount(BigDecimal.ZERO);

        child.setWalletAmountUsed(BigDecimal.ZERO);
        child.setRazorpayAmount(BigDecimal.ZERO);
        child.setCodAmount(BigDecimal.ZERO);

        child.setShippingName(original.getShippingName());
        child.setShippingPhone(original.getShippingPhone());
        child.setShippingEmail(original.getShippingEmail());
        child.setShippingAddressLine1(
                original.getShippingAddressLine1()
        );
        child.setShippingAddressLine2(
                original.getShippingAddressLine2()
        );
        child.setShippingLandmark(original.getShippingLandmark());
        child.setShippingCity(original.getShippingCity());
        child.setShippingState(original.getShippingState());
        child.setShippingPostalCode(
                original.getShippingPostalCode()
        );
        child.setShippingCountry(original.getShippingCountry());

        child.setCustomerNote(
                "Replacement for order " + original.getOrderNumber()
        );

        child.setPlacedAt(LocalDateTime.now());

        OrderItem item = new OrderItem();
        item.setProduct(product);
        item.setPriceSource(
                variant == null
                        ? OrderItem.PriceSource.GLOBAL_PRODUCT
                        : OrderItem.PriceSource.VARIANT
        );

        item.setProductName(product.getName());
        item.setProductSku(
                variant == null
                        ? product.getSku()
                        : variant.getSku()
        );

        item.setVariantName(
                variant == null ? null : variant.getVariantName()
        );
        item.setVariantSku(
                variant == null ? null : variant.getSku()
        );
        item.setVariantId(
                variant == null ? null : variant.getId()
        );

        item.setHsnCode(product.getHsnCode());
        item.setQuantity(quantity);

        /*
         * The replacement order has zero payable value.
         * Stock reservation still uses the actual product and quantity.
         */
        item.setMrp(BigDecimal.ZERO);
        item.setUnitPrice(BigDecimal.ZERO);
        item.setProductDiscountAmount(BigDecimal.ZERO);
        item.setCouponDiscountAmount(BigDecimal.ZERO);
        item.setLineSubtotal(BigDecimal.ZERO);
        item.setTaxableAmount(BigDecimal.ZERO);
        item.setCgstAmount(BigDecimal.ZERO);
        item.setSgstAmount(BigDecimal.ZERO);
        item.setIgstAmount(BigDecimal.ZERO);
        item.setTaxAmount(BigDecimal.ZERO);
        item.setLineTotal(BigDecimal.ZERO);
        item.setReturnable(false);
        item.setReturnWindowDays(0);

        child.addItem(item);

        return child;
    }

    private String generateReplacementOrderNumber() {
        String number;

        do {
            number = "REP-" + UUID.randomUUID()
                    .toString()
                    .replace("-", "")
                    .substring(0, 18)
                    .toUpperCase(Locale.ROOT);
        } while (orderRepository.existsByOrderNumber(number));

        return number;
    }

    private ReplacementItem getReplacementEntity(Long id) {
        return replacementRepository.findById(id)
                .orElseThrow(() -> notFound(
                        "Replacement not found"
                ));
    }

    private User getUser(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> notFound("Admin user not found"));
    }

    private ReplacementResponse toResponse(
            ReplacementItem replacement
    ) {
        ReturnRequestItem returnItem =
                replacement.getReturnRequestItem();

        Order originalOrder =
                returnItem.getReturnRequest().getOrder();

        Order replacementOrder =
                replacement.getReplacementOrder();

        return new ReplacementResponse(
                replacement.getId(),
                returnItem.getId(),
                originalOrder.getId(),
                replacementOrder == null
                        ? null : replacementOrder.getId(),
                replacementOrder == null
                        ? null : replacementOrder.getOrderNumber(),
                replacement.getReplacementProduct().getId(),
                replacement.getReplacementProduct().getName(),
                replacement.getReplacementVariant() == null
                        ? null
                        : replacement.getReplacementVariant().getId(),
                replacement.getReplacementVariant() == null
                        ? null
                        : replacement.getReplacementVariant()
                                .getVariantName(),
                replacement.getReplacementQuantity(),
                replacement.getReplacementStatus(),
                replacement.getAdminNote(),
                replacement.getCreatedAt(),
                replacement.getUpdatedAt()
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
