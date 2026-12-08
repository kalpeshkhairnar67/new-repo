
package com.laviab.backend.service.customer;

import com.laviab.backend.dto.response.OrderItemResponse;
import com.laviab.backend.dto.response.OrderResponse;
import com.laviab.backend.entity.Order;
import com.laviab.backend.entity.OrderItem;
import com.laviab.backend.entity.ProductImage;
import com.laviab.backend.repository.OrderRepository;
import com.laviab.backend.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Locale;

@Service
@Transactional(readOnly = true)
public class OrderQueryService {

    private final UserRepository userRepository;
    private final OrderRepository orderRepository;

    public OrderQueryService(
            UserRepository userRepository,
            OrderRepository orderRepository
    ) {
        this.userRepository = userRepository;
        this.orderRepository = orderRepository;
    }

    public List<OrderResponse> getMyOrders(String email) {
        Long userId = findUserId(email);

        return orderRepository.findByUserIdOrderByCreatedAtDesc(userId)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    public org.springframework.data.domain.Page<OrderResponse> getMyOrders(String email, org.springframework.data.domain.Pageable pageable) {
        Long userId = findUserId(email);

        return orderRepository.findByUserIdOrderByCreatedAtDesc(userId, pageable)
                .map(this::toResponse);
    }

    public OrderResponse getMyOrder(
            String email,
            String orderNumber
    ) {
        Long userId = findUserId(email);

        Order order = orderRepository
                .findWithItemsByOrderNumberAndUserId(orderNumber, userId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Order not found"
                ));

        return toResponse(order);
    }

    public OrderResponse toResponse(Order order) {
        if (order == null) {
            return null;
        }

        OrderResponse response = new OrderResponse();

        response.setId(order.getId());
        response.setOrderNumber(order.getOrderNumber());
        response.setUserId(order.getUser() == null
                ? null : order.getUser().getId());
        response.setAddressId(order.getAddress() == null
                ? null : order.getAddress().getId());

        response.setOrderStatus(order.getOrderStatus());
        response.setPaymentMethod(order.getPaymentMethod());
        response.setPaymentStatus(order.getPaymentStatus());
        response.setPaymentInstrument(order.getPaymentInstrument());
        response.setCurrency(order.getCurrency());

        response.setMrpTotal(order.getMrpTotal());
        response.setProductDiscountAmount(order.getProductDiscountAmount());
        response.setSubtotal(order.getSubtotal());

        response.setPromotionId(order.getPromotion() == null
                ? null : order.getPromotion().getId());
        response.setCouponCode(order.getCouponCode());
        response.setCouponDiscountAmount(order.getCouponDiscountAmount());

        response.setShippingCharge(order.getShippingCharge());
        response.setFreeShipping(order.getFreeShipping());

        response.setTaxInclusive(order.getTaxInclusive());
        response.setTaxableAmount(order.getTaxableAmount());
        response.setCgstAmount(order.getCgstAmount());
        response.setSgstAmount(order.getSgstAmount());
        response.setIgstAmount(order.getIgstAmount());
        response.setTaxAmount(order.getTaxAmount());

        response.setTotalAmount(order.getTotalAmount());
        response.setWalletAmountUsed(order.getWalletAmountUsed());
        response.setRazorpayAmount(order.getRazorpayAmount());
        response.setCodAmount(order.getCodAmount());

        response.setRazorpayOrderId(order.getRazorpayOrderId());
        response.setRazorpayPaymentId(order.getRazorpayPaymentId());

        response.setShippingName(order.getShippingName());
        response.setShippingPhone(order.getShippingPhone());
        response.setShippingEmail(order.getShippingEmail());
        response.setShippingAddressLine1(order.getShippingAddressLine1());
        response.setShippingAddressLine2(order.getShippingAddressLine2());
        response.setShippingLandmark(order.getShippingLandmark());
        response.setShippingCity(order.getShippingCity());
        response.setShippingState(order.getShippingState());
        response.setShippingPostalCode(order.getShippingPostalCode());
        response.setShippingCountry(order.getShippingCountry());

        response.setBuyerGstin(order.getBuyerGstin());
        response.setCustomerNote(order.getCustomerNote());
        response.setCancellationReason(order.getCancellationReason());

        response.setFulfilmentStatus(order.getFulfilmentStatus());
        response.setPlacedAt(order.getPlacedAt());
        response.setPaidAt(order.getPaidAt());
        response.setShippedAt(order.getShippedAt());
        response.setDeliveredAt(order.getDeliveredAt());
        response.setCancelledAt(order.getCancelledAt());
        response.setCreatedAt(order.getCreatedAt());
        response.setUpdatedAt(order.getUpdatedAt());

        response.setItems(
                order.getItems() == null
                        ? List.of()
                        : order.getItems().stream()
                                .map(this::toItemResponse)
                                .toList()
        );

        return response;
    }

