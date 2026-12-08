package com.laviab.backend.service.admin;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class CompanyFaqService {

    private final JdbcTemplate jdbcTemplate;

    public CompanyFaqService(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    // Get all FAQs
    public List<Map<String, Object>> getAllFaqs() {

        String sql = """
                SELECT
                    id,
                    question,
                    answer,
                    category,
                    is_active,
                    display_order,
                    created_at,
                    updated_at
                FROM company_faqs
                ORDER BY display_order ASC, id DESC
                """;

        return jdbcTemplate.queryForList(sql);
    }

    // Get FAQ by ID
    public Map<String, Object> getFaqById(Long id) {

        String sql = """
                SELECT
                    id,
                    question,
                    answer,
                    category,
                    is_active,
                    display_order,
                    created_at,
                    updated_at
                FROM company_faqs
                WHERE id = ?
                """;

        List<Map<String, Object>> results =
                jdbcTemplate.queryForList(sql, id);

        if (results.isEmpty()) {
            throw new RuntimeException("FAQ not found with ID: " + id);
        }

        return results.get(0);
    }

    // Create FAQ
    @Transactional
    public Map<String, Object> createFaq(Map<String, Object> request) {

        String question = stringValue(request.get("question"));
        String answer = stringValue(request.get("answer"));
        String category = stringValue(request.get("category"));

        validateFaq(question, answer, category);

        int displayOrder = intValue(request.get("displayOrder"), 0);
        boolean isActive = booleanValue(request.get("isActive"), true);

        String sql = """
                INSERT INTO company_faqs
                (
                    question,
                    answer,
                    category,
                    is_active,
                    display_order,
                    created_at,
                    updated_at
                )
                VALUES (?, ?, ?, ?, ?, NOW(), NOW())
                """;

        jdbcTemplate.update(
                sql,
                question,
                answer,
                category,
                isActive,
                displayOrder
        );

        Long id = jdbcTemplate.queryForObject(
                "SELECT LAST_INSERT_ID()",
                Long.class
        );

        return getFaqById(id);
    }

    // Update FAQ
    @Transactional
    public Map<String, Object> updateFaq(
            Long id,
            Map<String, Object> request
    ) {

        String question = stringValue(request.get("question"));
        String answer = stringValue(request.get("answer"));
        String category = stringValue(request.get("category"));

        validateFaq(question, answer, category);

        int displayOrder = intValue(request.get("displayOrder"), 0);
        boolean isActive = booleanValue(request.get("isActive"), true);

        String sql = """
                UPDATE company_faqs
                SET
                    question = ?,
                    answer = ?,
                    category = ?,
                    is_active = ?,
                    display_order = ?,
                    updated_at = NOW()
                WHERE id = ?
                """;

        int rows = jdbcTemplate.update(
                sql,
                question,
                answer,
                category,
                isActive,
                displayOrder,
                id
        );

        if (rows == 0) {
            throw new RuntimeException("FAQ not found with ID: " + id);
        }

        return getFaqById(id);
    }

    // Activate / Deactivate FAQ
    @Transactional
    public Map<String, Object> updateFaqStatus(
            Long id,
            Map<String, Object> request
    ) {

        Object status = request.get("isActive");

        if (!(status instanceof Boolean)) {
            throw new IllegalArgumentException(
                    "isActive must be true or false"
            );
        }

        int rows = jdbcTemplate.update(
                """
                UPDATE company_faqs
                SET is_active = ?, updated_at = NOW()
                WHERE id = ?
                """,
                status,
                id
        );

        if (rows == 0) {
            throw new RuntimeException("FAQ not found with ID: " + id);
        }

        return getFaqById(id);
    }

    // Delete FAQ
    @Transactional
    public Map<String, Object> deleteFaq(Long id) {

        int rows = jdbcTemplate.update(
                "DELETE FROM company_faqs WHERE id = ?",
                id
        );

        if (rows == 0) {
            throw new RuntimeException("FAQ not found with ID: " + id);
        }

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("success", true);
        response.put("message", "FAQ deleted successfully");

        return response;
    }

    // Validation
    private void validateFaq(
            String question,
            String answer,
            String category
    ) {

        if (question == null || question.isBlank()) {
            throw new IllegalArgumentException("Question is required");
        }

        if (answer == null || answer.isBlank()) {
            throw new IllegalArgumentException("Answer is required");
        }

        if (category == null || category.isBlank()) {
            throw new IllegalArgumentException("Category is required");
        }
    }

    private String stringValue(Object value) {
        return value == null ? null : value.toString().trim();
    }

    private int intValue(Object value, int defaultValue) {
        if (value == null) {
            return defaultValue;
        }

        return Integer.parseInt(value.toString());
    }

    private boolean booleanValue(Object value, boolean defaultValue) {
        if (value == null) {
            return defaultValue;
        }

        if (value instanceof Boolean) {
            return (Boolean) value;
        }

        return Boolean.parseBoolean(value.toString());
    }
}