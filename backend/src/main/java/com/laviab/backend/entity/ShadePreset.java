package com.laviab.backend.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "shade_presets")
public class ShadePreset {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "category_tag", nullable = false, length = 30)
    private String categoryTag;

    @Column(name = "shade_name", nullable = false, length = 100)
    private String shadeName;

    @Column(name = "hex_code", nullable = false, length = 7)
    private String hexCode;

    @Column(name = "display_order", nullable = false)
    private Integer displayOrder = 0;

    @Column(name = "is_active", nullable = false)
    private Boolean isActive = true;

    public Long getId() { return id; }
    public String getCategoryTag() { return categoryTag; }
    public void setCategoryTag(String categoryTag) { this.categoryTag = categoryTag; }
    public String getShadeName() { return shadeName; }
    public void setShadeName(String shadeName) { this.shadeName = shadeName; }
    public String getHexCode() { return hexCode; }
    public void setHexCode(String hexCode) { this.hexCode = hexCode; }
    public Integer getDisplayOrder() { return displayOrder; }
    public void setDisplayOrder(Integer displayOrder) { this.displayOrder = displayOrder; }
    public Boolean getIsActive() { return isActive; }
    public void setIsActive(Boolean isActive) { this.isActive = isActive; }
}
