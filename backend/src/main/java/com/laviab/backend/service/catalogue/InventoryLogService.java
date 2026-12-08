package com.laviab.backend.service.catalogue;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Map;

@Service
public class InventoryLogService {

    private final JdbcTemplate jdbcTemplate;

    public InventoryLogService(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public void logStockChange(
            Long productId,
            Long variantId,
            Long orderId,
            int changeQuantity,
            int stockBefore,
            int stockAfter,
            String actionType,
            String reason
    ) {
        jdbcTemplate.update(
                """
                INSERT INTO product_inventory_logs
                    (product_id, variant_id, order_id, change_quantity, stock_before, stock_after, action_type, reason)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                """,
                productId,
                variantId,
                orderId,
                changeQuantity,
                stockBefore,
                stockAfter,
                actionType,
                reason
        );
    }

    public List<Map<String, Object>> getLogsForProduct(Long productId) {
        return jdbcTemplate.queryForList(
                """
                SELECT 
                    l.id,
                    l.product_id,
                    l.variant_id,
                    l.order_id,
                    l.change_quantity,
                    l.stock_before,
                    l.stock_after,
                    l.action_type,
                    l.reason,
                    l.created_at,
                    p.name AS product_name,
                    pv.sku AS variant_sku
                FROM product_inventory_logs l
                INNER JOIN products p ON p.id = l.product_id
                LEFT JOIN product_variants pv ON pv.id = l.variant_id
                WHERE l.product_id = ?
                ORDER BY l.id DESC
                LIMIT 100
                """,
                productId
        );
    }

    public List<Map<String, Object>> getRecentLogs() {
        return jdbcTemplate.queryForList(
                """
                SELECT 
                    l.id,
                    l.product_id,
                    l.variant_id,
                    l.order_id,
                    l.change_quantity,
                    l.stock_before,
                    l.stock_after,
                    l.action_type,
                    l.reason,
                    l.created_at,
                    p.name AS product_name,
                    pv.sku AS variant_sku
                FROM product_inventory_logs l
                INNER JOIN products p ON p.id = l.product_id
                LEFT JOIN product_variants pv ON pv.id = l.variant_id
                ORDER BY l.id DESC
                LIMIT 100
                """
        );
    }

    public Map<String, Object> getLogsPaged(
            Long productId,
            String q,
            int page,
            int size
    ) {
        int safePage = Math.max(0, page);
        int safeSize = Math.min(Math.max(1, size), 100);
        int offset = safePage * safeSize;
        String query = (q == null || q.isBlank()) ? null : "%" + q.trim().toLowerCase() + "%";

        StringBuilder where = new StringBuilder(" WHERE 1=1 ");
        java.util.List<Object> params = new java.util.ArrayList<>();
        if (productId != null) {
            where.append(" AND l.product_id = ? ");
            params.add(productId);
        }
        if (query != null) {
            where.append(" AND (LOWER(p.name) LIKE ? OR LOWER(COALESCE(pv.sku, '')) LIKE ? OR LOWER(COALESCE(l.action_type, '')) LIKE ? OR LOWER(COALESCE(l.reason, '')) LIKE ? OR CAST(l.product_id AS CHAR) LIKE ?) ");
            params.add(query);
            params.add(query);
            params.add(query);
            params.add(query);
            params.add(query);
        }

        String countSql = "SELECT COUNT(*) FROM product_inventory_logs l INNER JOIN products p ON p.id = l.product_id LEFT JOIN product_variants pv ON pv.id = l.variant_id " + where;
        Long total = jdbcTemplate.queryForObject(countSql, Long.class, params.toArray());
        long totalElements = total == null ? 0L : total;
        int totalPages = (int) Math.max(1, Math.ceil((double) totalElements / safeSize));

        java.util.List<Object> dataParams = new java.util.ArrayList<>(params);
        dataParams.add(safeSize);
        dataParams.add(offset);

        String dataSql = """
                SELECT
                    l.id,
                    l.product_id,
                    l.variant_id,
                    l.order_id,
                    l.change_quantity,
                    l.stock_before,
                    l.stock_after,
                    l.action_type,
                    l.reason,
                    l.created_at,
                    p.name AS product_name,
                    pv.sku AS variant_sku
                FROM product_inventory_logs l
                INNER JOIN products p ON p.id = l.product_id
                LEFT JOIN product_variants pv ON pv.id = l.variant_id
                """ + where + " ORDER BY l.id DESC LIMIT ? OFFSET ?";

        List<Map<String, Object>> content = jdbcTemplate.queryForList(dataSql, dataParams.toArray());
        return Map.of(
                "content", content,
                "totalElements", totalElements,
                "totalPages", totalPages,
                "number", safePage,
                "size", safeSize
        );
    }
}
