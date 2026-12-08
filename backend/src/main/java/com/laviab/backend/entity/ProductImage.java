package com.laviab.backend.entity;
import jakarta.persistence.*;
@Entity @Table(name="product_images")
public class ProductImage {
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) private Long id;
 @ManyToOne(fetch=FetchType.LAZY,optional=false) @JoinColumn(name="product_id") private Product product;
 @ManyToOne(fetch=FetchType.LAZY) @JoinColumn(name="variant_id") private ProductVariant variant;
 @Column(name="image_url",nullable=false,length=1000) private String imageUrl;
 @Column(name="image_label",length=150) private String imageLabel;
 @Column(name="image_type",nullable=false,length=20) private String imageType="GALLERY";
 @Column(name="display_order",nullable=false) private Integer displayOrder=0;
 public Long getId(){return id;} public Product getProduct(){return product;} public void setProduct(Product v){product=v;} public ProductVariant getVariant(){return variant;} public void setVariant(ProductVariant v){variant=v;} public String getImageUrl(){return imageUrl;} public void setImageUrl(String v){imageUrl=v;} public String getImageLabel(){return imageLabel;} public void setImageLabel(String v){imageLabel=v;} public String getImageType(){return imageType;} public void setImageType(String v){imageType=v;} public Integer getDisplayOrder(){return displayOrder;} public void setDisplayOrder(Integer v){displayOrder=v;}
}
