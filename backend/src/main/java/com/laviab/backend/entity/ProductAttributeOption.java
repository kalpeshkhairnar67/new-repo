
package com.laviab.backend.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "product_attribute_options",
    uniqueConstraints = @UniqueConstraint(
        name = "uk_product_attribute_option",
        columnNames = {"product_id", "subcategory_attribute_id", "option_value"}
    ))
public class ProductAttributeOption {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "product_id", nullable = false) private Product product;

    @Column(name = "subcategory_attribute_id", nullable = false) private Long subcategoryAttributeId;

    @Column(name = "option_value", nullable = false, length = 150) private String optionValue;
    @Column(name = "option_label", length = 150) private String optionLabel;
    @Column(name = "color_code", length = 20) private String colorCode;
    @Column(name = "option_image_url", length = 1000) private String imageUrl;
    @Column(name = "display_order", nullable = false) private Integer displayOrder = 0;
    @Column(name = "is_active", nullable = false) private Boolean active = true;

    @Column(name = "created_at", nullable = false, updatable = false) private LocalDateTime createdAt;
    @Column(name = "updated_at", nullable = false) private LocalDateTime updatedAt;

    @PrePersist void onCreate() { createdAt = LocalDateTime.now(); updatedAt = createdAt; }
    @PreUpdate void onUpdate() { updatedAt = LocalDateTime.now(); }

    public Long getId() { return id; }
    public Product getProduct() { return product; }
    public void setProduct(Product v) { product = v; }
    public Long getSubcategoryAttributeId() { return subcategoryAttributeId; }
    public void setSubcategoryAttributeId(Long v) { subcategoryAttributeId = v; }
    public String getOptionValue() { return optionValue; }
    public void setOptionValue(String v) { optionValue = v; }
    public String getOptionLabel() { return optionLabel; }
    public void setOptionLabel(String v) { optionLabel = v; }
    public String getColorCode() { return colorCode; }
    public void setColorCode(String v) { colorCode = v; }
    public String getImageUrl() { return imageUrl; }
    public void setImageUrl(String v) { imageUrl = v; }
    public Integer getDisplayOrder() { return displayOrder; }
    public void setDisplayOrder(Integer v) { displayOrder = v; }
    public Boolean getActive() { return active; }
    public void setActive(Boolean v) { active = v; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
}
