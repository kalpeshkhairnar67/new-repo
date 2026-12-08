
package com.laviab.backend.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "subcategory_variant_attributes",
    uniqueConstraints = @UniqueConstraint(
        name = "uk_subcategory_attribute_code",
        columnNames = {"subcategory_id", "attribute_code"}
    ))
public class SubcategoryVariantAttribute {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;

    @Column(name = "subcategory_id", nullable = false) private Long subcategoryId;

    @Column(name = "attribute_code", nullable = false, length = 80) private String attributeCode;
    @Column(name = "attribute_name", nullable = false, length = 120) private String attributeName;
    @Column(name = "input_type", nullable = false, length = 30) private String inputType = "SELECT";

    @Column(name = "is_required", nullable = false) private Boolean required = false;
    @Column(name = "display_order", nullable = false) private Integer displayOrder = 0;
    @Column(name = "is_active", nullable = false) private Boolean active = true;

    @Column(name = "created_at", nullable = false, updatable = false) private LocalDateTime createdAt;
    @Column(name = "updated_at", nullable = false) private LocalDateTime updatedAt;

    @PrePersist void onCreate() { createdAt = LocalDateTime.now(); updatedAt = createdAt; }
    @PreUpdate void onUpdate() { updatedAt = LocalDateTime.now(); }

    public Long getId() { return id; }
    public Long getSubcategoryId() { return subcategoryId; }
    public void setSubcategoryId(Long v) { subcategoryId = v; }
    public String getAttributeCode() { return attributeCode; }
    public void setAttributeCode(String v) { attributeCode = v; }
    public String getAttributeName() { return attributeName; }
    public void setAttributeName(String v) { attributeName = v; }
    public String getInputType() { return inputType; }
    public void setInputType(String v) { inputType = v; }
    public Boolean getRequired() { return required; }
    public void setRequired(Boolean v) { required = v; }
    public Integer getDisplayOrder() { return displayOrder; }
    public void setDisplayOrder(Integer v) { displayOrder = v; }
    public Boolean getActive() { return active; }
    public void setActive(Boolean v) { active = v; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
}
