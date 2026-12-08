
package com.laviab.backend.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
@Entity
@Table(name = "product_variants")
public class ProductVariant {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @ManyToOne(fetch = FetchType.LAZY, optional = false) @JoinColumn(name = "product_id", nullable = false) private Product product;
    @Column(nullable = false, length = 100, unique = true) private String sku;
    @Column(name = "variant_name", nullable = false, length = 100) private String variantName;
    @Column(name = "net_quantity", precision = 10, scale = 2) private BigDecimal netQuantity;
    @Column(name = "quantity_unit", length = 30) private String quantityUnit;
    @Column(name = "selling_price", nullable = false, precision = 12, scale = 2) private BigDecimal sellingPrice;
    @Column(precision = 12, scale = 2) private BigDecimal mrp;
    @Column(name = "stock_quantity", nullable = false) private Integer stockQuantity = 0;
    @Column(name = "is_default", nullable = false) private Boolean defaultVariant = false;
    @Column(name = "is_active", nullable = false) private Boolean active = true;
    @Column(name = "customer_min_order_quantity", nullable = false) private Integer customerMinOrderQuantity = 1;
    @Column(name = "customer_max_order_quantity", nullable = false) private Integer customerMaxOrderQuantity = 5;
    @Column(name = "merchant_min_order_quantity", nullable = false) private Integer merchantMinOrderQuantity = 10;
    @Column(name = "merchant_max_order_quantity") private Integer merchantMaxOrderQuantity;
    @Column(name = "available_for_sale", nullable = false) private Boolean availableForSale = true;
    @OneToMany(mappedBy = "variant", cascade = CascadeType.ALL, orphanRemoval = true)
private List<ProductVariantOptionValue> optionValues = new ArrayList<>();
    public Long getId() { return id; }
    public String getSku() { return sku; }
    public void setSku(String v) { sku = v; }
    public Product getProduct() { return product; }
    public void setProduct(Product v) { product = v; }
    public String getVariantName() { return variantName; }
    public void setVariantName(String v) { variantName = v; }
    public BigDecimal getNetQuantity() { return netQuantity; }
    public void setNetQuantity(BigDecimal v) { netQuantity = v; }
    public String getQuantityUnit() { return quantityUnit; }
    public void setQuantityUnit(String v) { quantityUnit = v; }
    public BigDecimal getSellingPrice() { return sellingPrice; }
    public void setSellingPrice(BigDecimal v) { sellingPrice = v; }
    public BigDecimal getMrp() { return mrp; }
    public void setMrp(BigDecimal v) { mrp = v; }
    public Integer getStockQuantity() { return stockQuantity; }
    public void setStockQuantity(Integer v) { stockQuantity = v; }
    public Boolean getDefaultVariant() { return defaultVariant; }
    public void setDefaultVariant(Boolean v) { defaultVariant = v; }
    public Boolean getActive() { return active; }
    public void setActive(Boolean v) { active = v; }
    public Integer getCustomerMinOrderQuantity() { return customerMinOrderQuantity; }
    public void setCustomerMinOrderQuantity(Integer v) { customerMinOrderQuantity = v; }
    public Integer getCustomerMaxOrderQuantity() { return customerMaxOrderQuantity; }
    public void setCustomerMaxOrderQuantity(Integer v) { customerMaxOrderQuantity = v; }
    public Integer getMerchantMinOrderQuantity() { return merchantMinOrderQuantity; }
    public void setMerchantMinOrderQuantity(Integer v) { merchantMinOrderQuantity = v; }
    public Integer getMerchantMaxOrderQuantity() { return merchantMaxOrderQuantity; }
    public void setMerchantMaxOrderQuantity(Integer v) { merchantMaxOrderQuantity = v; }
    public Boolean getAvailableForSale() { return availableForSale; }
    public void setAvailableForSale(Boolean v) { availableForSale = v; }
    public List<ProductVariantOptionValue> getOptionValues(){return optionValues;}
public void setOptionValues(List<ProductVariantOptionValue> v){optionValues=v;}
}
