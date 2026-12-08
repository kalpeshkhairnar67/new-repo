
package com.laviab.backend.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "products")
public class Product {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "brand_id")
    private Long brandId;

    @Column(name = "category_id", nullable = false)
    private Long categoryId;

    @Column(name = "subcategory_id")
    private Long subcategoryId;

    @Column(nullable = false, length = 200)
    private String name;

    @Column(nullable = false, length = 220, unique = true)
    private String slug;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String description;

    @Column(name = "suitable_for", length = 500)
    private String suitableFor;

    @Column(name = "shelf_life_months")
    private Integer shelfLifeMonths;

    @Column(name = "country_of_origin", length = 100)
    private String countryOfOrigin;

    // Product-level stock for products without variants.
    // For products with variants, stock is calculated
    // from the individual variant stock quantities.
    @Column(name = "stock_quantity", nullable = false)
    private Integer stockQuantity = 0;

    @Column(name = "customer_min_order_quantity", nullable = false)
    private Integer customerMinOrderQuantity = 1;

    @Column(name = "customer_max_order_quantity", nullable = false)
    private Integer customerMaxOrderQuantity = 5;

    @Column(name = "merchant_min_order_quantity", nullable = false)
    private Integer merchantMinOrderQuantity = 10;

    @Column(name = "merchant_max_order_quantity")
    private Integer merchantMaxOrderQuantity;

    // Determines whether this product uses purchasable variants.
    @Column(name = "has_variants", nullable = false)
    private Boolean hasVariants = false;

    // Product information
    @Column(name = "ingredients", columnDefinition = "TEXT")
    private String ingredients;

    @Column(name = "manufactured_by", length = 200)
    private String manufacturedBy;

    @Column(name = "marketed_by", length = 200)
    private String marketedBy;

    @Column(name = "manufacturing_place", length = 255)
    private String manufacturingPlace;

    // Dimensions
    @Column(name = "product_length")
    private java.math.BigDecimal productLength;

    @Column(name = "product_width")
    private java.math.BigDecimal productWidth;

    @Column(name = "product_height")
    private java.math.BigDecimal productHeight;

    @Column(name = "dimension_unit", length = 20)
    private String dimensionUnit;

    // Weight
    @Column(name = "product_weight")
    private java.math.BigDecimal productWeight;

    @Column(name = "weight_unit", length = 20)
    private String weightUnit;

    // Regulatory information
    @Column(name = "hsn_code", length = 20)
    private String hsnCode;

    // Delivery and return settings
    @Column(name = "is_returnable", nullable = false)
    private Boolean returnable = false;

    @Column(name = "return_window_days", nullable = false)
    private Integer returnWindowDays = 0;

    @Column(name = "is_free_delivery", nullable = false)
    private Boolean freeDelivery = true;

    @Column(name = "cod_available", nullable = false)
    private Boolean codAvailable = true;

    // Product visibility
    @Column(name = "is_active", nullable = false)
    private Boolean active = true;

    @Column(name = "available_for_sale", nullable = false)
    private Boolean availableForSale = true;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    // Product variants
    @OneToMany(
        mappedBy = "product",
        cascade = CascadeType.ALL,
        orphanRemoval = true
    )
    @OrderBy("id ASC")
    private List<ProductVariant> variants = new ArrayList<>();

    @Column(name = "sku", length = 100)
private String sku;

@Column(name = "mrp", precision = 12, scale = 2)
private java.math.BigDecimal mrp;

@Column(name = "selling_price", precision = 12, scale = 2)
private java.math.BigDecimal sellingPrice;

    // Product images
    @OneToMany(
        mappedBy = "product",
        cascade = CascadeType.ALL,
        orphanRemoval = true,
        fetch = FetchType.LAZY
    )
    @OrderBy("displayOrder ASC")
    private List<ProductImage> images = new ArrayList<>();

    @Column(name = "about", columnDefinition = "TEXT")
private String about;

@Column(name = "how_to_use", columnDefinition = "TEXT")
private String howToUse;

@Column(name = "precautions", columnDefinition = "TEXT")
private String precautions;

@Column(name = "storage_instructions", columnDefinition = "TEXT")
private String storageInstructions;

@Column(name = "is_replaceable", nullable = false)
private Boolean replaceable = false;

@Column(name = "replacement_window_days", nullable = false)
private Integer replacementWindowDays = 0;



  // Product features
