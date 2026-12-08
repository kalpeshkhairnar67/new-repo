
package com.laviab.backend.service.chatbot.tools;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.sql.Date;
import java.time.LocalDate;
import java.util.List;

@Service
public class PolicyToolService {

    private final JdbcTemplate jdbcTemplate;

    public PolicyToolService(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    /**
     * Searches currently effective company policies.
     */
    @Transactional(readOnly = true)
    public List<PolicyDetails> searchPolicies(String searchTerm) {

        if (searchTerm == null || searchTerm.isBlank()) {
            throw new IllegalArgumentException(
                    "Policy search term is required."
            );
        }

        String pattern =
                "%" + searchTerm.trim().toLowerCase() + "%";

        String sql = """
                SELECT
                    p.id,
                    p.policy_group,
                    p.policy_type,
                    p.title,
                    p.content,
                    p.version,
                    p.effective_from
                FROM company_policies p
                WHERE p.is_active = TRUE
                  AND (
                    p.effective_from IS NULL
                    OR p.effective_from <= CURDATE()
                  )
                  AND NOT EXISTS (
                    SELECT 1
                    FROM company_policies newer
                    WHERE newer.policy_type = p.policy_type
                      AND newer.is_active = TRUE
                      AND newer.version > p.version
                      AND (
                        newer.effective_from IS NULL
                        OR newer.effective_from <= CURDATE()
                      )
                  )
                  AND (
                    LOWER(p.policy_group) LIKE ?
                    OR LOWER(p.policy_type) LIKE ?
                    OR LOWER(p.title) LIKE ?
                    OR LOWER(p.content) LIKE ?
                  )
                ORDER BY
                    p.display_order ASC,
                    p.policy_group ASC
                LIMIT 10
                """;

        return jdbcTemplate.query(
                sql,
                (rs, rowNum) -> mapPolicy(rs.getLong("id"),
                        rs.getString("policy_group"),
                        rs.getString("policy_type"),
                        rs.getString("title"),
                        rs.getString("content"),
                        rs.getInt("version"),
                        rs.getDate("effective_from")),
                pattern,
                pattern,
                pattern,
                pattern
        );
    }

    /**
     * Retrieves the latest effective active version of one policy type.
     */
    @Transactional(readOnly = true)
    public PolicyDetails getPolicyByType(String policyType) {

        if (policyType == null || policyType.isBlank()) {
            throw new IllegalArgumentException(
                    "Policy type is required."
            );
        }

        String sql = """
                SELECT
                    p.id,
                    p.policy_group,
                    p.policy_type,
                    p.title,
                    p.content,
                    p.version,
                    p.effective_from
                FROM company_policies p
                WHERE p.policy_type = ?
                  AND p.is_active = TRUE
                  AND (
                    p.effective_from IS NULL
                    OR p.effective_from <= CURDATE()
                  )
                  AND NOT EXISTS (
                    SELECT 1
                    FROM company_policies newer
                    WHERE newer.policy_type = p.policy_type
                      AND newer.is_active = TRUE
                      AND newer.version > p.version
                      AND (
                        newer.effective_from IS NULL
                        OR newer.effective_from <= CURDATE()
                      )
                  )
                LIMIT 1
                """;

        List<PolicyDetails> results = jdbcTemplate.query(
                sql,
                (rs, rowNum) -> mapPolicy(
                        rs.getLong("id"),
                        rs.getString("policy_group"),
                        rs.getString("policy_type"),
                        rs.getString("title"),
                        rs.getString("content"),
                        rs.getInt("version"),
                        rs.getDate("effective_from")
                ),
                policyType.trim()
        );

        if (results.isEmpty()) {
            return null;
        }

        return results.get(0);
    }

    private PolicyDetails mapPolicy(
            Long id,
            String policyGroup,
            String policyType,
            String title,
            String content,
            Integer version,
            Date effectiveFrom
    ) {
        LocalDate effectiveDate = effectiveFrom == null
                ? null
                : effectiveFrom.toLocalDate();

        return new PolicyDetails(
                id,
                policyGroup,
                policyType,
                title,
                content,
                version,
                effectiveDate
        );
    }

    public record PolicyDetails(
            Long id,
            String policyGroup,
            String policyType,
            String title,
            String content,
            Integer version,
            LocalDate effectiveFrom
    ) {
    }
}
