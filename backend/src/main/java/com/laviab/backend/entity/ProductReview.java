package com.laviab.backend.entity;
import jakarta.persistence.*; import java.time.LocalDateTime;
@Entity @Table(name="product_reviews") public class ProductReview {
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) private Long id;
 @ManyToOne(fetch=FetchType.LAZY,optional=false) @JoinColumn(name="product_id") private Product product;
 @ManyToOne(fetch=FetchType.LAZY,optional=false) @JoinColumn(name="customer_id") private User customer;
 @Column(nullable=false,columnDefinition="TINYINT") private Byte rating;
 @Column(nullable=false,length=150) private String title;
 @Column(name="review_text",nullable=false,length=500) private String reviewText;
 @Column(nullable=false,length=20) private String status="PENDING";
 @Column(name="is_verified_purchase",nullable=false) private Boolean verifiedPurchase=false;
 @Column(name="variant_id") private Long variantId;
 @Column(name="variant_name",length=150) private String variantName;
 @Column(name="rejection_reason",length=500) private String rejectionReason;
 @Column(name="created_at",nullable=false,updatable=false) private LocalDateTime createdAt;
 @Column(name="updated_at",nullable=false) private LocalDateTime updatedAt;
 @PrePersist void create(){createdAt=LocalDateTime.now();updatedAt=createdAt;} @PreUpdate void update(){updatedAt=LocalDateTime.now();}
 public Long getId(){return id;} public Product getProduct(){return product;} public void setProduct(Product v){product=v;} public User getCustomer(){return customer;} public void setCustomer(User v){customer=v;} public Byte getRating(){return rating;} public void setRating(Byte v){rating=v;} public String getTitle(){return title;} public void setTitle(String v){title=v;} public String getReviewText(){return reviewText;} public void setReviewText(String v){reviewText=v;} public String getStatus(){return status;} public void setStatus(String v){status=v;} public Boolean getVerifiedPurchase(){return verifiedPurchase;} public void setVerifiedPurchase(Boolean v){verifiedPurchase=v;} public Long getVariantId(){return variantId;} public void setVariantId(Long v){variantId=v;} public String getVariantName(){return variantName;} public void setVariantName(String v){variantName=v;} public String getRejectionReason(){return rejectionReason;} public void setRejectionReason(String v){rejectionReason=v;} public LocalDateTime getCreatedAt(){return createdAt;} public LocalDateTime getUpdatedAt(){return updatedAt;}
}
