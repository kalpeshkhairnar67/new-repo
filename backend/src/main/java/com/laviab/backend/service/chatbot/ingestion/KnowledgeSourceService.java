
package com.laviab.backend.service.chatbot.ingestion;

import com.laviab.backend.entity.KnowledgeDocument;
import com.laviab.backend.entity.Product;
import com.laviab.backend.entity.ProductFaq;
import com.laviab.backend.entity.ProductFeature;
import com.laviab.backend.entity.ProductSpecification;
import com.laviab.backend.repository.ProductRepository;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.sql.Date;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class KnowledgeSourceService {

    private final ProductRepository productRepository;
    private final JdbcTemplate jdbcTemplate;

    public KnowledgeSourceService(
            ProductRepository productRepository,
            JdbcTemplate jdbcTemplate
    ) {
        this.productRepository = productRepository;
        this.jdbcTemplate = jdbcTemplate;
    }

    @Transactional(readOnly = true)
    public List<KnowledgeDocument> getAllKnowledgeDocuments() {
        List<KnowledgeDocument> documents = new ArrayList<>();

        documents.addAll(getProductDocuments());
        documents.addAll(getProductFaqDocuments());
        documents.addAll(getCompanyFaqDocuments());
        documents.addAll(getCompanyPolicyDocuments());

        return documents;
    }

    private List<KnowledgeDocument> getProductDocuments() {
        List<KnowledgeDocument> documents = new ArrayList<>();

        List<Product> products = productRepository.findAll();

        for (Product product : products) {
            boolean active =
                    Boolean.TRUE.equals(product.getActive())
                            && Boolean.TRUE.equals(product.getAvailableForSale());

            String title = product.getName();

            StringBuilder content = new StringBuilder();

            append(content, "Product name", product.getName());
            append(content, "Description", product.getDescription());
            append(content, "About", product.getAbout());
            append(content, "Suitable for", product.getSuitableFor());
            append(content, "Ingredients", product.getIngredients());
            append(content, "How to use", product.getHowToUse());
            append(content, "Precautions", product.getPrecautions());
            append(
                    content,
                    "Storage instructions",
                    product.getStorageInstructions()
            );
            append(
                    content,
                    "Shelf life in months",
                    product.getShelfLifeMonths()
            );
            append(
                    content,
                    "Country of origin",
                    product.getCountryOfOrigin()
            );
            append(
                    content,
                    "Manufactured by",
                    product.getManufacturedBy()
            );
            append(
                    content,
                    "Marketed by",
                    product.getMarketedBy()
            );
            append(
                    content,
                    "Manufacturing place",
                    product.getManufacturingPlace()
            );

            appendFeatures(content, product.getFeatures());
            appendSpecifications(content, product.getSpecifications());

            Map<String, Object> metadata = new LinkedHashMap<>();
            metadata.put("productId", String.valueOf(product.getId()));
            metadata.put("slug", product.getSlug());

            documents.add(
                    new KnowledgeDocument(
                            "PRODUCT",
                            String.valueOf(product.getId()),
                            title,
                            content.toString().trim(),
                            "ALL",
                            active,
                            metadata
                    )
            );
        }

        return documents;
    }

    private List<KnowledgeDocument> getProductFaqDocuments() {
        List<KnowledgeDocument> documents = new ArrayList<>();

        List<Product> products = productRepository.findAll();

        for (Product product : products) {
            boolean productActive =
                    Boolean.TRUE.equals(product.getActive())
                            && Boolean.TRUE.equals(product.getAvailableForSale());

            for (ProductFaq faq : product.getFaqs()) {
                boolean active =
                        productActive
                                && Boolean.TRUE.equals(faq.getActive());

                String content =
                        "Product: " + product.getName()
                                + "\nQuestion: " + faq.getQuestion()
                                + "\nAnswer: " + faq.getAnswer();

                Map<String, Object> metadata = new LinkedHashMap<>();
                metadata.put("productId", String.valueOf(product.getId()));

                documents.add(
                        new KnowledgeDocument(
                                "PRODUCT_FAQ",
                                String.valueOf(faq.getId()),
                                faq.getQuestion(),
                                content,
                                "ALL",
                                active,
                                metadata
                        )
                );
            }
        }

        return documents;
    }

    private List<KnowledgeDocument> getCompanyFaqDocuments() {
        String sql = """
                SELECT
                    id,
                    question,
                    answer,
                    category,
                    is_active
                FROM company_faqs
                ORDER BY display_order ASC, id ASC
                """;

        List<Map<String, Object>> rows =
                jdbcTemplate.queryForList(sql);

        List<KnowledgeDocument> documents = new ArrayList<>();

        for (Map<String, Object> row : rows) {
            Long id = numberValue(row.get("id"));
            String question = stringValue(row.get("question"));
            String answer = stringValue(row.get("answer"));
            String category = stringValue(row.get("category"));
            boolean active = booleanValue(row.get("is_active"));

            String content =
                    "Category: " + category
                            + "\nQuestion: " + question
                            + "\nAnswer: " + answer;

            Map<String, Object> metadata = new LinkedHashMap<>();
            metadata.put("category", category);

            documents.add(
                    new KnowledgeDocument(
                            "COMPANY_FAQ",
                            String.valueOf(id),
                            question,
                            content,
                            "ALL",
                            active,
                            metadata
                    )
            );
        }

        return documents;
    }

    private List<KnowledgeDocument> getCompanyPolicyDocuments() {
        String sql = """
                SELECT
                    id,
                    policy_group,
                    policy_type,
                    title,
                    content,
                    version,
                    is_active,
                    effective_from
                FROM company_policies
                ORDER BY policy_group ASC, display_order ASC, id ASC
                """;

        List<Map<String, Object>> rows =
                jdbcTemplate.queryForList(sql);

        List<KnowledgeDocument> documents = new ArrayList<>();

        LocalDate today = LocalDate.now();

        for (Map<String, Object> row : rows) {
            Long id = numberValue(row.get("id"));

            String policyGroup =
                    stringValue(row.get("policy_group"));

            String policyType =
                    stringValue(row.get("policy_type"));

            String title =
                    stringValue(row.get("title"));

            String policyContent =
                    stringValue(row.get("content"));

            Integer version =
                    integerValue(row.get("version"));

            boolean active =
                    booleanValue(row.get("is_active"));

            LocalDate effectiveFrom =
                    dateValue(row.get("effective_from"));

            if (effectiveFrom != null
                    && effectiveFrom.isAfter(today)) {
                active = false;
            }

            String content =
                    "Policy group: " + policyGroup
                            + "\nPolicy type: " + policyType
                            + "\nPolicy title: " + title
                            + "\nPolicy version: " + version
                            + "\n\n" + policyContent;

            Map<String, Object> metadata = new LinkedHashMap<>();
            metadata.put("policyGroup", policyGroup);
            metadata.put("policyType", policyType);
            metadata.put("version", version);

            if (effectiveFrom != null) {
                metadata.put(
                        "effectiveFrom",
                        effectiveFrom.toString()
                );
            }

            documents.add(
                    new KnowledgeDocument(
                            "COMPANY_POLICY",
                            String.valueOf(id),
                            title,
                            content,
                            "ALL",
                            active,
                            metadata
                    )
            );
        }

        return documents;
    }

    private void appendFeatures(
            StringBuilder content,
            List<ProductFeature> features
    ) {
        if (features == null || features.isEmpty()) {
            return;
        }

        content.append("\nFeatures:\n");

        for (ProductFeature feature : features) {
            if (feature.getFeatureText() != null
                    && !feature.getFeatureText().isBlank()) {
                content.append("- ")
                        .append(feature.getFeatureText().trim())
                        .append("\n");
            }
        }
    }

    private void appendSpecifications(
            StringBuilder content,
            List<ProductSpecification> specifications
    ) {
        if (specifications == null || specifications.isEmpty()) {
            return;
        }

        content.append("\nSpecifications:\n");

        for (ProductSpecification specification : specifications) {
            append(
                    content,
                    specification.getSpecificationName(),
                    specification.getSpecificationValue()
            );
        }
    }

    private void append(
            StringBuilder content,
            String label,
            Object value
    ) {
        if (value == null) {
            return;
        }

        String text = value.toString().trim();

        if (!text.isBlank()) {
            content.append(label)
                    .append(": ")
                    .append(text)
                    .append("\n");
        }
    }

    private String stringValue(Object value) {
        return value == null ? "" : value.toString().trim();
    }

    private Long numberValue(Object value) {
        if (value == null) {
            return null;
        }

        return ((Number) value).longValue();
    }

    private Integer integerValue(Object value) {
        if (value == null) {
            return null;
        }

        return ((Number) value).intValue();
    }

    private boolean booleanValue(Object value) {
        if (value instanceof Boolean booleanValue) {
            return booleanValue;
        }

        if (value instanceof Number number) {
            return number.intValue() != 0;
        }

        return value != null
                && Boolean.parseBoolean(value.toString());
    }

    private LocalDate dateValue(Object value) {
        if (value == null) {
            return null;
        }

        if (value instanceof Date date) {
            return date.toLocalDate();
        }

        if (value instanceof LocalDate date) {
            return date;
        }

        return LocalDate.parse(value.toString());
    }
}