@OneToMany(
    mappedBy = "product",
    cascade = CascadeType.ALL,
    orphanRemoval = true
)
@OrderBy("displayOrder ASC")
private List<ProductFeature> features = new ArrayList<>();

    // Flexible product specifications
    @OneToMany(
        mappedBy = "product",
        cascade = CascadeType.ALL,
        orphanRemoval = true
    )
    @OrderBy("displayOrder ASC")
    private List<ProductSpecification> specifications = new ArrayList<>();

    @OneToMany(mappedBy = "product", cascade = CascadeType.ALL, orphanRemoval = true)
@OrderBy("displayOrder ASC") private List<ProductAttributeOption> attributeOptions = new ArrayList<>();

    @OneToMany(
    mappedBy = "product",
    cascade = CascadeType.ALL,
    orphanRemoval = true
)
@OrderBy("displayOrder ASC")
private List<ProductFaq> faqs = new ArrayList<>();
    @PrePersist
    void onCreate() {
        createdAt = LocalDateTime.now();
        updatedAt = createdAt;
    }

    @PreUpdate
    void onUpdate() {
        updatedAt = LocalDateTime.now();
    }

    // Basic getters and setters

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Long getBrandId() {
        return brandId;
    }

    public void setBrandId(Long brandId) {
        this.brandId = brandId;
    }

    public Long getCategoryId() {
        return categoryId;
    }

    public void setCategoryId(Long categoryId) {
        this.categoryId = categoryId;
    }

    public Long getSubcategoryId() {
        return subcategoryId;
    }   

    public List<ProductFaq> getFaqs() {
    return faqs;
}

