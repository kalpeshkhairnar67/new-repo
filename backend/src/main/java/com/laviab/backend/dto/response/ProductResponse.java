
package com.laviab.backend.dto.response;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public record ProductResponse(
    Long id,
    Long categoryId,
    Long subcategoryId,
    Long brandId,

    String name,
    String slug,
    String description,
    String about,
    String suitableFor,
    Integer shelfLifeMonths,
    String imageUrl,
    String countryOfOrigin,

    // Delivery, returns and replacement
    Boolean returnable,
    Integer returnWindowDays,
    Boolean replaceable,
    Integer replacementWindowDays,
    Boolean freeDelivery,

    Boolean active,
    Boolean availableForSale,
    LocalDateTime createdAt,
    LocalDateTime updatedAt,

    // Pricing and inventory
    Boolean hasVariants,
    String sku,
    BigDecimal mrp,
    BigDecimal sellingPrice,
    Integer stockQuantity,
    Integer customerMinOrderQuantity,
    Integer customerMaxOrderQuantity,
    Integer merchantMinOrderQuantity,
    Integer merchantMaxOrderQuantity,

    // Product information
    String ingredients,
    String howToUse,
    String precautions,
    String storageInstructions,
    String manufacturedBy,
    String marketedBy,
    String manufacturingPlace,
    BigDecimal productLength,
    BigDecimal productWidth,
    BigDecimal productHeight,
    String dimensionUnit,
    BigDecimal productWeight,
    String weightUnit,
    String hsnCode,
    Boolean codAvailable,

    List<VariantResponse> variants,
    List<AttributeOptionResponse> attributeOptions,
    List<ImageResponse> images,
    List<FeatureResponse> features,
    List<SpecificationResponse> specifications,
    List<FaqResponse> productFaqs
) {

    public record VariantResponse(
        Long id,
        String sku,
        String variantName,
        BigDecimal netQuantity,
        String quantityUnit,
        BigDecimal sellingPrice,
        BigDecimal mrp,
        Integer stockQuantity,
        Boolean defaultVariant,
        Boolean active,
        Integer customerMinOrderQuantity,
        Integer customerMaxOrderQuantity,
        Integer merchantMinOrderQuantity,
        Integer merchantMaxOrderQuantity,
        Boolean availableForSale,
        List<VariantOptionResponse> optionValues
    ) {}

    public record AttributeOptionResponse(
        Long id,
        Long subcategoryAttributeId,
        String optionValue,
        String optionLabel,
        String colorCode,
        String imageUrl,
        Integer displayOrder,
        Boolean active
    ) {}

    public record VariantOptionResponse(
        Long subcategoryAttributeId,
        Long productAttributeOptionId,
        String attributeCode,
        String attributeName,
        String optionValue,
        String optionLabel,
        String colorCode,
        String imageUrl
    ) {}

    public record ImageResponse(
        Long id,
        String imageUrl,
        String imageLabel,
        String imageType,
        Integer displayOrder,
        Long variantId
    ) {}

    public record FeatureResponse(
        Long id,
        String featureText,
        Integer displayOrder
    ) {}

    public record SpecificationResponse(
        Long id,
        String specificationName,
        String specificationValue,
        Integer displayOrder
    ) {}

    public record FaqResponse(
        Long id,
        String question,
        String answer,
        Integer displayOrder,
        Boolean active
    ) {}
}
