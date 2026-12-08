
package com.laviab.backend.controller.customer;

import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.PathVariable;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
public class StoreProductsController {

    private final JdbcTemplate jdbc;

    public StoreProductsController(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @GetMapping("/api/store/homepage-placements/{section}")
    public ResponseEntity<List<Map<String, Object>>> placements(
            @PathVariable String section) {

        return ResponseEntity.ok(
            jdbc.queryForList(
                "SELECT h.product_id id,h.display_order,c.start_at,c.end_at," +
                "c.display_title,c.display_subtitle,c.badge_text " +
                "FROM homepage_product_placements h " +
                "LEFT JOIN homepage_section_configs c ON c.section_type=h.section_type " +
                "WHERE h.section_type=? AND COALESCE(c.is_active,1)<>0 " +
                "ORDER BY h.display_order,h.id",
                section.toUpperCase()
            )
        );
    }

    @GetMapping("/api/store/products")
    public ResponseEntity<String> get() {

        Map<String, Object> store = new LinkedHashMap<>();
        Map<String, Object> patch = new LinkedHashMap<>();

        jdbc.query(
            "SELECT p.id, p.name, c.name category_name, " +
            "p.description product_description, " +
            "p.about, p.how_to_use, p.precautions, p.storage_instructions, " +
            "p.suitable_for, p.shelf_life_months, p.country_of_origin, " +
            "p.ingredients, p.manufactured_by, p.marketed_by, p.manufacturing_place, " +
            "p.product_length, p.product_width, p.product_height, p.dimension_unit, " +
            "p.product_weight, p.weight_unit, p.hsn_code, " +

            "COALESCE(p.available_for_sale, true) product_available_for_sale, " +
            "COALESCE(p.cod_available, true) cod_available, " +
            "COALESCE(p.is_returnable, false) is_returnable, " +
            "COALESCE(p.return_window_days, 0) return_window_days, " +
            "COALESCE(p.is_free_delivery, true) is_free_delivery, " +
            "COALESCE(p.is_replaceable, false) is_replaceable, " +
            "COALESCE(p.replacement_window_days, 0) replacement_window_days, " +

            "COALESCE(v.variant_name, 'Standard') variant_size, " +
            "COALESCE(v.selling_price, p.selling_price) selling_price, " +
            "COALESCE(v.mrp, p.mrp) mrp_value, " +
            "COALESCE(v.stock_quantity, p.stock_quantity, 0) stock, " +
            "COALESCE(v.customer_min_order_quantity, p.customer_min_order_quantity) customer_min_order_quantity, " +
            "COALESCE(v.customer_max_order_quantity, p.customer_max_order_quantity) customer_max_order_quantity, " +
            "COALESCE(v.merchant_min_order_quantity, p.merchant_min_order_quantity) merchant_min_order_quantity, " +
            "COALESCE(v.merchant_max_order_quantity, p.merchant_max_order_quantity) merchant_max_order_quantity, " +

            "COALESCE(NULLIF((SELECT pi.image_url FROM product_images pi " +
            "WHERE pi.product_id=p.id AND pi.image_type='MAIN' " +
            "ORDER BY pi.display_order LIMIT 1), ''), " +
            "CONCAT('/uploads/products/catalogue/p', LPAD(p.id, 2, '0'), '.jpg')) img, " +

            "(SELECT o.discount_type FROM product_offers o " +
            "WHERE o.product_id=p.id AND (o.variant_id IS NULL OR o.variant_id=v.id) " +
            "AND o.is_active=true " +
            "AND (o.start_at IS NULL OR o.start_at<=CURRENT_TIMESTAMP) " +
            "AND (o.end_at IS NULL OR o.end_at>=CURRENT_TIMESTAMP) " +
            "ORDER BY (o.variant_id IS NOT NULL) DESC, o.created_at DESC LIMIT 1) offer_type, " +

            "(SELECT o.discount_value FROM product_offers o " +
            "WHERE o.product_id=p.id AND (o.variant_id IS NULL OR o.variant_id=v.id) " +
            "AND o.is_active=true " +
            "AND (o.start_at IS NULL OR o.start_at<=CURRENT_TIMESTAMP) " +
            "AND (o.end_at IS NULL OR o.end_at>=CURRENT_TIMESTAMP) " +
            "ORDER BY (o.variant_id IS NOT NULL) DESC, o.created_at DESC LIMIT 1) offer_value, " +

            "(SELECT o.badge_text FROM product_offers o " +
            "WHERE o.product_id=p.id AND (o.variant_id IS NULL OR o.variant_id=v.id) " +
            "AND o.is_active=true " +
            "AND (o.start_at IS NULL OR o.start_at<=CURRENT_TIMESTAMP) " +
            "AND (o.end_at IS NULL OR o.end_at>=CURRENT_TIMESTAMP) " +
            "ORDER BY (o.variant_id IS NOT NULL) DESC, o.created_at DESC LIMIT 1) offer_badge, " +

            "(SELECT AVG(pr.rating) FROM product_reviews pr " +
            "WHERE pr.product_id=p.id AND pr.status='APPROVED') rating, " +

            "(SELECT COUNT(*) FROM product_reviews pr " +
            "WHERE pr.product_id=p.id AND pr.status='APPROVED') rating_count " +

            "FROM products p " +
            "JOIN categories c ON c.id=p.category_id " +
            "LEFT JOIN product_variants v ON v.product_id=p.id AND v.is_default=true " +
            "WHERE p.is_active=true ORDER BY p.id",

            rs -> {

                Long productId = rs.getLong("id");

                Map<String, Object> p = new LinkedHashMap<>();

                p.put("id", productId);
                p.put("name", rs.getString("name"));
                p.put("cat", rs.getString("category_name"));
                p.put("desc", rs.getString("product_description"));

                // Product content
                p.put("about", rs.getString("about"));
                p.put("howToUse", rs.getString("how_to_use"));
                p.put("precautions", rs.getString("precautions"));
                p.put("storageInstructions", rs.getString("storage_instructions"));

                p.put("suitableFor", rs.getString("suitable_for"));
                p.put("shelfLifeMonths", rs.getObject("shelf_life_months"));
                p.put("countryOfOrigin", rs.getString("country_of_origin"));
                p.put("ingredients", rs.getString("ingredients"));

                p.put("manufacturedBy", rs.getString("manufactured_by"));
                p.put("marketedBy", rs.getString("marketed_by"));
                p.put("manufacturingPlace", rs.getString("manufacturing_place"));

                p.put("productLength", rs.getBigDecimal("product_length"));
                p.put("productWidth", rs.getBigDecimal("product_width"));
                p.put("productHeight", rs.getBigDecimal("product_height"));
                p.put("dimensionUnit", rs.getString("dimension_unit"));

                p.put("productWeight", rs.getBigDecimal("product_weight"));
                p.put("weightUnit", rs.getString("weight_unit"));
                p.put("hsnCode", rs.getString("hsn_code"));

                // Delivery and returns
                p.put("isReturnable", rs.getBoolean("is_returnable"));
                p.put("returnWindowDays", rs.getInt("return_window_days"));
                p.put("isFreeDelivery", rs.getBoolean("is_free_delivery"));
                p.put("codAvailable", rs.getBoolean("cod_available"));

                // Replacement
                p.put("isReplaceable", rs.getBoolean("is_replaceable"));
                p.put("replacementWindowDays", rs.getInt("replacement_window_days"));

                p.put("availableForSale", rs.getBoolean("product_available_for_sale"));

                p.put("customerMinLimit", rs.getObject("customer_min_order_quantity"));
                p.put("customerMaxLimit", rs.getObject("customer_max_order_quantity"));
                p.put("merchantMinLimit", rs.getObject("merchant_min_order_quantity"));
                p.put("merchantMaxLimit", rs.getObject("merchant_max_order_quantity"));

                p.put("price", rs.getBigDecimal("selling_price"));
                p.put("old", rs.getBigDecimal("mrp_value"));

                // Offers
                java.math.BigDecimal offerValue = rs.getBigDecimal("offer_value");
                String offerType = rs.getString("offer_type");

                if (offerValue != null && offerType != null) {
                    java.math.BigDecimal base = rs.getBigDecimal("selling_price");

                    java.math.BigDecimal discount =
                        "PERCENTAGE".equals(offerType)
                            ? base.multiply(offerValue).divide(java.math.BigDecimal.valueOf(100))
                            : offerValue;

                    java.math.BigDecimal sale =
                        base.subtract(discount).max(java.math.BigDecimal.ZERO);

                    p.put("old", base);
                    p.put("price", sale);
                    p.put("offerBadge", rs.getString("offer_badge"));
                }

                p.put("stock", rs.getInt("stock"));
                p.put("img", rs.getString("img"));

                // Images
                p.put(
                    "images",
                    jdbc.queryForList(
                        "SELECT image_url, image_label FROM product_images " +
                        "WHERE product_id=? ORDER BY display_order, id",
                        productId
                    )
                );

                p.put("defSize", rs.getString("variant_size"));
                p.put("custom", false);

                // Ratings
                p.put("rating", rs.getBigDecimal("rating"));
                p.put("ratingCount", rs.getInt("rating_count"));

                // Product features (renamed from bullets)
                p.put(
                    "features",
                    jdbc.queryForList(
                        "SELECT feature_text FROM product_features " +
                        "WHERE product_id=? ORDER BY display_order, id",
                        String.class,
                        productId
                    )
                );

                // Product FAQs
                p.put(
                    "productFaqs",
                    jdbc.queryForList(
                        "SELECT question, answer FROM product_faqs " +
                        "WHERE product_id=? AND is_active=true " +
                        "ORDER BY display_order, id",
                        productId
                    )
                );

                // Specifications
                p.put(
                    "specifications",
                    jdbc.queryForList(
                        "SELECT specification_name name, specification_value value " +
                        "FROM product_specifications " +
                        "WHERE product_id=? ORDER BY display_order, id",
                        productId
                    )
                );

                // Variants
                List<Map<String, Object>> variantRows = jdbc.queryForList(
                    "SELECT v.id, v.variant_name l, v.selling_price price, " +
                    "v.mrp old, v.stock_quantity stock, v.is_default is_default, " +
                    "v.available_for_sale available_for_sale, " +
                    "v.customer_min_order_quantity customer_min_limit, " +
                    "v.customer_max_order_quantity customer_max_limit, " +
                    "v.merchant_min_order_quantity merchant_min_limit, " +
                    "v.merchant_max_order_quantity merchant_max_limit, " +

                    "(SELECT o.discount_type FROM product_offers o " +
                    "WHERE o.product_id=? AND (o.variant_id IS NULL OR o.variant_id=v.id) " +
                    "AND o.is_active=true " +
                    "AND (o.start_at IS NULL OR o.start_at<=CURRENT_TIMESTAMP) " +
                    "AND (o.end_at IS NULL OR o.end_at>=CURRENT_TIMESTAMP) " +
                    "ORDER BY (o.variant_id IS NOT NULL) DESC, o.created_at DESC LIMIT 1) offer_type, " +

                    "(SELECT o.discount_value FROM product_offers o " +
                    "WHERE o.product_id=? AND (o.variant_id IS NULL OR o.variant_id=v.id) " +
                    "AND o.is_active=true " +
                    "AND (o.start_at IS NULL OR o.start_at<=CURRENT_TIMESTAMP) " +
                    "AND (o.end_at IS NULL OR o.end_at>=CURRENT_TIMESTAMP) " +
                    "ORDER BY (o.variant_id IS NOT NULL) DESC, o.created_at DESC LIMIT 1) offer_value, " +

                    "(SELECT o.badge_text FROM product_offers o " +
                    "WHERE o.product_id=? AND (o.variant_id IS NULL OR o.variant_id=v.id) " +
                    "AND o.is_active=true " +
                    "AND (o.start_at IS NULL OR o.start_at<=CURRENT_TIMESTAMP) " +
                    "AND (o.end_at IS NULL OR o.end_at>=CURRENT_TIMESTAMP) " +
                    "ORDER BY (o.variant_id IS NOT NULL) DESC, o.created_at DESC LIMIT 1) offer_badge " +

                    "FROM product_variants v " +
                    "WHERE v.product_id=? AND v.is_active=true ORDER BY v.id",

                    productId,
                    productId,
                    productId,
                    productId
                );

                List<Map<String, Object>> calculatedVariants = new ArrayList<>();

                for (Map<String, Object> vr : variantRows) {

                    Map<String, Object> row = new LinkedHashMap<>(vr);

                    row.put(
                        "optionValues",
                        jdbc.queryForList(
                            "SELECT sva.attribute_code attributeCode, " +
                            "sva.attribute_name attributeName, " +
                            "pao.option_value optionValue, " +
                            "pao.option_label optionLabel, " +
                            "pao.color_code colorCode, " +
                            "pao.option_image_url imageUrl " +
                            "FROM product_variant_option_values pvov " +
                            "JOIN product_attribute_options pao " +
                            "ON pao.id=pvov.product_attribute_option_id " +
                            "JOIN subcategory_variant_attributes sva " +
                            "ON sva.id=pvov.subcategory_attribute_id " +
                            "WHERE pvov.variant_id=? AND pvov.product_id=? " +
                            "AND pao.is_active=true " +
                            "ORDER BY sva.display_order, pao.display_order",
                            row.get("id"),
                            productId
                        )
                    );

                    java.math.BigDecimal vPrice =
                        (java.math.BigDecimal) row.get("price");

                    java.math.BigDecimal vOfferVal =
                        (java.math.BigDecimal) row.get("offer_value");

                    String vOfferType = (String) row.get("offer_type");

                    if (vOfferVal != null && vOfferType != null && vPrice != null) {

                        java.math.BigDecimal disc =
                            "PERCENTAGE".equals(vOfferType)
                                ? vPrice.multiply(vOfferVal).divide(java.math.BigDecimal.valueOf(100))
                                : vOfferVal;

                        java.math.BigDecimal sale =
                            vPrice.subtract(disc).max(java.math.BigDecimal.ZERO);

                        row.put("old", vPrice);
                        row.put("price", sale);
                        row.put("offerBadge", row.get("offer_badge"));
                    }

                    calculatedVariants.add(row);
                }

                p.put("sizes", calculatedVariants);

                patch.put(String.valueOf(productId), p);
            }
        );

        store.put("patch", patch);

        // Build JSON response
        StringBuilder json = new StringBuilder("{\"patch\":{");

        boolean first = true;

        for (Map.Entry<String, Object> entry : patch.entrySet()) {

            if (!first) json.append(',');
            first = false;

            @SuppressWarnings("unchecked")
            Map<String, Object> p = (Map<String, Object>) entry.getValue();

            json.append('\"').append(entry.getKey()).append("\":{")

                .append("\"id\":").append(p.get("id"))
                .append(",\"name\":").append(jsonString(p.get("name")))
                .append(",\"cat\":").append(jsonString(p.get("cat")))
                .append(",\"desc\":").append(jsonString(p.get("desc")))

                // New product content fields
                .append(",\"about\":").append(jsonString(p.get("about")))
                .append(",\"howToUse\":").append(jsonString(p.get("howToUse")))
                .append(",\"precautions\":").append(jsonString(p.get("precautions")))
                .append(",\"storageInstructions\":").append(jsonString(p.get("storageInstructions")))

                .append(",\"features\":").append(stringListJson(p.get("features")))
                .append(",\"productFaqs\":").append(faqsJson(p.get("productFaqs")))

                .append(",\"price\":").append(p.get("price"))
                .append(",\"old\":").append(p.get("old") == null ? "null" : p.get("old"))
                .append(",\"stock\":").append(p.get("stock"))
                .append(",\"availableForSale\":").append(p.get("availableForSale"))
                .append(",\"codAvailable\":").append(p.get("codAvailable"))

                .append(",\"img\":").append(jsonString(imageUrl(p.get("img"))))
                .append(",\"defSize\":").append(jsonString(p.get("defSize")))
                .append(",\"custom\":false")

                .append(",\"rating\":")
                .append(p.get("rating") == null ? "null" : p.get("rating"))

                .append(",\"ratingCount\":").append(p.get("ratingCount"))

                .append(",\"images\":").append(imagesJson(p.get("images")))
                .append(",\"specifications\":").append(specificationsJson(p.get("specifications")))

                .append(",\"suitableFor\":").append(jsonString(p.get("suitableFor")))
                .append(",\"ingredients\":").append(jsonString(p.get("ingredients")))
                .append(",\"manufacturedBy\":").append(jsonString(p.get("manufacturedBy")))
                .append(",\"marketedBy\":").append(jsonString(p.get("marketedBy")))
                .append(",\"manufacturingPlace\":").append(jsonString(p.get("manufacturingPlace")))

                .append(",\"productLength\":").append(jsonNumber(p.get("productLength")))
                .append(",\"productWidth\":").append(jsonNumber(p.get("productWidth")))
                .append(",\"productHeight\":").append(jsonNumber(p.get("productHeight")))
                .append(",\"dimensionUnit\":").append(jsonString(p.get("dimensionUnit")))

                .append(",\"productWeight\":").append(jsonNumber(p.get("productWeight")))
                .append(",\"weightUnit\":").append(jsonString(p.get("weightUnit")))
                .append(",\"hsnCode\":").append(jsonString(p.get("hsnCode")))

                .append(",\"shelfLifeMonths\":")
                .append(p.get("shelfLifeMonths") == null ? "null" : p.get("shelfLifeMonths"))

                .append(",\"countryOfOrigin\":").append(jsonString(p.get("countryOfOrigin")))

                // Returns and delivery
                .append(",\"isReturnable\":").append(p.get("isReturnable"))
                .append(",\"returnWindowDays\":").append(p.get("returnWindowDays"))
                .append(",\"isFreeDelivery\":").append(p.get("isFreeDelivery"))

                // Replacement
                .append(",\"isReplaceable\":").append(p.get("isReplaceable"))
                .append(",\"replacementWindowDays\":").append(p.get("replacementWindowDays"))

                .append(",\"customerMinLimit\":")
                .append(p.get("customerMinLimit") == null ? "null" : p.get("customerMinLimit"))

                .append(",\"customerMaxLimit\":")
                .append(p.get("customerMaxLimit") == null ? "null" : p.get("customerMaxLimit"))

                .append(",\"merchantMinLimit\":")
                .append(p.get("merchantMinLimit") == null ? "null" : p.get("merchantMinLimit"))

                .append(",\"merchantMaxLimit\":")
                .append(p.get("merchantMaxLimit") == null ? "null" : p.get("merchantMaxLimit"))

                .append(",\"offerBadge\":").append(jsonString(p.get("offerBadge")))
                .append(",\"sizes\":").append(sizesJson(p.get("sizes")))
                .append('}');
        }

        json.append("}}");

        return ResponseEntity.ok()
            .contentType(MediaType.APPLICATION_JSON)
            .body(json.toString());
    }

    @GetMapping("/api/store/reviews")
    public ResponseEntity<List<Object>> getApprovedReviews() {
        return ResponseEntity.ok(List.of());
    }

    @GetMapping("/api/admin/products/summary")
    public ResponseEntity<Map<String, Object>> summary() {

        Map<String, Object> result = jdbc.queryForMap(
            "SELECT COUNT(DISTINCT p.id) total, " +
            "SUM(CASE WHEN COALESCE(p.available_for_sale, true)=true " +
            "AND COALESCE(v.available_for_sale, true)=true " +
            "AND COALESCE(v.stock_quantity, p.stock_quantity, 0) > 0 " +
            "THEN 1 ELSE 0 END) in_stock, " +
            "SUM(CASE WHEN COALESCE(p.available_for_sale, true)=false " +
            "OR COALESCE(v.available_for_sale, true)=false " +
            "OR COALESCE(v.stock_quantity, p.stock_quantity, 0) <= 0 " +
            "THEN 1 ELSE 0 END) out_of_stock " +
            "FROM products p LEFT JOIN product_variants v " +
            "ON v.product_id=p.id AND v.is_default=true"
        );

        return ResponseEntity.ok(result);
    }

    @GetMapping("/api/admin/dashboard/summary")
    public ResponseEntity<Map<String, Object>> dashboardSummary() {

        return ResponseEntity.ok(
            jdbc.queryForMap(
                "SELECT " +

                "ROUND(COALESCE((SELECT SUM(total_amount) FROM orders " +
                "WHERE payment_status='PAID'), 0) + " +
                "COALESCE((SELECT SUM(amount) FROM registration_payments " +
                "WHERE status='PAID'), 0), 2) total_revenue, " +

                "ROUND(COALESCE((SELECT SUM(razorpay_amount * 0.02 * 1.18) " +
                "FROM orders WHERE payment_status='PAID' AND razorpay_amount > 0), 0) + " +
                "COALESCE((SELECT SUM(amount * 0.02 * 1.18) " +
                "FROM registration_payments WHERE status='PAID' " +
                "AND razorpay_payment_id IS NOT NULL), 0), 2) gateway_fees, " +

                "ROUND((COALESCE((SELECT SUM(total_amount) FROM orders " +
                "WHERE payment_status='PAID'), 0) + " +
                "COALESCE((SELECT SUM(amount) FROM registration_payments " +
                "WHERE status='PAID'), 0)) - " +
                "(COALESCE((SELECT SUM(razorpay_amount * 0.02 * 1.18) " +
                "FROM orders WHERE payment_status='PAID' AND razorpay_amount > 0), 0) + " +
                "COALESCE((SELECT SUM(amount * 0.02 * 1.18) " +
                "FROM registration_payments WHERE status='PAID' " +
                "AND razorpay_payment_id IS NOT NULL), 0)), 2) net_revenue, " +

                "(SELECT COUNT(*) FROM products WHERE is_active=true) products, " +
                "(SELECT COUNT(*) FROM competition_registrations) registrations, " +
                "(SELECT COUNT(*) FROM competition_registrations " +
                "WHERE DATE(registered_at)=CURRENT_DATE) registrations_today, " +

                "(SELECT COUNT(*) FROM users u WHERE NOT EXISTS " +
                "(SELECT 1 FROM user_roles ur JOIN roles r ON r.id=ur.role_id " +
                "WHERE ur.user_id=u.id AND r.name IN ('ADMIN','SUPER_ADMIN'))) buyers, " +

                "(SELECT COUNT(*) FROM orders) orders, " +
                "(SELECT COUNT(*) FROM orders WHERE DATE(placed_at)=CURRENT_DATE) orders_today"
            )
        );
    }

    @GetMapping("/api/admin/products/stock-alerts")
    public ResponseEntity<List<Map<String, Object>>> stockAlerts() {

        List<Map<String, Object>> rows = jdbc.queryForList(
            "SELECT p.id, p.name, COALESCE(v.stock_quantity, p.stock_quantity, 0) stock " +
            "FROM products p LEFT JOIN product_variants v " +
            "ON v.product_id=p.id AND v.is_default=true " +
            "WHERE p.is_active=true AND COALESCE(v.stock_quantity, 0) <= 5 " +
            "ORDER BY stock ASC, p.name ASC"
        );

        return ResponseEntity.ok(rows);
    }

    private static String jsonEscape(Object value) {
        if (value == null) return "";

        return String.valueOf(value)
            .replace("\\", "\\\\")
            .replace("\"", "\\\"")
            .replace("\r", "\\r")
            .replace("\n", "\\n");
    }

    private static String jsonString(Object value) {
        return value == null ? "null" : "\"" + jsonEscape(value) + "\"";
    }

    private static String jsonNumber(Object value) {
        return value == null ? "null" : String.valueOf(value);
    }

    private static String stringListJson(Object value) {

        if (!(value instanceof List<?> list)) {
            return "[]";
        }

        StringBuilder out = new StringBuilder("[");
        boolean first = true;

        for (Object item : list) {
            if (!first) out.append(',');
            first = false;

            out.append(jsonString(item));
        }

        return out.append(']').toString();
    }

    @SuppressWarnings("unchecked")
    private static String faqsJson(Object value) {

        if (!(value instanceof List<?> list)) {
            return "[]";
        }

        StringBuilder out = new StringBuilder("[");
        boolean first = true;

        for (Object item : list) {

            Map<String, Object> faq = (Map<String, Object>) item;

            if (!first) out.append(',');
            first = false;

            out.append("{")
                .append("\"question\":").append(jsonString(faq.get("question")))
                .append(",\"answer\":").append(jsonString(faq.get("answer")))
                .append("}");
        }

        return out.append(']').toString();
    }

    @SuppressWarnings("unchecked")
    private static String sizesJson(Object value) {

        if (!(value instanceof List<?> list)) {
            return "[]";
        }

        StringBuilder out = new StringBuilder("[");
        boolean first = true;

        for (Object item : list) {

            Map<String, Object> row = (Map<String, Object>) item;

            if (!first) out.append(',');
            first = false;

            out.append("{\"l\":").append(jsonString(row.get("l")))
                .append(",\"price\":").append(row.get("price"))
                .append(",\"old\":")
                .append(row.get("old") == null ? "null" : row.get("old"))
                .append(",\"stock\":")
                .append(row.get("stock") == null ? 0 : row.get("stock"))
                .append(",\"availableForSale\":")
                .append(Boolean.TRUE.equals(row.get("available_for_sale")))
                .append(",\"customerMinLimit\":")
                .append(row.get("customer_min_limit") == null ? "null" : row.get("customer_min_limit"))
                .append(",\"customerMaxLimit\":")
                .append(row.get("customer_max_limit") == null ? "null" : row.get("customer_max_limit"))
                .append(",\"merchantMinLimit\":")
                .append(row.get("merchant_min_limit") == null ? "null" : row.get("merchant_min_limit"))
                .append(",\"merchantMaxLimit\":")
                .append(row.get("merchant_max_limit") == null ? "null" : row.get("merchant_max_limit"))
                .append(",\"isDefault\":")
                .append(Boolean.TRUE.equals(row.get("is_default")))
                .append(",\"offerBadge\":")
                .append(jsonString(row.get("offerBadge")))
                .append(",\"optionValues\":")
                .append(optionValuesJson(row.get("optionValues")))
                .append('}');
        }

        return out.append(']').toString();
    }

    @SuppressWarnings("unchecked")
    private static String optionValuesJson(Object value) {

        if (!(value instanceof List<?> list)) {
            return "[]";
        }

        StringBuilder out = new StringBuilder("[");
        boolean first = true;

        for (Object item : list) {

            Map<String, Object> option = (Map<String, Object>) item;

            if (!first) out.append(',');
            first = false;

            out.append("{\"attributeCode\":")
                .append(jsonString(option.get("attributeCode")))
                .append(",\"attributeName\":")
                .append(jsonString(option.get("attributeName")))
                .append(",\"optionValue\":")
                .append(jsonString(option.get("optionValue")))
                .append(",\"optionLabel\":")
                .append(jsonString(option.get("optionLabel")))
                .append(",\"colorCode\":")
                .append(jsonString(option.get("colorCode")))
                .append(",\"imageUrl\":")
                .append(jsonString(imageUrl(option.get("imageUrl"))))
                .append('}');
        }

        return out.append(']').toString();
    }

    @SuppressWarnings("unchecked")
    private static String imagesJson(Object value) {

        if (!(value instanceof List<?> list)) {
            return "[]";
        }

        StringBuilder out = new StringBuilder("[");
        boolean first = true;

        for (Object item : list) {

            Map<String, Object> image = (Map<String, Object>) item;

            if (!first) out.append(',');
            first = false;

            out.append("{\"src\":")
                .append(jsonString(imageUrl(image.get("image_url"))))
                .append(",\"label\":")
                .append(jsonString(image.get("image_label")))
                .append("}");
        }

        return out.append(']').toString();
    }

    @SuppressWarnings("unchecked")
    private static String specificationsJson(Object value) {

        if (!(value instanceof List<?> list)) {
            return "[]";
        }

        StringBuilder out = new StringBuilder("[");
        boolean first = true;

        for (Object item : list) {

            Map<String, Object> spec = (Map<String, Object>) item;

            if (!first) out.append(',');
            first = false;

            out.append("{\"name\":")
                .append(jsonString(spec.get("name")))
                .append(",\"value\":")
                .append(jsonString(spec.get("value")))
                .append("}");
        }

        return out.append(']').toString();
    }

    private static String imageUrl(Object value) {

        String url = value == null ? "" : String.valueOf(value);

        url = url.replace(
                "/uploads/products/aloe-soothing-gel.jpg",
                "/uploads/products/aloe-soothing-gel.svg"
            )
            .replace(
                "/uploads/products/nourishing-hair-serum.jpg",
                "/uploads/products/nourishing-hair-serum.svg"
            );

        return url;
    }

    @PutMapping("/api/admin/store/products")
    public ResponseEntity<Void> save(@RequestBody String json) {

        if (json == null || json.isBlank()) {
            return ResponseEntity.badRequest().build();
        }

        // Legacy browser-state writes are intentionally ignored.
        // Products are database-owned.
        return ResponseEntity.noContent().build();
    }
}