    private OrderItemResponse toItemResponse(OrderItem item) {
        OrderItemResponse response = new OrderItemResponse();

        response.setId(item.getId());
        response.setProductId(item.getProduct() == null
                ? null : item.getProduct().getId());
        response.setVariantId(item.getVariantId());

        response.setPriceSource(item.getPriceSource() == null
                ? null : item.getPriceSource().name());

        response.setProductName(item.getProductName());
        response.setProductSku(item.getProductSku());
        response.setImageUrl(resolveItemImageUrl(item));
        response.setVariantName(item.getVariantName());
        response.setVariantSku(item.getVariantSku());
        response.setSizeLabel(item.getSizeLabel());
        response.setHsnCode(item.getHsnCode());

        response.setQuantity(item.getQuantity());
        response.setMrp(item.getMrp());
        response.setUnitPrice(item.getUnitPrice());

        response.setProductDiscountAmount(item.getProductDiscountAmount());
        response.setCouponDiscountAmount(item.getCouponDiscountAmount());
        response.setLineSubtotal(item.getLineSubtotal());

        response.setTaxableAmount(item.getTaxableAmount());
        response.setCgstAmount(item.getCgstAmount());
        response.setSgstAmount(item.getSgstAmount());
        response.setIgstAmount(item.getIgstAmount());
        response.setTaxAmount(item.getTaxAmount());

        response.setLineTotal(item.getLineTotal());
        boolean isReplacementOrder =
                "REPLACEMENT".equalsIgnoreCase(item.getOrder().getOrderType())
                        || "REPLACEMENT".equalsIgnoreCase(item.getOrder().getPaymentMethod());

        response.setReturnable(
                !isReplacementOrder
                        && (item.getProduct() != null && item.getProduct().getReturnable() != null
                                ? item.getProduct().getReturnable()
                                : Boolean.TRUE.equals(item.getReturnable()))
        );
        response.setReturnWindowDays(
                isReplacementOrder
                        ? 0
                        : (item.getProduct() != null && item.getProduct().getReturnWindowDays() != null
                                ? item.getProduct().getReturnWindowDays()
                                : item.getReturnWindowDays())
        );
        response.setReplaceable(
                !isReplacementOrder
                        && item.getProduct() != null
                        && Boolean.TRUE.equals(item.getProduct().getReplaceable())
        );
        response.setReplacementWindowDays(
                isReplacementOrder
                        ? 0
                        : (item.getProduct() != null ? item.getProduct().getReplacementWindowDays() : null)
        );
        response.setAvailableStock(resolveAvailableStock(item));
        response.setCreatedAt(item.getCreatedAt());

        return response;
    }

    private Integer resolveAvailableStock(OrderItem item) {
        if (item.getProduct() == null) {
            return null;
        }
        if (item.getVariantId() != null && item.getProduct().getVariants() != null) {
            return item.getProduct().getVariants().stream()
                    .filter(v -> item.getVariantId().equals(v.getId()))
                    .map(com.laviab.backend.entity.ProductVariant::getStockQuantity)
                    .findFirst()
                    .orElse(item.getProduct().getStockQuantity());
        }
        return item.getProduct().getStockQuantity();
    }

    private String resolveItemImageUrl(OrderItem item) {
        if (item.getProduct() == null || item.getProduct().getImages() == null || item.getProduct().getImages().isEmpty()) {
            return null;
        }
        List<ProductImage> images = item.getProduct().getImages();
        Long variantId = item.getVariantId();
        if (variantId != null) {
            for (ProductImage img : images) {
                if (img.getVariant() != null && variantId.equals(img.getVariant().getId()) && img.getImageUrl() != null && !img.getImageUrl().isBlank()) {
                    return img.getImageUrl();
                }
            }
        }
        for (ProductImage img : images) {
            if ("MAIN".equalsIgnoreCase(img.getImageType()) && img.getImageUrl() != null && !img.getImageUrl().isBlank()) {
                return img.getImageUrl();
            }
        }
        for (ProductImage img : images) {
            if (img.getImageUrl() != null && !img.getImageUrl().isBlank()) {
                return img.getImageUrl();
            }
        }
        return null;
    }

    private Long findUserId(String email) {
        return userRepository.findByEmail(
                email.trim().toLowerCase(Locale.ROOT)
        ).orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND,
                "User not found"
        )).getId();
    }
}
