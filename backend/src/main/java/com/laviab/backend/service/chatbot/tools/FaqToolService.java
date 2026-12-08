
package com.laviab.backend.service.chatbot.tools;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;

@Service
public class FaqToolService {

    private final JdbcTemplate jdbcTemplate;

    public FaqToolService(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    /**
     * Searches active company FAQs and product FAQs.
     *
     * If productId is supplied, product FAQ results are restricted
     * to that product. Company FAQs are still included.
     */
    @Transactional(readOnly = true)
    public List<FaqAnswer> searchFaqs(
            String searchTerm,
            Long productId
    ) {
        if (searchTerm == null || searchTerm.isBlank()) {
            throw new IllegalArgumentException(
                    "FAQ search term is required."
            );
        }

        String pattern = "%" + searchTerm.trim().toLowerCase() + "%";

        List<FaqAnswer> results = new ArrayList<>();

        results.addAll(searchCompanyFaqs(pattern));
        results.addAll(searchProductFaqs(pattern, productId));

        if (results.isEmpty()) {
            for (String token : searchTerm.toLowerCase().split("\\s+")) {
                if (token.length() < 4 || List.of("what", "does", "this", "that", "have", "with", "from", "your").contains(token)) {
                    continue;
                }
                String tokenPattern = "%" + token + "%";
                results.addAll(searchCompanyFaqs(tokenPattern));
                results.addAll(searchProductFaqs(tokenPattern, productId));
                if (results.size() >= 15) break;
            }
        }

        return results.stream()
                .distinct()
                .limit(15)
                .toList();
    }

    /**
     * Retrieves all active company FAQs in display order.
     */
    @Transactional(readOnly = true)
    public List<FaqAnswer> getAllCompanyFaqs() {
        String sql = """
                SELECT
                    id,
                    category,
                    question,
                    answer
                FROM company_faqs
                WHERE is_active = TRUE
                ORDER BY display_order ASC, id DESC
                LIMIT 100
                """;

        return jdbcTemplate.query(
                sql,
                (rs, rowNum) -> new FaqAnswer(
                        "COMPANY_FAQ",
                        rs.getLong("id"),
                        null,
                        null,
                        rs.getString("category"),
                        rs.getString("question"),
                        rs.getString("answer")
                )
        );
    }

    /**
     * Retrieves active product FAQs for a specific active product.
     */
    @Transactional(readOnly = true)
    public List<FaqAnswer> getProductFaqs(Long productId) {
        if (productId == null) {
            throw new IllegalArgumentException(
                    "Product ID is required."
            );
        }

        String sql = """
                SELECT
                    f.id,
                    f.product_id,
                    p.name AS product_name,
                    f.question,
                    f.answer
                FROM product_faqs f
                INNER JOIN products p
                    ON p.id = f.product_id
                WHERE f.product_id = ?
                  AND f.is_active = TRUE
                  AND p.is_active = TRUE
                ORDER BY f.display_order ASC, f.id ASC
                """;

        return jdbcTemplate.query(
                sql,
                (rs, rowNum) -> new FaqAnswer(
                        "PRODUCT_FAQ",
                        rs.getLong("id"),
                        rs.getLong("product_id"),
                        rs.getString("product_name"),
                        null,
                        rs.getString("question"),
                        rs.getString("answer")
                ),
                productId
        );
    }

    private List<FaqAnswer> searchCompanyFaqs(String pattern) {
        String sql = """
                SELECT
                    id,
                    category,
                    question,
                    answer
                FROM company_faqs
                WHERE is_active = TRUE
                  AND (
                    LOWER(question) LIKE ?
                    OR LOWER(answer) LIKE ?
                    OR LOWER(category) LIKE ?
                  )
                ORDER BY display_order ASC, id DESC
                LIMIT 10
                """;

        return jdbcTemplate.query(
                sql,
                (rs, rowNum) -> new FaqAnswer(
                        "COMPANY_FAQ",
                        rs.getLong("id"),
                        null,
                        null,
                        rs.getString("category"),
                        rs.getString("question"),
                        rs.getString("answer")
                ),
                pattern,
                pattern,
                pattern
        );
    }

    private List<FaqAnswer> searchProductFaqs(
            String pattern,
            Long productId
    ) {
        StringBuilder sql = new StringBuilder("""
                SELECT
                    f.id,
                    f.product_id,
                    p.name AS product_name,
                    f.question,
                    f.answer
                FROM product_faqs f
                INNER JOIN products p
                    ON p.id = f.product_id
                WHERE f.is_active = TRUE
                  AND p.is_active = TRUE
                  AND (
                    LOWER(f.question) LIKE ?
                    OR LOWER(f.answer) LIKE ?
                    OR LOWER(p.name) LIKE ?
                  )
                """);

        List<Object> parameters = new ArrayList<>();
        parameters.add(pattern);
        parameters.add(pattern);
        parameters.add(pattern);

        if (productId != null) {
            sql.append(" AND f.product_id = ?");
            parameters.add(productId);
        }

        sql.append("""
                ORDER BY f.display_order ASC, f.id DESC
                LIMIT 10
                """);

        return jdbcTemplate.query(
                sql.toString(),
                (rs, rowNum) -> new FaqAnswer(
                        "PRODUCT_FAQ",
                        rs.getLong("id"),
                        rs.getLong("product_id"),
                        rs.getString("product_name"),
                        null,
                        rs.getString("question"),
                        rs.getString("answer")
                ),
                parameters.toArray()
        );
    }

    public record FaqAnswer(
            String sourceType,
            Long id,
            Long productId,
            String productName,
            String category,
            String question,
            String answer
    ) {
    }
}