public void setFaqs(List<ProductFaq> faqs) {
    this.faqs = faqs;
}

    public void setSubcategoryId(Long subcategoryId) {
        this.subcategoryId = subcategoryId;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getSlug() {
        return slug;
    }

    public void setSlug(String slug) {
        this.slug = slug;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public String getSuitableFor() {
        return suitableFor;
    }

    public void setSuitableFor(String suitableFor) {
        this.suitableFor = suitableFor;
    }

    public Integer getShelfLifeMonths() {
        return shelfLifeMonths;
    }

    public void setShelfLifeMonths(Integer shelfLifeMonths) {
        this.shelfLifeMonths = shelfLifeMonths;
    }

    public String getCountryOfOrigin() {
        return countryOfOrigin;
    }

    public void setCountryOfOrigin(String countryOfOrigin) {
        this.countryOfOrigin = countryOfOrigin;
    }

    public Integer getStockQuantity() {
        return stockQuantity;
    }

    public void setStockQuantity(Integer stockQuantity) {
        this.stockQuantity = stockQuantity;
    }

    public Integer getCustomerMinOrderQuantity() {
        return customerMinOrderQuantity;
    }

    public void setCustomerMinOrderQuantity(Integer customerMinOrderQuantity) {
        this.customerMinOrderQuantity = customerMinOrderQuantity;
    }

    public Integer getCustomerMaxOrderQuantity() {
        return customerMaxOrderQuantity;
    }

    public void setCustomerMaxOrderQuantity(Integer customerMaxOrderQuantity) {
        this.customerMaxOrderQuantity = customerMaxOrderQuantity;
    }

    public Integer getMerchantMinOrderQuantity() {
        return merchantMinOrderQuantity;
    }

    public void setMerchantMinOrderQuantity(Integer merchantMinOrderQuantity) {
        this.merchantMinOrderQuantity = merchantMinOrderQuantity;
    }

    public Integer getMerchantMaxOrderQuantity() {
        return merchantMaxOrderQuantity;
    }

    public void setMerchantMaxOrderQuantity(Integer merchantMaxOrderQuantity) {
        this.merchantMaxOrderQuantity = merchantMaxOrderQuantity;
    }

    public Boolean getHasVariants() {
        return hasVariants;
    }

    public void setHasVariants(Boolean hasVariants) {
        this.hasVariants = hasVariants;
    }

    public String getIngredients() {
        return ingredients;
    }

    public String getSku(){return sku;}
public void setSku(String v){sku=v;}
public java.math.BigDecimal getMrp(){return mrp;}
public void setMrp(java.math.BigDecimal v){mrp=v;}
public java.math.BigDecimal getSellingPrice(){return sellingPrice;}
public void setSellingPrice(java.math.BigDecimal v){sellingPrice=v;}
    public void setIngredients(String ingredients) {
        this.ingredients = ingredients;
    }

    public String getManufacturedBy() {
        return manufacturedBy;
    }

    public void setManufacturedBy(String manufacturedBy) {
        this.manufacturedBy = manufacturedBy;
    }

    public String getMarketedBy() {
        return marketedBy;
    }

    public void setMarketedBy(String marketedBy) {
        this.marketedBy = marketedBy;
    }

    public String getManufacturingPlace() {
        return manufacturingPlace;
    }

    public void setManufacturingPlace(String manufacturingPlace) {
        this.manufacturingPlace = manufacturingPlace;
    }

    public java.math.BigDecimal getProductLength() {
        return productLength;
    }

    public void setProductLength(java.math.BigDecimal productLength) {
        this.productLength = productLength;
    }

    public java.math.BigDecimal getProductWidth() {
        return productWidth;
    }

    public void setProductWidth(java.math.BigDecimal productWidth) {
        this.productWidth = productWidth;
    }

    public java.math.BigDecimal getProductHeight() {
        return productHeight;
    }

    public void setProductHeight(java.math.BigDecimal productHeight) {
        this.productHeight = productHeight;
    }

    public String getDimensionUnit() {
        return dimensionUnit;
    }

    public void setDimensionUnit(String dimensionUnit) {
        this.dimensionUnit = dimensionUnit;
    }

    public java.math.BigDecimal getProductWeight() {
        return productWeight;
    }

    public void setProductWeight(java.math.BigDecimal productWeight) {
        this.productWeight = productWeight;
    }

    public String getWeightUnit() {
        return weightUnit;
    }

    public void setWeightUnit(String weightUnit) {
        this.weightUnit = weightUnit;
    }

    public String getHsnCode() {
        return hsnCode;
    }

    public void setHsnCode(String hsnCode) {
        this.hsnCode = hsnCode;
    }

    public Boolean getReturnable() {
        return returnable;
    }

    public void setReturnable(Boolean returnable) {
        this.returnable = returnable;
    }

    public Integer getReturnWindowDays() {
        return returnWindowDays;
    }

    public void setReturnWindowDays(Integer returnWindowDays) {
        this.returnWindowDays = returnWindowDays;
    }

    public Boolean getFreeDelivery() {
        return freeDelivery;
    }

    public void setFreeDelivery(Boolean freeDelivery) {
        this.freeDelivery = freeDelivery;
    }

    public Boolean getCodAvailable() {
        return codAvailable;
    }

    public void setCodAvailable(Boolean codAvailable) {
        this.codAvailable = codAvailable;
    }

    public Boolean getActive() {
        return active;
    }

    public void setActive(Boolean active) {
        this.active = active;
    }

    public Boolean getAvailableForSale() {
        return availableForSale;
    }

    public void setAvailableForSale(Boolean availableForSale) {
        this.availableForSale = availableForSale;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }

    public List<ProductVariant> getVariants() {
        return variants;
    }

    public void setVariants(List<ProductVariant> variants) {
        this.variants = variants;
    }

    public List<ProductImage> getImages() {
        return images;
    }

    public void setImages(List<ProductImage> images) {
        this.images = images;
    }

   public List<ProductFeature> getFeatures() {
    return features;
}

public void setFeatures(List<ProductFeature> features) {
    this.features = features;
}
    public List<ProductSpecification> getSpecifications() {
        return specifications;
    }

    public void setSpecifications(List<ProductSpecification> specifications) {
        this.specifications = specifications;
    }

    public List<ProductAttributeOption> getAttributeOptions(){return attributeOptions;}
public void setAttributeOptions(List<ProductAttributeOption> v){attributeOptions=v;}


public String getAbout() {
    return about;
}

public void setAbout(String about) {
    this.about = about;
}

public String getHowToUse() {
    return howToUse;
}

public void setHowToUse(String howToUse) {
    this.howToUse = howToUse;
}

public String getPrecautions() {
    return precautions;
}

public void setPrecautions(String precautions) {
    this.precautions = precautions;
}

public String getStorageInstructions() {
    return storageInstructions;
}

public void setStorageInstructions(String storageInstructions) {
    this.storageInstructions = storageInstructions;
}

public Boolean getReplaceable() {
    return replaceable;
}

public void setReplaceable(Boolean replaceable) {
    this.replaceable = replaceable;
}

public Integer getReplacementWindowDays() {
    return replacementWindowDays;
}

public void setReplacementWindowDays(Integer replacementWindowDays) {
    this.replacementWindowDays = replacementWindowDays;
}
}
