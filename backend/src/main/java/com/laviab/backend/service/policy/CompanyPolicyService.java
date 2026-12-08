
package com.laviab.backend.service.policy;

import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.sql.Date;
import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class CompanyPolicyService {

    private final JdbcTemplate jdbc;

    public CompanyPolicyService(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    private static final String SELECT_COLUMNS =
        "SELECT id, policy_group, policy_type, title, content, " +
        "display_order, version, is_active, effective_from " +
        "FROM company_policies ";

    private final RowMapper<Map<String, Object>> rowMapper = (rs, rowNum) -> {
        Map<String, Object> policy = new LinkedHashMap<>();

        policy.put("id", rs.getLong("id"));
        policy.put("policyGroup", rs.getString("policy_group"));
        policy.put("policyType", rs.getString("policy_type"));
        policy.put("title", rs.getString("title"));
        policy.put("content", rs.getString("content"));
        policy.put("displayOrder", rs.getInt("display_order"));
        policy.put("version", rs.getInt("version"));
        policy.put("isActive", rs.getBoolean("is_active"));

        Date effectiveFrom = rs.getDate("effective_from");
        policy.put(
            "effectiveFrom",
            effectiveFrom != null ? effectiveFrom.toLocalDate() : null
        );

        return policy;
    };

    @Transactional(readOnly = true)
    public List<Map<String, Object>> list() {
        return jdbc.query(
            SELECT_COLUMNS +
            "ORDER BY display_order ASC, id DESC",
            rowMapper
        );
    }

    @Transactional(readOnly = true)
    public Map<String, Object> get(Long id) {
        List<Map<String, Object>> results = jdbc.query(
            SELECT_COLUMNS + "WHERE id = ?",
            rowMapper,
            id
        );

        if (results.isEmpty()) {
            throw new ResponseStatusException(
                HttpStatus.NOT_FOUND,
                "Company policy not found"
            );
        }

        return results.get(0);
    }

    @Transactional
    public Map<String, Object> create(Map<String, Object> request) {
        PolicyData data = validate(request);

        jdbc.update(
            "INSERT INTO company_policies " +
            "(policy_group, policy_type, title, content, display_order, " +
            "version, is_active, effective_from) " +
            "VALUES (?, ?, ?, ?, ?, ?, ?, ?)",

            data.policyGroup(),
            data.policyType(),
            data.title(),
            data.content(),
            data.displayOrder(),
            data.version(),
            data.isActive(),
            data.effectiveFrom() != null
                ? Date.valueOf(data.effectiveFrom())
                : null
        );

        Long id = jdbc.queryForObject(
            "SELECT LAST_INSERT_ID()",
            Long.class
        );

        return get(id);
    }

    @Transactional
    public Map<String, Object> update(
        Long id,
        Map<String, Object> request
    ) {
        // Verify that the policy exists.
        get(id);

        PolicyData data = validate(request);

        int updated = jdbc.update(
            "UPDATE company_policies SET " +
            "policy_group = ?, " +
            "policy_type = ?, " +
            "title = ?, " +
            "content = ?, " +
            "display_order = ?, " +
            "version = ?, " +
            "is_active = ?, " +
            "effective_from = ? " +
            "WHERE id = ?",

            data.policyGroup(),
            data.policyType(),
            data.title(),
            data.content(),
            data.displayOrder(),
            data.version(),
            data.isActive(),
            data.effectiveFrom() != null
                ? Date.valueOf(data.effectiveFrom())
                : null,
            id
        );

        if (updated == 0) {
            throw new ResponseStatusException(
                HttpStatus.NOT_FOUND,
                "Company policy not found"
            );
        }

        return get(id);
    }

    @Transactional
    public void delete(Long id) {
        int deleted = jdbc.update(
            "DELETE FROM company_policies WHERE id = ?",
            id
        );

        if (deleted == 0) {
            throw new ResponseStatusException(
                HttpStatus.NOT_FOUND,
                "Company policy not found"
            );
        }
    }

    private PolicyData validate(Map<String, Object> request) {
        if (request == null) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Request body is required"
            );
        }

        String policyGroup = stringValue(request.get("policyGroup"));
        String policyType = stringValue(request.get("policyType"));
        String title = stringValue(request.get("title"));
        String content = stringValue(request.get("content"));

        if (policyGroup.isBlank()) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Policy group is required"
            );
        }

        if (policyType.isBlank()) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Policy type is required"
            );
        }

        if (title.isBlank()) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Policy title is required"
            );
        }

        if (content.isBlank()) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Policy content is required"
            );
        }

        int displayOrder = intValue(
            request.get("displayOrder"),
            1
        );

        int version = intValue(
            request.get("version"),
            1
        );

        if (displayOrder < 0 || version < 1) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Invalid display order or version"
            );
        }

        boolean isActive = booleanValue(
            request.get("isActive"),
            true
        );

        LocalDate effectiveFrom = null;
        Object dateValue = request.get("effectiveFrom");

        if (dateValue != null && !dateValue.toString().isBlank()) {
            try {
                effectiveFrom = LocalDate.parse(dateValue.toString());
            } catch (Exception ex) {
                throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Effective date must use YYYY-MM-DD format"
                );
            }
        }

        return new PolicyData(
            policyGroup,
            policyType,
            title,
            content,
            displayOrder,
            version,
            isActive,
            effectiveFrom
        );
    }

    private String stringValue(Object value) {
        return value == null ? "" : value.toString().trim();
    }

    private int intValue(Object value, int defaultValue) {
        if (value == null) return defaultValue;

        try {
            return Integer.parseInt(value.toString());
        } catch (NumberFormatException ex) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Invalid numeric value"
            );
        }
    }

    private boolean booleanValue(Object value, boolean defaultValue) {
        if (value == null) return defaultValue;

        if (value instanceof Boolean b) {
            return b;
        }

        return Boolean.parseBoolean(value.toString());
    }

    private record PolicyData(
        String policyGroup,
        String policyType,
        String title,
        String content,
        int displayOrder,
        int version,
        boolean isActive,
        LocalDate effectiveFrom
    ) {}
}
