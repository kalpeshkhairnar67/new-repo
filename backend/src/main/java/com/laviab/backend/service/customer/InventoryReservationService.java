
package com.laviab.backend.service.customer;

import com.laviab.backend.service.catalogue.InventoryLogService;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class InventoryReservationService {
    public static final String EXPIRED_RAZORPAY_CANCELLATION_REASON =
            "Razorpay payment window expired after 15 minutes";

    private final JdbcTemplate jdbcTemplate;
    private final PromotionRedemptionService promotionRedemptionService;
    private final WalletOrderReservationService walletOrderReservationService;
    private final InventoryLogService inventoryLogService;

    public InventoryReservationService(
            JdbcTemplate jdbcTemplate,
            PromotionRedemptionService promotionRedemptionService,
            WalletOrderReservationService walletOrderReservationService,
            InventoryLogService inventoryLogService
    ) {
        this.jdbcTemplate = jdbcTemplate;
        this.promotionRedemptionService = promotionRedemptionService;
        this.walletOrderReservationService = walletOrderReservationService;
        this.inventoryLogService = inventoryLogService;
    }

    @Transactional
    public void reserveOrderInventory(
            Long orderId,
            boolean pendingRazorpayPayment
    ) {
        if (orderId == null) {
            throw new IllegalArgumentException("Order ID is required");
        }

        List<OrderItemRow> items = jdbcTemplate.query(
                """
                SELECT id, product_id, variant_id, quantity
                FROM order_items
                WHERE order_id = ?
                ORDER BY product_id, COALESCE(variant_id, 0), id
                """,
                (rs, rowNum) -> new OrderItemRow(
                        rs.getLong("id"),
                        rs.getLong("product_id"),
                        (Long) rs.getObject("variant_id"),
                        rs.getInt("quantity")
                ),
                orderId
        );

        if (items.isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Cannot reserve stock for an order without items"
            );
        }

        Integer existingCount = jdbcTemplate.queryForObject(
                """
                SELECT COUNT(*)
                FROM order_inventory_reservations
                WHERE order_id = ?
                """,
                Integer.class,
                orderId
        );

        if (existingCount != null && existingCount > 0) {
            if (existingCount == items.size()) {
                return;
            }

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Inventory reservation is incomplete for this order"
            );
        }

        String status = pendingRazorpayPayment
                ? "HELD"
                : "COMMITTED";

        for (OrderItemRow item : items) {
            reserveStock(orderId, item);

            jdbcTemplate.update(
                    """
                    INSERT INTO order_inventory_reservations (
                        order_id,
                        order_item_id,
                        product_id,
                        variant_id,
                        quantity,
                        reservation_status,
                        expires_at,
                        created_at,
                        committed_at
                    )
                    VALUES (
                        ?, ?, ?, ?, ?, ?,
                        CASE
                            WHEN ? = 'HELD'
                            THEN DATE_ADD(
                                CURRENT_TIMESTAMP(6),
                                INTERVAL 15 MINUTE
                            )
                            ELSE NULL
                        END,
                        CURRENT_TIMESTAMP(6),
                        CASE
                            WHEN ? = 'COMMITTED'
                            THEN CURRENT_TIMESTAMP(6)
                            ELSE NULL
                        END
                    )
                    """,
                    orderId,
                    item.orderItemId,
                    item.productId,
                    item.variantId,
                    item.quantity,
                    status,
                    status,
                    status
            );
        }
    }

    private void reserveStock(Long orderId, OrderItemRow item) {
        int updated;
        Integer stockBefore;

        if (item.variantId == null) {
            stockBefore = jdbcTemplate.queryForObject(
                    "SELECT stock_quantity FROM products WHERE id = ?",
                    Integer.class,
                    item.productId
            );
            updated = jdbcTemplate.update(
                    """
                    UPDATE products
                    SET stock_quantity = stock_quantity - ?
                    WHERE id = ?
                      AND has_variants = FALSE
                      AND is_active = TRUE
                      AND available_for_sale = TRUE
                      AND stock_quantity >= ?
                    """,
                    item.quantity,
                    item.productId,
                    item.quantity
            );
            if (updated == 1 && stockBefore != null) {
                inventoryLogService.logStockChange(
                        item.productId,
                        null,
                        orderId,
                        -item.quantity,
                        stockBefore,
                        stockBefore - item.quantity,
                        "ORDER_RESERVED",
                        "Customer checkout order #" + orderId
                );
            }
        } else {
            stockBefore = jdbcTemplate.queryForObject(
                    "SELECT stock_quantity FROM product_variants WHERE id = ?",
                    Integer.class,
                    item.variantId
            );
            updated = jdbcTemplate.update(
                    """
                    UPDATE product_variants pv
                    INNER JOIN products p ON p.id = pv.product_id
                    SET pv.stock_quantity = pv.stock_quantity - ?
                    WHERE pv.id = ?
                      AND pv.product_id = ?
                      AND pv.stock_quantity >= ?
                      AND pv.is_active = TRUE
                      AND pv.available_for_sale = TRUE
                      AND p.has_variants = TRUE
                      AND p.is_active = TRUE
                      AND p.available_for_sale = TRUE
                    """,
                    item.quantity,
                    item.variantId,
                    item.productId,
                    item.quantity
            );
            if (updated == 1 && stockBefore != null) {
                inventoryLogService.logStockChange(
                        item.productId,
                        item.variantId,
                        orderId,
                        -item.quantity,
                        stockBefore,
                        stockBefore - item.quantity,
                        "ORDER_RESERVED",
                        "Customer checkout order #" + orderId
                );
            }
        }

        if (updated != 1) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "One or more products are out of stock. Please refresh your cart."
            );
        }
    }

    @Transactional
    public boolean commitOrderReservations(Long orderId) {
        List<ReservationRow> reservations =
                findOrderReservationsForUpdate(orderId);

        if (reservations.isEmpty()) {
            return false;
        }

        for (ReservationRow reservation : reservations) {
            if ("COMMITTED".equals(reservation.status)) {
                continue;
            }

            if (!"HELD".equals(reservation.status)) {
                return false;
            }

            if (!reservation.notExpired) {
                return false;
            }
        }

        for (ReservationRow reservation : reservations) {
            if ("COMMITTED".equals(reservation.status)) {
                continue;
            }
            int updated = jdbcTemplate.update(
                    """
                    UPDATE order_inventory_reservations
                    SET reservation_status = 'COMMITTED',
                        committed_at = CURRENT_TIMESTAMP(6),
                        expires_at = NULL
                    WHERE id = ?
                      AND reservation_status = 'HELD'
                    """,
                    reservation.id
            );

            if (updated != 1) {
                throw new IllegalStateException(
                        "Unable to commit inventory reservation " +
                                reservation.id
                );
            }
        }

        return true;
    }

    @Transactional(readOnly = true)
    public void assertActiveRazorpayReservation(Long orderId) {
        Integer itemCount = jdbcTemplate.queryForObject(
                """
                SELECT COUNT(*)
                FROM order_items
                WHERE order_id = ?
                """,
                Integer.class,
                orderId
        );

        Integer invalidReservationCount = jdbcTemplate.queryForObject(
                """
                SELECT COUNT(*)
                FROM order_items oi
                LEFT JOIN order_inventory_reservations r
                    ON r.order_item_id = oi.id
                WHERE oi.order_id = ?
                  AND (
                      r.id IS NULL
                      OR r.reservation_status <> 'HELD'
                      OR r.expires_at IS NULL
                      OR r.expires_at <= CURRENT_TIMESTAMP(6)
                  )
                """,
                Integer.class,
                orderId
        );

        if (itemCount == null || itemCount == 0 ||
                invalidReservationCount == null ||
                invalidReservationCount > 0) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "The inventory reservation for this order has expired or is no longer active"
            );
        }
    }

    @Transactional
    public void releaseOrderReservations(Long orderId) {
        List<ReservationRow> reservations =
                findOrderReservationsForUpdate(orderId);

        for (ReservationRow reservation : reservations) {
            if (!"HELD".equals(reservation.status)) {
                continue;
            }

            restock(reservation);

            jdbcTemplate.update(
                    """
                    UPDATE order_inventory_reservations
                    SET reservation_status = 'RELEASED',
                        released_at = CURRENT_TIMESTAMP(6),
                        expires_at = NULL
                    WHERE id = ?
                      AND reservation_status = 'HELD'
                    """,
                    reservation.id
            );
        }
    }

    @Transactional
    public int releaseExpiredReservations() {
        List<Long> expiredOrderIds = jdbcTemplate.query(
                """
                SELECT order_id
                FROM order_inventory_reservations
                WHERE reservation_status = 'HELD'
                  AND expires_at <= CURRENT_TIMESTAMP(6)
                GROUP BY order_id
                ORDER BY MIN(expires_at), order_id
                LIMIT 200
                """,
                (rs, rowNum) -> rs.getLong("order_id")
        );

        int releasedCount = 0;
        for (Long orderId : expiredOrderIds) {
            releasedCount += releaseExpiredReservationsForOrder(orderId);
        }

        return releasedCount;
    }

    private int releaseExpiredReservationsForOrder(Long orderId) {
        List<Long> lockedOrders = jdbcTemplate.query(
                """
                SELECT id
                FROM orders
                WHERE id = ?
                FOR UPDATE
                """,
                (rs, rowNum) -> rs.getLong("id"),
                orderId
        );

        if (lockedOrders.isEmpty()) {
            return 0;
        }

        List<ReservationRow> expiredReservations = jdbcTemplate.query(
                """
                SELECT
                    id,
                    order_id,
                    product_id,
                    variant_id,
                    quantity,
                    reservation_status,
                    expires_at
                FROM order_inventory_reservations
                WHERE order_id = ?
                  AND reservation_status = 'HELD'
                  AND expires_at <= CURRENT_TIMESTAMP(6)
                ORDER BY id
                FOR UPDATE
                """,
                (rs, rowNum) -> new ReservationRow(
                        rs.getLong("id"),
                        rs.getLong("order_id"),
                        rs.getLong("product_id"),
                        (Long) rs.getObject("variant_id"),
                        rs.getInt("quantity"),
                        rs.getString("reservation_status"),
                        rs.getTimestamp("expires_at") == null
                                ? null
                                : rs.getTimestamp("expires_at").toLocalDateTime(),
                        false
                ),
                orderId
        );

        int releasedCount = 0;
        for (ReservationRow reservation : expiredReservations) {
            int updated = jdbcTemplate.update(
                    """
                    UPDATE order_inventory_reservations
                    SET reservation_status = 'RELEASED',
                        released_at = CURRENT_TIMESTAMP(6),
                        expires_at = NULL
                    WHERE id = ?
                      AND reservation_status = 'HELD'
                      AND expires_at <= CURRENT_TIMESTAMP(6)
                    """,
                    reservation.id
            );

            if (updated == 1) {
                restock(reservation);
                releasedCount++;
            }
        }

        if (releasedCount > 0 &&
                cancelExpiredOrderIfNoHoldsRemain(orderId) == 1) {
            promotionRedemptionService.releaseForOrder(orderId);
            walletOrderReservationService.releaseForOrder(orderId);
        }

        return releasedCount;
    }

    private int cancelExpiredOrderIfNoHoldsRemain(Long orderId) {
        return jdbcTemplate.update(
                """
                UPDATE orders o
                SET o.order_status = 'CANCELLED',
                    o.payment_status = 'FAILED',
                    o.cancellation_reason = ?,
                    o.cancelled_at = CURRENT_TIMESTAMP(6)
                WHERE o.id = ?
                  AND o.payment_method = 'RAZORPAY'
                  AND o.payment_status = 'PENDING'
                  AND o.order_status NOT IN (
                      'CANCELLED',
                      'SHIPPED',
                      'OUT_FOR_DELIVERY',
                      'DELIVERED'
                  )
                  AND NOT EXISTS (
                      SELECT 1
                      FROM order_inventory_reservations r
                      WHERE r.order_id = o.id
                        AND r.reservation_status = 'HELD'
                  )
                """,
                EXPIRED_RAZORPAY_CANCELLATION_REASON,
                orderId
        );
    }

    private void restock(ReservationRow reservation) {
        int updated;
        Integer stockBefore;

        if (reservation.variantId == null) {
            stockBefore = jdbcTemplate.queryForObject(
                    "SELECT stock_quantity FROM products WHERE id = ?",
                    Integer.class,
                    reservation.productId
            );
            updated = jdbcTemplate.update(
                    """
                    UPDATE products
                    SET stock_quantity = stock_quantity + ?
                    WHERE id = ?
                      AND has_variants = FALSE
                    """,
                    reservation.quantity,
                    reservation.productId
            );
            if (updated == 1 && stockBefore != null) {
                inventoryLogService.logStockChange(
                        reservation.productId,
                        null,
                        reservation.orderId,
                        reservation.quantity,
                        stockBefore,
                        stockBefore + reservation.quantity,
                        "RESERVATION_RELEASED",
                        "Cancelled or expired payment release"
                );
            }
        } else {
            stockBefore = jdbcTemplate.queryForObject(
                    "SELECT stock_quantity FROM product_variants WHERE id = ?",
                    Integer.class,
                    reservation.variantId
            );
            updated = jdbcTemplate.update(
                    """
                    UPDATE product_variants
                    SET stock_quantity = stock_quantity + ?
                    WHERE id = ?
                      AND product_id = ?
                    """,
                    reservation.quantity,
                    reservation.variantId,
                    reservation.productId
            );
            if (updated == 1 && stockBefore != null) {
                inventoryLogService.logStockChange(
                        reservation.productId,
                        reservation.variantId,
                        reservation.orderId,
                        reservation.quantity,
                        stockBefore,
                        stockBefore + reservation.quantity,
                        "RESERVATION_RELEASED",
                        "Cancelled or expired payment release"
                );
            }
        }

        if (updated != 1) {
            throw new IllegalStateException(
                    "Unable to restore stock for inventory reservation "
                            + reservation.id
            );
        }
    }

    private List<ReservationRow> findOrderReservationsForUpdate(
            Long orderId
    ) {
        return jdbcTemplate.query(
                """
                SELECT
                    id,
                    order_id,
                    product_id,
                    variant_id,
                    quantity,
                    reservation_status,
                    expires_at,
                    CASE
                        WHEN expires_at > CURRENT_TIMESTAMP(6) THEN TRUE
                        ELSE FALSE
                    END AS not_expired
                FROM order_inventory_reservations
                WHERE order_id = ?
                ORDER BY id
                FOR UPDATE
                """,
                (rs, rowNum) -> new ReservationRow(
                        rs.getLong("id"),
                        rs.getLong("order_id"),
                        rs.getLong("product_id"),
                        (Long) rs.getObject("variant_id"),
                        rs.getInt("quantity"),
                        rs.getString("reservation_status"),
                        rs.getTimestamp("expires_at") == null
                                ? null
                                : rs.getTimestamp("expires_at").toLocalDateTime(),
                        rs.getBoolean("not_expired")
                ),
                orderId
        );
    }

    private static class OrderItemRow {
        private final Long orderItemId;
        private final Long productId;
        private final Long variantId;
        private final Integer quantity;

        private OrderItemRow(
                Long orderItemId,
                Long productId,
                Long variantId,
                Integer quantity
        ) {
            this.orderItemId = orderItemId;
            this.productId = productId;
            this.variantId = variantId;
            this.quantity = quantity;
        }
    }

    private static class ReservationRow {
        private final Long id;
        private final Long orderId;
        private final Long productId;
        private final Long variantId;
        private final Integer quantity;
        private final String status;
        // private final LocalDateTime expiresAt;
        private final boolean notExpired;

        private ReservationRow(
                Long id,
                Long orderId,
                Long productId,
                Long variantId,
                Integer quantity,
                String status,
                LocalDateTime expiresAt,
                boolean notExpired
        ) {
            this.id = id;
            this.orderId = orderId;
            this.productId = productId;
            this.variantId = variantId;
            this.quantity = quantity;
            this.status = status;
            // this.expiresAt = expiresAt;
            this.notExpired = notExpired;
        }

        private ReservationRow(
                Long id,
                Long orderId,
                Long productId,
                Long variantId,
                Integer quantity,
                String status,
                LocalDateTime expiresAt
        ) {
            this(
                    id,
                    orderId,
                    productId,
                    variantId,
                    quantity,
                    status,
                    expiresAt,
                    false
            );
        }
    }

    @Transactional
    public void restockOrderForCancellation(Long orderId) {
        List<ReservationRow> reservations =
                findOrderReservationsForUpdate(orderId);

        for (ReservationRow reservation : reservations) {
            if (!"HELD".equals(reservation.status) &&
                    !"COMMITTED".equals(reservation.status)) {
                continue;
            }

            restock(reservation);

            String nextStatus = "HELD".equals(reservation.status)
                    ? "RELEASED"
                    : "RESTOCKED";

            jdbcTemplate.update(
                    """
                    UPDATE order_inventory_reservations
                    SET reservation_status = ?,
                        released_at = CASE
                            WHEN ? = 'RELEASED'
                            THEN CURRENT_TIMESTAMP(6)
                            ELSE released_at
                        END,
                        restocked_at = CASE
                            WHEN ? = 'RESTOCKED'
                            THEN CURRENT_TIMESTAMP(6)
                            ELSE restocked_at
                        END,
                        expires_at = NULL
                    WHERE id = ?
                    """,
                    nextStatus,
                    nextStatus,
                    nextStatus,
                    reservation.id
            );
        }
    }
}
