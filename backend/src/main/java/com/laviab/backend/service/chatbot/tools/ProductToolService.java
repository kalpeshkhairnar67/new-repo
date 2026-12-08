
package com.laviab.backend.service.chatbot.tools;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

@Service
public class ProductToolService {

    private final JdbcTemplate jdbcTemplate;

    public ProductToolService(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    /**
     * Searches active products by name, description, about or slug.
     * Returns current pricing and availability from MySQL.
     */
    @Transactional(readOnly = true)
    public List<ProductDetails> searchProducts(
            String searchTerm,
            String role
    ) {
        validateRole(role);

        if (searchTerm == null || searchTerm.isBlank()) {
            throw new IllegalArgumentException(
                    "Product search term is required."
            );
        }

        String term = searchTerm.trim().toLowerCase();
        String pattern = "%" + term + "%";

        String sql = """
                SELECT
                    p.id,
                    p.name,
                    p.slug,
                    p.description,
                    p.about,
                    p.suitable_for,
                    p.ingredients,
                    p.how_to_use,
                    p.precautions,
                    p.storage_instructions,
                    p.selling_price,
                    p.mrp,
                    p.stock_quantity,
                    p.has_variants,
                    p.available_for_sale,
                    p.customer_min_order_quantity,
                    p.customer_max_order_quantity,
                    p.merchant_min_order_quantity,
                    p.merchant_max_order_quantity
                FROM products p
                WHERE p.is_active = TRUE
                  AND (
                    LOWER(p.name) LIKE ?
                    OR LOWER(p.slug) LIKE ?
                    OR LOWER(p.description) LIKE ?
                    OR LOWER(COALESCE(p.about, '')) LIKE ?
                    OR LOWER(COALESCE(p.ingredients, '')) LIKE ?
                    OR LOWER(COALESCE(p.suitable_for, '')) LIKE ?
                    OR LOWER(COALESCE(p.how_to_use, '')) LIKE ?
                    OR LOWER(COALESCE(p.precautions, '')) LIKE ?
                    OR EXISTS (SELECT 1 FROM product_features pf WHERE pf.product_id = p.id AND LOWER(pf.feature_text) LIKE ?)
                    OR EXISTS (SELECT 1 FROM product_specifications ps WHERE ps.product_id = p.id AND (LOWER(ps.specification_name) LIKE ? OR LOWER(ps.specification_value) LIKE ?))
                  )
                ORDER BY
                    CASE
                        WHEN LOWER(p.name) = ? THEN 0
                        WHEN LOWER(p.name) LIKE ? THEN 1
                        ELSE 2
                    END,
                    p.id DESC
                LIMIT 10
                """;

        return jdbcTemplate.query(
                sql,
                (rs, rowNum) -> {
                    Long productId = rs.getLong("id");

                    List<ProductVariantDetails> variants =
                            getActiveVariants(productId, role);

                    boolean hasVariants =
                            rs.getBoolean("has_variants");

                    boolean availableForSale =
                            rs.getBoolean("available_for_sale");

                    boolean available;

                    if (hasVariants) {
                        available = variants.stream()
                                .anyMatch(ProductVariantDetails::available);
                    } else {
                        available = availableForSale
                                && rs.getInt("stock_quantity") > 0;
                    }

                    Integer minimumOrderQuantity =
                            "MERCHANT".equalsIgnoreCase(role)
                                    ? rs.getInt("merchant_min_order_quantity")
                                    : rs.getInt("customer_min_order_quantity");

                    Integer maximumOrderQuantity =
                            "MERCHANT".equalsIgnoreCase(role)
                                    ? nullableInteger(
                                            rs.getObject(
                                                    "merchant_max_order_quantity"
                                            )
                                    )
                                    : rs.getInt("customer_max_order_quantity");

                    return new ProductDetails(
                            productId,
                            rs.getString("name"),
                            rs.getString("slug"),
                            rs.getString("description"),
                            rs.getString("about"),
                            rs.getString("suitable_for"),
                            rs.getString("ingredients"),
                            rs.getString("how_to_use"),
                            rs.getString("precautions"),
                            rs.getString("storage_instructions"),
                            getEffectiveProductPrice(productId, rs.getBigDecimal("selling_price")),
                            rs.getBigDecimal("mrp"),
                            available,
                            hasVariants,
                            minimumOrderQuantity,
                            maximumOrderQuantity,
                            variants
                    );
                },
                pattern, pattern, pattern, pattern, pattern, pattern, pattern, pattern, pattern, pattern, pattern,
                term,
                pattern
        );
    }

    private BigDecimal getEffectiveProductPrice(Long productId, BigDecimal basePrice) {
        if (basePrice == null) return null;
        List<Map<String, Object>> offers = jdbcTemplate.queryForList("""
                SELECT discount_type, discount_value FROM product_offers
                WHERE product_id = ? AND variant_id IS NULL AND is_active = TRUE
                  AND (start_at IS NULL OR start_at <= CURRENT_TIMESTAMP)
                  AND (end_at IS NULL OR end_at >= CURRENT_TIMESTAMP)
                ORDER BY id DESC LIMIT 1
                """, productId);
        if (offers.isEmpty()) return basePrice;
        Map<String, Object> offer = offers.get(0);
        BigDecimal value = new BigDecimal(String.valueOf(offer.get("discount_value")));
        BigDecimal discount = "PERCENTAGE".equalsIgnoreCase(String.valueOf(offer.get("discount_type")))
                ? basePrice.multiply(value).divide(BigDecimal.valueOf(100), 2, java.math.RoundingMode.HALF_UP)
                : value;
        return basePrice.subtract(discount.max(BigDecimal.ZERO)).max(BigDecimal.ZERO)
                .setScale(2, java.math.RoundingMode.HALF_UP);
    }

    /** Returns the currently purchasable catalogue for catalogue-list questions. */
    @Transactional(readOnly = true)
    public List<ProductDetails> listAvailableProducts(String role) {
        validateRole(role);

        String sql = """
                SELECT p.id
                FROM products p
                WHERE p.is_active = TRUE
                  AND p.available_for_sale = TRUE
                  AND (
                    (p.has_variants = FALSE AND p.stock_quantity > 0)
                    OR (p.has_variants = TRUE AND EXISTS (
                        SELECT 1 FROM product_variants v
                        WHERE v.product_id = p.id
                          AND v.is_active = TRUE
                          AND v.available_for_sale = TRUE
                          AND v.stock_quantity > 0
                    ))
                  )
                ORDER BY p.name ASC, p.id ASC
                LIMIT 100
                """;

        return jdbcTemplate.queryForList(sql, Long.class).stream()
                .map(id -> getProductById(id, role))
                .toList();
    }

    /**
     * Retrieves one active product using its database ID.
     */
    @Transactional(readOnly = true)
    public ProductDetails getProductById(
            Long productId,
            String role
    ) {
        validateRole(role);

        if (productId == null) {
            throw new IllegalArgumentException(
                    "Product ID is required."
            );
        }

        List<ProductDetails> results = searchById(productId, role);

        if (results.isEmpty()) {
            throw new IllegalArgumentException(
                    "Product not found or is inactive."
            );
        }

        return results.get(0);
    }

    private List<ProductDetails> searchById(
            Long productId,
            String role
    ) {
        String sql = """
                SELECT
                    p.id,
                    p.name,
                    p.slug,
                    p.description,
                    p.about,
                    p.suitable_for,
                    p.ingredients,
                    p.how_to_use,
                    p.precautions,
                    p.storage_instructions,
                    p.selling_price,
                    p.mrp,
                    p.stock_quantity,
                    p.has_variants,
                    p.available_for_sale,
                    p.customer_min_order_quantity,
                    p.customer_max_order_quantity,
                    p.merchant_min_order_quantity,
                    p.merchant_max_order_quantity
                FROM products p
                WHERE p.id = ?
                  AND p.is_active = TRUE
                """;

        return jdbcTemplate.query(
                sql,
                (rs, rowNum) -> {
                    boolean hasVariants =
                            rs.getBoolean("has_variants");

                    List<ProductVariantDetails> variants =
                            getActiveVariants(productId, role);

                    boolean available = hasVariants
                            ? variants.stream()
                                    .anyMatch(ProductVariantDetails::available)
                            : rs.getBoolean("available_for_sale")
                                    && rs.getInt("stock_quantity") > 0;

                    Integer minimumOrderQuantity =
                            "MERCHANT".equalsIgnoreCase(role)
                                    ? rs.getInt("merchant_min_order_quantity")
                                    : rs.getInt("customer_min_order_quantity");

                    Integer maximumOrderQuantity =
                            "MERCHANT".equalsIgnoreCase(role)
                                    ? nullableInteger(
                                            rs.getObject(
                                                    "merchant_max_order_quantity"
                                            )
                                    )
                                    : rs.getInt("customer_max_order_quantity");

                    return new ProductDetails(
                            rs.getLong("id"),
                            rs.getString("name"),
                            rs.getString("slug"),
                            rs.getString("description"),
                            rs.getString("about"),
                            rs.getString("suitable_for"),
                            rs.getString("ingredients"),
                            rs.getString("how_to_use"),
                            rs.getString("precautions"),
                            rs.getString("storage_instructions"),
                            getEffectiveProductPrice(productId, rs.getBigDecimal("selling_price")),
                            rs.getBigDecimal("mrp"),
                            available,
                            hasVariants,
                            minimumOrderQuantity,
                            maximumOrderQuantity,
                            variants
                    );
                },
                productId
        );
    }

    private List<ProductVariantDetails> getActiveVariants(
            Long productId,
            String role
    ) {
        String sql = """
                SELECT
                    id,
                    variant_name,
                    sku,
                    net_quantity,
                    quantity_unit,
                    v.selling_price,
                    mrp,
                    stock_quantity,
                    is_default,
                    available_for_sale,
                    customer_min_order_quantity,
                    customer_max_order_quantity,
                    merchant_min_order_quantity,
                    merchant_max_order_quantity
                FROM product_variants v
                WHERE v.product_id = ?
                  AND v.is_active = TRUE
                ORDER BY v.is_default DESC, v.id ASC
                """;

        return jdbcTemplate.query(
                sql,
                (rs, rowNum) -> {
                    boolean available =
                            rs.getBoolean("available_for_sale")
                                    && rs.getInt("stock_quantity") > 0;

                    Integer minimumOrderQuantity =
                            "MERCHANT".equalsIgnoreCase(role)
                                    ? rs.getInt("merchant_min_order_quantity")
                                    : rs.getInt("customer_min_order_quantity");

                    Integer maximumOrderQuantity =
                            "MERCHANT".equalsIgnoreCase(role)
                                    ? nullableInteger(
                                            rs.getObject(
                                                    "merchant_max_order_quantity"
                                            )
                                    )
                                    : rs.getInt("customer_max_order_quantity");

                    BigDecimal effectivePrice = getEffectiveSellingPrice(
                            productId,
                            rs.getLong("id"),
                            rs.getBigDecimal("selling_price")
                    );

                    return new ProductVariantDetails(
                            rs.getLong("id"),
                            rs.getString("variant_name"),
                            rs.getString("sku"),
                            rs.getBigDecimal("net_quantity"),
                            rs.getString("quantity_unit"),
                            effectivePrice,
                            rs.getBigDecimal("mrp"),
                            available,
                            rs.getBoolean("is_default"),
                            minimumOrderQuantity,
                            maximumOrderQuantity
                    );
                },
                productId
        );
    }

    private BigDecimal getEffectiveSellingPrice(
            Long productId,
            Long variantId,
            BigDecimal basePrice
    ) {
        if (basePrice == null) return null;

        List<Map<String, Object>> offers = jdbcTemplate.queryForList("""
                SELECT discount_type, discount_value
                FROM product_offers
                WHERE product_id = ?
                  AND (variant_id = ? OR variant_id IS NULL)
                  AND is_active = TRUE
                  AND (start_at IS NULL OR start_at <= CURRENT_TIMESTAMP)
                  AND (end_at IS NULL OR end_at >= CURRENT_TIMESTAMP)
                ORDER BY CASE WHEN variant_id IS NULL THEN 1 ELSE 0 END, id DESC
                LIMIT 1
                """, productId, variantId);

        if (offers.isEmpty()) return basePrice;

        Map<String, Object> offer = offers.get(0);
        BigDecimal value = new BigDecimal(String.valueOf(offer.get("discount_value")));
        BigDecimal discount = "PERCENTAGE".equalsIgnoreCase(String.valueOf(offer.get("discount_type")))
                ? basePrice.multiply(value).divide(BigDecimal.valueOf(100), 2, java.math.RoundingMode.HALF_UP)
                : value;

        return basePrice.subtract(discount.max(BigDecimal.ZERO))
                .max(BigDecimal.ZERO)
                .setScale(2, java.math.RoundingMode.HALF_UP);
    }

    private Integer nullableInteger(Object value) {
        return value == null
                ? null
                : ((Number) value).intValue();
    }

    private void validateRole(String role) {
        if (role == null
                || (!role.equalsIgnoreCase("CUSTOMER")
                && !role.equalsIgnoreCase("MERCHANT"))) {
            throw new IllegalArgumentException(
                    "Role must be CUSTOMER or MERCHANT."
            );
        }
    }

    public record ProductDetails(
            Long id,
            String name,
            String slug,
            String description,
            String about,
            String suitableFor,
            String ingredients,
            String howToUse,
            String precautions,
            String storageInstructions,
            BigDecimal sellingPrice,
            BigDecimal mrp,
            boolean available,
            boolean hasVariants,
            Integer minimumOrderQuantity,
            Integer maximumOrderQuantity,
            List<ProductVariantDetails> variants
    ) {
        public ProductDetails {
            variants = variants == null ? List.of() : List.copyOf(variants);
        }
    }

    public record ProductVariantDetails(
            Long id,
            String variantName,
            String sku,
            BigDecimal netQuantity,
            String quantityUnit,
            BigDecimal sellingPrice,
            BigDecimal mrp,
            boolean available,
            boolean defaultVariant,
            Integer minimumOrderQuantity,
            Integer maximumOrderQuantity
    ) {
    }
}
