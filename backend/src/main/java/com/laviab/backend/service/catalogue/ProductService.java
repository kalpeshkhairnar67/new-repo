
package com.laviab.backend.service.catalogue;

import com.laviab.backend.dto.request.ProductRequest;
import com.laviab.backend.dto.response.ProductResponse;
import com.laviab.backend.entity.*;
import com.laviab.backend.exception.ResourceNotFoundException;
import com.laviab.backend.mapper.ProductMapper;
import com.laviab.backend.repository.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class ProductService {

    private final ProductRepository repo;
    private final ProductMapper mapper;
    private final ProductVariantRepository variantRepo;
    private final ProductAttributeOptionRepository optionRepo;
    private final SubcategoryVariantAttributeRepository attributeRepo;
    private final JdbcTemplate jdbc;
    private final InventoryLogService inventoryLogService;

    public ProductService(
            ProductRepository r,
            ProductMapper m,
            ProductVariantRepository vr,
            ProductAttributeOptionRepository ar,
            SubcategoryVariantAttributeRepository sr,
            JdbcTemplate jdbc,
            InventoryLogService inventoryLogService
    ) {
        repo = r;
        mapper = m;
        variantRepo = vr;
        optionRepo = ar;
        attributeRepo = sr;
        this.jdbc = jdbc;
        this.inventoryLogService = inventoryLogService;
    }

    @Transactional(readOnly = true)
    public List<ProductResponse> list() {
        return repo.findAllByOrderByIdDesc()
                .stream()
                .map(mapper::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public org.springframework.data.domain.Page<ProductResponse> listPaged(
            Boolean active,
            String q,
            int page,
            int size
    ) {
        String query = (q == null || q.isBlank()) ? null : q.trim();
        int safePage = Math.max(0, page);
        int safeSize = Math.min(Math.max(1, size), 100);
        return repo.searchAdminProducts(
                        active,
                        query,
                        org.springframework.data.domain.PageRequest.of(safePage, safeSize)
                )
                .map(mapper::toResponse);
    }

    @Transactional(readOnly = true)
    public ProductResponse get(Long id) {
        return mapper.toResponse(
                repo.findById(id)
                        .orElseThrow(() ->
                                new ResourceNotFoundException("Product not found"))
        );
    }

    @Transactional
    public ProductResponse create(ProductRequest r) {
        Product p = mapper.from(r);
        p.setSlug(slug(r.name()));

        repo.saveAndFlush(p);

        Map<String, Long> attributeIds = saveVariantAttributes(p, r);

        saveAttributeOptions(p, r, attributeIds);
        saveVariants(p, r, attributeIds);
        saveChildren(p, r);

        return mapper.toResponse(repo.save(p));
    }

    @Transactional
    public ProductResponse update(Long id, ProductRequest r) {

        Product p = repo.findById(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException("Product not found"));

        Integer oldSimpleStock = p.getStockQuantity();

        mapper.copy(p, r);
        repo.saveAndFlush(p);

        if (!Boolean.TRUE.equals(p.getHasVariants())
                && r.stockQuantity() != null
                && !Objects.equals(oldSimpleStock, r.stockQuantity())) {

            int before = oldSimpleStock == null ? 0 : oldSimpleStock;
            int after = r.stockQuantity();

            inventoryLogService.logStockChange(
                    p.getId(),
                    null,
                    null,
                    after - before,
                    before,
                    after,
                    "MANUAL_ADJUSTMENT",
                    "Admin updated simple product stock"
            );
        }

        Map<String, Long> attributeIds = saveVariantAttributes(p, r);

        saveAttributeOptions(p, r, attributeIds);
        saveVariants(p, r, attributeIds);
        saveChildren(p, r);

        return mapper.toResponse(repo.save(p));
    }

    private Map<String, Long> saveVariantAttributes(
            Product p,
            ProductRequest r
    ) {

        List<ProductRequest.VariantAttributeRequest> requested =
                r.variantAttributes();

        if (p.getSubcategoryId() == null) {
            if (requested != null
                    && requested.stream().anyMatch(a ->
                    !Boolean.TRUE.equals(a.delete()))) {

                throw new IllegalArgumentException(
                        "Variant attributes require a product subcategory"
                );
            }

            return Map.of();
        }

        if (requested != null) {

            Map<Long, SubcategoryVariantAttribute> existing =
                    attributeRepo
                            .findBySubcategoryIdOrderByDisplayOrderAscIdAsc(
                                    p.getSubcategoryId()
                            )
                            .stream()
                            .collect(Collectors.toMap(
                                    SubcategoryVariantAttribute::getId,
                                    Function.identity()
                            ));

            Set<String> usedCodes = new HashSet<>();

            for (var definition : requested) {

                if (Boolean.TRUE.equals(definition.delete())) {

                    if (definition.id() == null) {
                        continue;
                    }

                    SubcategoryVariantAttribute attribute =
                            existing.get(definition.id());

                    if (attribute == null) {
                        throw new IllegalArgumentException(
                                "Variant attribute does not belong to this subcategory"
                        );
                    }

                    if (optionRepo.existsBySubcategoryAttributeId(
                            attribute.getId())) {

                        throw new IllegalArgumentException(
                                "Variant attribute "
                                        + attribute.getAttributeName()
                                        + " is used by product options and cannot be deleted"
                        );
                    }

                    attributeRepo.delete(attribute);
                    existing.remove(attribute.getId());

                    continue;
                }

                String code = definition.attributeCode() == null
                        ? ""
                        : definition.attributeCode().trim();

                String name = definition.attributeName() == null
                        ? ""
                        : definition.attributeName().trim();

                String inputType = definition.inputType() == null
                        ? ""
                        : definition.inputType().trim();

                if (!code.matches("[a-z0-9][a-z0-9_-]*")
                        || code.length() > 80) {

                    throw new IllegalArgumentException(
                            "Variant attribute code must use lowercase letters, numbers, underscores, or hyphens"
                    );
                }

                if (name.isBlank() || name.length() > 120) {
                    throw new IllegalArgumentException(
                            "Variant attribute name is required and must be at most 120 characters"
                    );
                }

                if (!Set.of("SELECT", "COLOR", "TEXT", "NUMBER")
                        .contains(inputType)) {

                    throw new IllegalArgumentException(
                            "Invalid variant attribute input type"
                    );
                }

                if (definition.displayOrder() != null
                        && definition.displayOrder() < 0) {

                    throw new IllegalArgumentException(
                            "Variant attribute display order cannot be negative"
                    );
                }

                if (!usedCodes.add(code)) {
                    throw new IllegalArgumentException(
                            "Duplicate variant attribute code: " + code
                    );
                }

                SubcategoryVariantAttribute attribute;

                if (definition.id() == null) {
                    attribute = new SubcategoryVariantAttribute();
                    attribute.setSubcategoryId(p.getSubcategoryId());
                } else {
                    attribute = existing.get(definition.id());

                    if (attribute == null) {
                        throw new IllegalArgumentException(
                                "Variant attribute does not belong to this subcategory"
                        );
                    }
                }

                attribute.setAttributeCode(code);
                attribute.setAttributeName(name);
                attribute.setInputType(inputType);
                attribute.setRequired(
                        Boolean.TRUE.equals(definition.required())
                );
                attribute.setDisplayOrder(
                        definition.displayOrder() == null
                                ? 0
                                : definition.displayOrder()
                );
                attribute.setActive(
                        definition.active() == null || definition.active()
                );

                SubcategoryVariantAttribute saved =
                        attributeRepo.saveAndFlush(attribute);

                existing.put(saved.getId(), saved);
            }
        }

        return attributeRepo
                .findBySubcategoryIdAndActiveTrueOrderByDisplayOrderAsc(
                        p.getSubcategoryId()
                )
                .stream()
                .collect(Collectors.toMap(
                        SubcategoryVariantAttribute::getAttributeCode,
                        SubcategoryVariantAttribute::getId
                ));
    }

    private void saveAttributeOptions(
            Product p,
            ProductRequest r,
            Map<String, Long> attributeIds
    ) {

        if (r.attributeOptions() == null) {
            return;
        }

        Map<Long, SubcategoryVariantAttribute> attributes =
                attributeRepo
                        .findBySubcategoryIdAndActiveTrueOrderByDisplayOrderAsc(
                                p.getSubcategoryId()
                        )
                        .stream()
                        .collect(Collectors.toMap(
                                SubcategoryVariantAttribute::getId,
                                Function.identity()
                        ));

        List<ProductAttributeOption> existing =
                optionRepo.findByProductIdOrderByDisplayOrderAsc(p.getId());

        for (var x : r.attributeOptions()) {

            Long attributeId = resolveAttributeId(
                    x.subcategoryAttributeId(),
                    x.attributeCode(),
                    attributeIds
            );

            SubcategoryVariantAttribute attribute =
                    attributes.get(attributeId);

            if (attribute == null) {
                throw new IllegalArgumentException(
                        "Invalid variant attribute: " + x.attributeCode()
                );
            }

            ProductAttributeOption option = existing.stream()
                    .filter(a ->
                            Objects.equals(
                                    a.getSubcategoryAttributeId(),
                                    attributeId
                            )
                                    && a.getOptionValue().equalsIgnoreCase(
                                    x.optionValue().trim()
                            )
                    )
                    .findFirst()
                    .orElseGet(ProductAttributeOption::new);

            option.setProduct(p);
            option.setSubcategoryAttributeId(attributeId);
            option.setOptionValue(x.optionValue().trim());
            option.setOptionLabel(x.optionLabel());
            option.setColorCode(x.colorCode());
            option.setImageUrl(x.imageUrl());
            option.setDisplayOrder(
                    x.displayOrder() == null ? 0 : x.displayOrder()
            );
            option.setActive(x.active() == null || x.active());

            if (!existing.contains(option)) {
                p.getAttributeOptions().add(option);
            }
        }

        repo.saveAndFlush(p);
    }

    private void saveVariants(
            Product p,
            ProductRequest r,
            Map<String, Long> attributeIds
    ) {

        List<ProductRequest.VariantRequest> requested =
                r.variants() == null ? List.of() : r.variants();

        List<ProductVariant> existing =
                variantRepo.findByProductIdOrderByIdAsc(p.getId());

        Set<Long> retainedIds = new HashSet<>();

        if (!Boolean.TRUE.equals(r.hasVariants())) {

            if (!requested.isEmpty()) {
                throw new IllegalArgumentException(
                        "Simple products cannot have variants"
                );
            }

            for (ProductVariant v : existing) {
                v.setActive(false);
                v.setDefaultVariant(false);
            }

            variantRepo.saveAll(existing);

            return;
        }

        if (requested.isEmpty()) {
            throw new IllegalArgumentException(
                    "At least one variant is required"
            );
        }

        long defaultCount = requested.stream()
                .filter(v -> Boolean.TRUE.equals(v.defaultVariant()))
                .count();

        if (defaultCount != 1) {
            throw new IllegalArgumentException(
                    "Exactly one variant must be selected as default"
            );
        }

        Map<Long, ProductAttributeOption> options =
                optionRepo.findByProductIdOrderByDisplayOrderAsc(p.getId())
                        .stream()
                        .collect(Collectors.toMap(
                                ProductAttributeOption::getId,
                                Function.identity()
                        ));

        Map<Long, SubcategoryVariantAttribute> attributes =
                attributeRepo
                        .findBySubcategoryIdAndActiveTrueOrderByDisplayOrderAsc(
                                p.getSubcategoryId()
                        )
                        .stream()
                        .collect(Collectors.toMap(
                                SubcategoryVariantAttribute::getId,
                                Function.identity()
                        ));

        for (var x : requested) {

            ProductVariant v;

            if (x.id() != null) {

                v = existing.stream()
                        .filter(e -> e.getId().equals(x.id()))
                        .findFirst()
                        .orElseThrow(() ->
                                new IllegalArgumentException(
                                        "Variant does not belong to this product: "
                                                + x.id()
                                )
                        );

                retainedIds.add(v.getId());

            } else {

                v = new ProductVariant();
                v.setProduct(p);
                p.getVariants().add(v);
            }

            Integer oldVariantStock = v.getStockQuantity();

            v.setSku(x.sku().trim());
            v.setVariantName(x.variantName().trim());
            v.setNetQuantity(x.netQuantity());
            v.setQuantityUnit(x.quantityUnit());
            v.setSellingPrice(x.sellingPrice());
            v.setMrp(x.mrp());

            if (x.stockQuantity() != null) {
                v.setStockQuantity(x.stockQuantity());
            } else if (v.getStockQuantity() == null) {
                v.setStockQuantity(0);
            }

            v.setDefaultVariant(Boolean.TRUE.equals(x.defaultVariant()));
            v.setActive(x.active() == null || x.active());

            if (x.availableForSale() != null) {
                v.setAvailableForSale(x.availableForSale());
            } else if (v.getAvailableForSale() == null) {
                v.setAvailableForSale(true);
            }

            v.setCustomerMinOrderQuantity(
                    x.customerMinOrderQuantity() == null
                            ? 1
                            : x.customerMinOrderQuantity()
            );

            v.setCustomerMaxOrderQuantity(
                    x.customerMaxOrderQuantity() == null
                            ? 5
                            : x.customerMaxOrderQuantity()
            );

            v.setMerchantMinOrderQuantity(
                    x.merchantMinOrderQuantity() == null
                            ? 10
                            : x.merchantMinOrderQuantity()
            );

            v.setMerchantMaxOrderQuantity(x.merchantMaxOrderQuantity());

            variantRepo.saveAndFlush(v);

            if (oldVariantStock != null
                    && !Objects.equals(oldVariantStock, v.getStockQuantity())) {

                int before = oldVariantStock;
                int after = v.getStockQuantity();

                inventoryLogService.logStockChange(
                        p.getId(),
                        v.getId(),
                        null,
                        after - before,
                        before,
                        after,
                        "MANUAL_ADJUSTMENT",
                        "Admin updated variant stock (" + v.getVariantName() + ")"
                );
            }

            if (x.optionValues() != null) {

                v.getOptionValues().clear();

                // Flush orphan deletes before inserts hit the variant/attribute unique key.
                variantRepo.flush();

                Set<Long> usedAttributes = new HashSet<>();

                for (var ov : x.optionValues()) {

                    Long attributeId = resolveAttributeId(
                            ov.subcategoryAttributeId(),
                            ov.attributeCode(),
                            attributeIds
                    );

                    if (attributeId == null) {
                        throw new IllegalArgumentException(
                                "Variant option references an unknown attribute"
                        );
                    }

                    if (!usedAttributes.add(attributeId)) {
                        throw new IllegalArgumentException(
                                "Duplicate attribute in variant: " + attributeId
                        );
                    }

                    if (!attributes.containsKey(attributeId)) {
                        throw new IllegalArgumentException(
                                "Invalid variant attribute: " + attributeId
                        );
                    }

                    ProductAttributeOption option =
                            ov.productAttributeOptionId() == null
                                    ? options.values().stream()
                                    .filter(candidate ->
                                            Objects.equals(
                                                    candidate.getSubcategoryAttributeId(),
                                                    attributeId
                                            )
                                                    && ov.optionValue() != null
                                                    && candidate.getOptionValue()
                                                    .equalsIgnoreCase(
                                                            ov.optionValue().trim()
                                                    )
                                    )
                                    .findFirst()
                                    .orElse(null)
                                    : options.get(ov.productAttributeOptionId());

                    if (option == null
                            || !Objects.equals(
                            option.getSubcategoryAttributeId(),
                            attributeId
                    )) {
                        throw new IllegalArgumentException(
                                "Invalid option for attribute: " + attributeId
                        );
                    }

                    ProductVariantOptionValue value =
                            new ProductVariantOptionValue();

                    value.setProductId(p.getId());
                    value.setVariant(v);
                    value.setSubcategoryAttributeId(attributeId);
                    value.setProductAttributeOption(option);

                    v.getOptionValues().add(value);
                }
            }
        }

        for (ProductVariant v : existing) {
            if (!retainedIds.contains(v.getId())) {
                v.setActive(false);
                v.setDefaultVariant(false);
            }
        }

        variantRepo.saveAll(existing);
        variantRepo.flush();
    }

    private static Long resolveAttributeId(
            Long id,
            String code,
            Map<String, Long> attributeIds
    ) {
        if (id != null) {
            return id;
        }

        return code == null ? null : attributeIds.get(code.trim());
    }

    /**
     * Child collections are updated only when their request field is supplied.
     *
     * null      = preserve existing records
     * empty list = intentionally delete existing records
     * non-empty  = replace with supplied records
     */
    private void saveChildren(Product p, ProductRequest r) {

        Map<Long, ProductVariant> variants =
                variantRepo.findByProductIdOrderByIdAsc(p.getId())
                        .stream()
                        .collect(Collectors.toMap(
                                ProductVariant::getId,
                                Function.identity()
                        ));

        // Images
        if (r.images() != null) {

            p.getImages().clear();

            for (var x : r.images()) {

                ProductImage image = new ProductImage();

                image.setProduct(p);
                image.setImageUrl(x.imageUrl());
                image.setImageLabel(x.imageLabel());
                image.setImageType(
                        x.imageType() == null ? "GALLERY" : x.imageType()
                );
                image.setDisplayOrder(
                        x.displayOrder() == null ? 0 : x.displayOrder()
                );

                if (x.variantId() != null) {

                    ProductVariant variant = variants.get(x.variantId());

                    if (variant == null
                            || !variant.getProduct().getId().equals(p.getId())) {

                        throw new IllegalArgumentException(
                                "Image references an invalid product variant"
                        );
                    }

                    image.setVariant(variant);
                }

                p.getImages().add(image);
            }
        }

        // Product features
        // null = preserve existing features
        // empty list = remove all features
        if (r.features() != null) {

            p.getFeatures().clear();

            for (var x : r.features()) {

                if (x.featureText() == null
                        || x.featureText().isBlank()) {
                    continue;
                }

                ProductFeature feature = new ProductFeature();

                feature.setProduct(p);
                feature.setFeatureText(x.featureText().trim());
                feature.setDisplayOrder(
                        x.displayOrder() == null ? 0 : x.displayOrder()
                );

                p.getFeatures().add(feature);
            }
        }

        // Product specifications
        if (r.specifications() != null) {

            p.getSpecifications().clear();

            for (var x : r.specifications()) {

                ProductSpecification s = new ProductSpecification();

                s.setProduct(p);
                s.setSpecificationName(x.specificationName());
                s.setSpecificationValue(x.specificationValue());
                s.setDisplayOrder(
                        x.displayOrder() == null ? 0 : x.displayOrder()
                );

                p.getSpecifications().add(s);
            }
        }

        // Product FAQs
        if (r.productFaqs() != null) {

            p.getFaqs().clear();

            for (var x : r.productFaqs()) {

                ProductFaq faq = new ProductFaq();

                faq.setProduct(p);
                faq.setQuestion(x.question());
                faq.setAnswer(x.answer());
                faq.setDisplayOrder(
                        x.displayOrder() == null ? 0 : x.displayOrder()
                );
                faq.setActive(x.active() == null || x.active());

                p.getFaqs().add(faq);
            }
        }
    }

    @Transactional
    public void delete(Long id) {

        if (!repo.existsById(id)) {
            throw new ResourceNotFoundException("Product not found");
        }

        jdbc.update("DELETE FROM product_offers WHERE product_id=?", id);
        jdbc.update("DELETE FROM product_reviews WHERE product_id=?", id);
        jdbc.update("DELETE FROM homepage_product_placements WHERE product_id=?", id);
        jdbc.update("DELETE FROM homepage_campaign_card_products WHERE product_id=?", id);
        jdbc.update("DELETE FROM product_variant_option_values WHERE product_id=?", id);
        jdbc.update("DELETE FROM product_attribute_options WHERE product_id=?", id);
        jdbc.update("DELETE FROM product_images WHERE product_id=?", id);
        jdbc.update("DELETE FROM product_faqs WHERE product_id=?", id);
        jdbc.update("DELETE FROM product_features WHERE product_id=?", id);
        jdbc.update("DELETE FROM product_specifications WHERE product_id=?", id);
        jdbc.update("DELETE FROM product_variants WHERE product_id=?", id);
        jdbc.update("DELETE FROM products WHERE id=?", id);
    }

    private String slug(String n) {
        return n.toLowerCase()
                .replaceAll("[^a-z0-9]+", "-")
                .replaceAll("^-|-$", "")
                + "-" + System.currentTimeMillis();
    }
}
