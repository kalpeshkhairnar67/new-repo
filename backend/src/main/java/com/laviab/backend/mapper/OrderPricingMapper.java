package com.laviab.backend.mapper;

import com.laviab.backend.dto.response.OrderItemResponse;
import com.laviab.backend.dto.response.OrderPricingResponse;
import com.laviab.backend.dto.response.OrderResponse;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.List;

@Component
public class OrderPricingMapper {

    public OrderPricingResponse toPricingResponse(
            OrderResponse order,
            BigDecimal walletBalance
    ) {
        if (order == null) {
            return null;
        }

        OrderPricingResponse response = new OrderPricingResponse();

        response.setMrpTotal(value(order.getMrpTotal()));
        response.setProductDiscountAmount(
                value(order.getProductDiscountAmount())
        );
        response.setSubtotal(value(order.getSubtotal()));

        response.setCouponCode(order.getCouponCode());
        response.setCouponDiscountAmount(
                value(order.getCouponDiscountAmount())
        );

        response.setShippingCharge(value(order.getShippingCharge()));
        response.setFreeShipping(Boolean.TRUE.equals(order.getFreeShipping()));

        response.setTaxInclusive(order.getTaxInclusive());
        response.setTaxableAmount(value(order.getTaxableAmount()));
        response.setCgstAmount(value(order.getCgstAmount()));
        response.setSgstAmount(value(order.getSgstAmount()));
        response.setIgstAmount(value(order.getIgstAmount()));
        response.setTaxAmount(value(order.getTaxAmount()));

        response.setTotalAmount(value(order.getTotalAmount()));

        response.setWalletBalance(value(walletBalance));
        response.setWalletAmountUsed(value(order.getWalletAmountUsed()));

        response.setRemainingAmount(
                value(order.getTotalAmount())
                        .subtract(value(order.getWalletAmountUsed()))
                        .max(BigDecimal.ZERO)
        );

        response.setPaymentMethod(order.getPaymentMethod());

        List<OrderPricingResponse.ItemPricing> items =
                order.getItems() == null
                        ? List.of()
                        : order.getItems().stream()
                                .map(this::toItemPricing)
                                .toList();

        response.setItems(items);

        return response;
    }

    private OrderPricingResponse.ItemPricing toItemPricing(
            OrderItemResponse item
    ) {
        OrderPricingResponse.ItemPricing response =
                new OrderPricingResponse.ItemPricing();

        response.setProductId(item.getProductId());
        response.setVariantId(item.getVariantId());
        response.setProductName(item.getProductName());
        response.setVariantName(item.getVariantName());
        response.setQuantity(item.getQuantity());

        response.setMrp(value(item.getMrp()));
        response.setUnitPrice(value(item.getUnitPrice()));

        response.setProductDiscountAmount(
                value(item.getProductDiscountAmount())
        );
        response.setCouponDiscountAmount(
                value(item.getCouponDiscountAmount())
        );

        response.setLineSubtotal(value(item.getLineSubtotal()));
        response.setLineTotal(value(item.getLineTotal()));

        return response;
    }

    private BigDecimal value(BigDecimal amount) {
        return amount == null ? BigDecimal.ZERO : amount;
    }
}