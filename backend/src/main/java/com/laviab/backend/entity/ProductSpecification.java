package com.laviab.backend.entity;
import jakarta.persistence.*;
@Entity @Table(name="product_specifications") public class ProductSpecification {
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) private Long id; @ManyToOne(fetch=FetchType.LAZY,optional=false) @JoinColumn(name="product_id") private Product product; @Column(name="specification_name",nullable=false,length=150) private String specificationName; @Column(name="specification_value",nullable=false,length=500) private String specificationValue; @Column(name="display_order",nullable=false) private Integer displayOrder=0;
 public Long getId(){return id;} public Product getProduct(){return product;} public void setProduct(Product v){product=v;} public String getSpecificationName(){return specificationName;} public void setSpecificationName(String v){specificationName=v;} public String getSpecificationValue(){return specificationValue;} public void setSpecificationValue(String v){specificationValue=v;} public Integer getDisplayOrder(){return displayOrder;} public void setDisplayOrder(Integer v){displayOrder=v;}
}
