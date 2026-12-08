
package com.laviab.backend.service.chatbot.tools;

import com.laviab.backend.entity.Order;
import com.laviab.backend.entity.OrderItem;
import com.laviab.backend.entity.User;
import com.laviab.backend.repository.OrderRepository;
import com.laviab.backend.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;

@Service
@Transactional(readOnly = true)
public class OrderToolService {

    private static final int RECENT_ORDER_LIMIT = 5;

    private final UserRepository userRepository;
    private final OrderRepository orderRepository;

    public OrderToolService(
            UserRepository userRepository,
            OrderRepository orderRepository
    ) {
        this.userRepository = userRepository;
        this.orderRepository = orderRepository;
    }

    /**
     * Looks up one order belonging to the authenticated customer.
     */
    public OrderDetails getOrder(
            String authenticatedEmail,
            String orderNumber
    ) {
        User user = findAuthenticatedUser(authenticatedEmail);

        if (orderNumber == null || orderNumber.isBlank()) {
            throw new IllegalArgumentException(
                    "Order number is required."
            );
        }

        Order order = orderRepository
                .findWithItemsByOrderNumberAndUserId(
                        orderNumber.trim(),
                        user.getId()
                )
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Order not found."
                ));

        return toOrderDetails(order);
    }

    /**
     * Returns the customer's most recent orders.
     * The result is always scoped to the authenticated user.
     */
    public List<OrderDetails> getRecentOrders(
            String authenticatedEmail
    ) {
        User user = findAuthenticatedUser(authenticatedEmail);

        return orderRepository
                .findByUserIdOrderByCreatedAtDesc(user.getId())
                .stream()
                .limit(RECENT_ORDER_LIMIT)
                .map(this::toOrderDetails)
                .toList();
    }

    /**
     * Produces a limited text context for the chatbot.
     * No address, phone, email, payment IDs or private credentials
     * are included.
     */
    public String buildOrderContext(
            String authenticatedEmail,
            String orderNumber
    ) {
        if (orderNumber != null && !orderNumber.isBlank()) {
            OrderDetails order = getOrder(
                    authenticatedEmail,
                    orderNumber
            );

            return formatOrder(order);
        }

        List<OrderDetails> orders =
                getRecentOrders(authenticatedEmail);

        if (orders.isEmpty()) {
            return "The authenticated customer has no orders.";
        }

        if (orders.size() == 1) {
            return formatOrder(orders.get(0));
        }

        StringBuilder context = new StringBuilder();

        context.append("The customer's recent orders:\n");

        for (OrderDetails order : orders) {
            context.append("\n")
                    .append(formatOrderSummary(order))
                    .append("\n");
        }

        context.append(
                "\nAsk the customer which order they mean "
                        + "if they want details about a specific order."
        );

        return context.toString();
    }

    private User findAuthenticatedUser(String email) {
        if (email == null || email.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Authenticated customer identity is required."
            );
        }

        String normalizedEmail =
                email.trim().toLowerCase(Locale.ROOT);

        return userRepository.findByEmail(normalizedEmail)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "Authenticated customer account was not found."
                ));
    }

    private OrderDetails toOrderDetails(Order order) {
        List<OrderItemDetails> items =
                order.getItems() == null
                        ? List.of()
                        : order.getItems().stream()
                                .map(this::toOrderItemDetails)
                                .toList();

        return new OrderDetails(
                order.getId(),
                order.getOrderNumber(),
                order.getOrderStatus(),
                order.getPaymentStatus(),
                order.getPaymentMethod(),
                order.getCurrency(),
                order.getTotalAmount(),
                order.getPlacedAt(),
                order.getPaidAt(),
                order.getShippedAt(),
                order.getDeliveredAt(),
                order.getCancelledAt(),
                order.getCancellationReason(),
                items
        );
    }

    private OrderItemDetails toOrderItemDetails(OrderItem item) {
        return new OrderItemDetails(
                item.getProductName(),
                item.getVariantName(),
                item.getSizeLabel(),
                item.getQuantity(),
                item.getUnitPrice(),
                item.getLineTotal()
        );
    }

    private String formatOrder(OrderDetails order) {
        StringBuilder context = new StringBuilder();

        context.append("Order number: ")
                .append(order.orderNumber())
                .append("\nOrder status: ")
                .append(order.orderStatus())
                .append("\nPayment status: ")
                .append(order.paymentStatus())
                .append("\nPayment method: ")
                .append(order.paymentMethod())
                .append("\nOrder total: ")
                .append(order.currency())
                .append(" ")
                .append(order.totalAmount())
                .append("\nPlaced at: ")
                .append(order.placedAt());

        append(context, "Paid at", order.paidAt());
        append(context, "Shipped at", order.shippedAt());
        append(context, "Delivered at", order.deliveredAt());
        append(context, "Cancelled at", order.cancelledAt());
        append(context, "Cancellation reason", order.cancellationReason());

        if (!order.items().isEmpty()) {
            context.append("\nItems:");

            for (OrderItemDetails item : order.items()) {
                context.append("\n- ")
                        .append(item.productName());

                if (item.variantName() != null
                        && !item.variantName().isBlank()) {
                    context.append(" (")
                            .append(item.variantName())
                            .append(")");
                }

                if (item.sizeLabel() != null
                        && !item.sizeLabel().isBlank()) {
                    context.append(" - ")
                            .append(item.sizeLabel());
                }

                context.append(", quantity: ")
                        .append(item.quantity())
                        .append(", line total: ")
                        .append(order.currency())
                        .append(" ")
                        .append(item.lineTotal());
            }
        }

        return context.toString();
    }

    private String formatOrderSummary(OrderDetails order) {
        return "Order " + order.orderNumber()
                + " | Status: " + order.orderStatus()
                + " | Payment: " + order.paymentStatus()
                + " | Total: " + order.currency()
                + " " + order.totalAmount()
                + " | Placed: " + order.placedAt();
    }

    private void append(
            StringBuilder context,
            String label,
            Object value
    ) {
        if (value != null) {
            context.append("\n")
                    .append(label)
                    .append(": ")
                    .append(value);
        }
    }

    public record OrderDetails(
            Long id,
            String orderNumber,
            String orderStatus,
            String paymentStatus,
            String paymentMethod,
            String currency,
            BigDecimal totalAmount,
            LocalDateTime placedAt,
            LocalDateTime paidAt,
            LocalDateTime shippedAt,
            LocalDateTime deliveredAt,
            LocalDateTime cancelledAt,
            String cancellationReason,
            List<OrderItemDetails> items
    ) {
        public OrderDetails {
            items = items == null ? List.of() : List.copyOf(items);
        }
    }

    public record OrderItemDetails(
            String productName,
            String variantName,
            String sizeLabel,
            Integer quantity,
            BigDecimal unitPrice,
            BigDecimal lineTotal
    ) {
    }
}
