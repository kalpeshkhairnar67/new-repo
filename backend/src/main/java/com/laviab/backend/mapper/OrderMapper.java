package com.laviab.backend.mapper;

import com.laviab.backend.dto.response.OrderItemResponse;
import com.laviab.backend.dto.response.OrderResponse;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.sql.Timestamp;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@Component
public class OrderMapper {

    public OrderResponse toResponse(
            Map<String, Object> row,
            List<Map<String, Object>> itemRows
    ) {
        if (row == null) {
            return null;
        }

        OrderResponse response = new OrderResponse();

        response.setId(longValue(row, "id"));
        response.setOrderNumber(stringValue(row, "order_number"));
        response.setUserId(longValue(row, "user_id"));
        response.setAddressId(longValue(row, "address_id"));

        response.setOrderStatus(stringValue(row, "order_status"));
        response.setPaymentMethod(stringValue(row, "payment_method"));
        response.setPaymentStatus(stringValue(row, "payment_status"));
        response.setPaymentInstrument(stringValue(row, "payment_instrument"));
        response.setCurrency(stringValue(row, "currency"));

        response.setMrpTotal(decimalValue(row, "mrp_total"));
        response.setProductDiscountAmount(decimalValue(row, "product_discount_amount"));
        response.setSubtotal(decimalValue(row, "subtotal"));

        response.setPromotionId(longValue(row, "promotion_id"));
        response.setCouponCode(stringValue(row, "coupon_code"));
        response.setCouponDiscountAmount(decimalValue(row, "coupon_discount_amount"));

        response.setShippingCharge(decimalValue(row, "shipping_charge"));
        response.setFreeShipping(booleanValue(row, "is_free_shipping"));

        response.setTaxInclusive(booleanValue(row, "tax_inclusive"));
        response.setTaxableAmount(decimalValue(row, "taxable_amount"));
        response.setCgstAmount(decimalValue(row, "cgst_amount"));
        response.setSgstAmount(decimalValue(row, "sgst_amount"));
        response.setIgstAmount(decimalValue(row, "igst_amount"));
        response.setTaxAmount(decimalValue(row, "tax_amount"));

        response.setTotalAmount(decimalValue(row, "total_amount"));
        response.setWalletAmountUsed(decimalValue(row, "wallet_amount_used"));
        response.setRazorpayAmount(decimalValue(row, "razorpay_amount"));
        response.setCodAmount(decimalValue(row, "cod_amount"));

        response.setRazorpayOrderId(stringValue(row, "razorpay_order_id"));
        response.setRazorpayPaymentId(stringValue(row, "razorpay_payment_id"));

        response.setShippingName(stringValue(row, "shipping_name"));
        response.setShippingPhone(stringValue(row, "shipping_phone"));
        response.setShippingEmail(stringValue(row, "shipping_email"));
        response.setShippingAddressLine1(stringValue(row, "shipping_address_line1"));
        response.setShippingAddressLine2(stringValue(row, "shipping_address_line2"));
        response.setShippingLandmark(stringValue(row, "shipping_landmark"));
        response.setShippingCity(stringValue(row, "shipping_city"));
        response.setShippingState(stringValue(row, "shipping_state"));
        response.setShippingPostalCode(stringValue(row, "shipping_postal_code"));
        response.setShippingCountry(stringValue(row, "shipping_country"));

        response.setCustomerNote(stringValue(row, "customer_note"));
        response.setCancellationReason(stringValue(row, "cancellation_reason"));

        response.setPlacedAt(dateTimeValue(row, "placed_at"));
        response.setPaidAt(dateTimeValue(row, "paid_at"));
        response.setShippedAt(dateTimeValue(row, "shipped_at"));
        response.setDeliveredAt(dateTimeValue(row, "delivered_at"));
        response.setCancelledAt(dateTimeValue(row, "cancelled_at"));
        response.setCreatedAt(dateTimeValue(row, "created_at"));
        response.setUpdatedAt(dateTimeValue(row, "updated_at"));

        response.setItems(
                itemRows == null
                        ? List.of()
                        : itemRows.stream()
                                .map(this::toItemResponse)
                                .toList()
        );

        return response;
    }

    public OrderItemResponse toItemResponse(Map<String, Object> row) {
        if (row == null) {
            return null;
        }

        OrderItemResponse response = new OrderItemResponse();

        response.setId(longValue(row, "id"));
        response.setProductId(longValue(row, "product_id"));
        response.setVariantId(longValue(row, "variant_id"));

        response.setPriceSource(stringValue(row, "price_source"));

        response.setProductName(stringValue(row, "product_name"));
        response.setProductSku(stringValue(row, "product_sku"));
        response.setVariantName(stringValue(row, "variant_name"));
        response.setVariantSku(stringValue(row, "variant_sku"));
        response.setSizeLabel(stringValue(row, "size_label"));
        response.setHsnCode(stringValue(row, "hsn_code"));

        response.setQuantity(integerValue(row, "quantity"));

        response.setMrp(decimalValue(row, "mrp"));
        response.setUnitPrice(decimalValue(row, "unit_price"));

        response.setProductDiscountAmount(
                decimalValue(row, "product_discount_amount")
        );
        response.setCouponDiscountAmount(
                decimalValue(row, "coupon_discount_amount")
        );
        response.setLineSubtotal(decimalValue(row, "line_subtotal"));

        response.setTaxableAmount(decimalValue(row, "taxable_amount"));
        response.setCgstAmount(decimalValue(row, "cgst_amount"));
        response.setSgstAmount(decimalValue(row, "sgst_amount"));
        response.setIgstAmount(decimalValue(row, "igst_amount"));
        response.setTaxAmount(decimalValue(row, "tax_amount"));

        response.setLineTotal(decimalValue(row, "line_total"));

        response.setReturnable(booleanValue(row, "is_returnable"));
        response.setReturnWindowDays(
                integerValue(row, "return_window_days")
        );

        response.setCreatedAt(dateTimeValue(row, "created_at"));

        return response;
    }

    private String stringValue(Map<String, Object> row, String key) {
        Object value = row.get(key);
        return value == null ? null : value.toString();
    }

    private Long longValue(Map<String, Object> row, String key) {
        Object value = row.get(key);
        return value == null ? null : ((Number) value).longValue();
    }

    private Integer integerValue(Map<String, Object> row, String key) {
        Object value = row.get(key);
        return value == null ? null : ((Number) value).intValue();
    }

    private BigDecimal decimalValue(Map<String, Object> row, String key) {
        Object value = row.get(key);

        if (value == null) {
            return BigDecimal.ZERO;
        }

        if (value instanceof BigDecimal decimal) {
            return decimal;
        }

        return new BigDecimal(value.toString());
    }

    private Boolean booleanValue(Map<String, Object> row, String key) {
        Object value = row.get(key);

        if (value == null) {
            return false;
        }

        if (value instanceof Boolean booleanValue) {
            return booleanValue;
        }

        return Boolean.parseBoolean(value.toString());
    }

    private LocalDateTime dateTimeValue(
            Map<String, Object> row,
            String key
    ) {
        Object value = row.get(key);

        if (value == null) {
            return null;
        }

        if (value instanceof LocalDateTime dateTime) {
            return dateTime;
        }

        if (value instanceof Timestamp timestamp) {
            return timestamp.toLocalDateTime();
        }

        throw new IllegalArgumentException(
                "Unsupported date value for column: " + key
        );
    }
}