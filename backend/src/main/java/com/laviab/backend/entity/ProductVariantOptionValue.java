
package com.laviab.backend.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "product_variant_option_values",
    uniqueConstraints = @UniqueConstraint(
        name = "uk_variant_attribute",
        columnNames = {"variant_id", "subcategory_attribute_id"}
    ))
public class ProductVariantOptionValue {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;

    @Column(name = "product_id", nullable = false) private Long productId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "variant_id", nullable = false) private ProductVariant variant;

    @Column(name = "subcategory_attribute_id", nullable = false) private Long subcategoryAttributeId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "product_attribute_option_id", nullable = false)
    private ProductAttributeOption productAttributeOption;

    @Column(name = "created_at", nullable = false, updatable = false) private LocalDateTime createdAt;

    @PrePersist void onCreate() { createdAt = LocalDateTime.now(); }

    public Long getId() { return id; }
    public Long getProductId() { return productId; }
    public void setProductId(Long v) { productId = v; }
    public ProductVariant getVariant() { return variant; }
    public void setVariant(ProductVariant v) { variant = v; }
    public Long getSubcategoryAttributeId() { return subcategoryAttributeId; }
    public void setSubcategoryAttributeId(Long v) { subcategoryAttributeId = v; }
    public ProductAttributeOption getProductAttributeOption() { return productAttributeOption; }
    public void setProductAttributeOption(ProductAttributeOption v) { productAttributeOption = v; }
    public LocalDateTime getCreatedAt() { return createdAt; }
}
