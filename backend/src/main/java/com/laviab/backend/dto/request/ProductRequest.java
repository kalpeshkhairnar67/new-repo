
package com.laviab.backend.dto.request;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.util.List;

public record ProductRequest(
        @NotNull Long categoryId,
        Long subcategoryId,
        Long brandId,

        @NotBlank @Size(max = 200) String name,
        @NotBlank String description,
        String about,
        String suitableFor,
        @Positive Integer shelfLifeMonths,
        String countryOfOrigin,

        // Delivery, returns and replacement
        Boolean returnable,
        Integer returnWindowDays,
        Boolean replaceable,
        Integer replacementWindowDays,
        Boolean freeDelivery,
        Boolean codAvailable,

        Boolean active,
        Boolean availableForSale,
        Boolean hasVariants,

        // Pricing and inventory
        String sku,
        @Positive BigDecimal mrp,
        @Positive BigDecimal sellingPrice,
        @PositiveOrZero Integer stockQuantity,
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

        // Variants and attribute options
        List<@Valid VariantRequest> variants,
        List<@Valid AttributeOptionRequest> attributeOptions,
        List<@Valid VariantAttributeRequest> variantAttributes,

        // Product images, features, specifications and FAQs
        List<@Valid ImageRequest> images,
        List<@Valid FeatureRequest> features,
        List<@Valid SpecificationRequest> specifications,
        List<@Valid FaqRequest> productFaqs
) {

    public record VariantRequest(
        Long id,
        @NotBlank String sku,
        @NotBlank String variantName,
        BigDecimal netQuantity,
        String quantityUnit,
        @NotNull @Positive BigDecimal sellingPrice,
        @NotNull @Positive BigDecimal mrp,
        @PositiveOrZero Integer stockQuantity,
        Boolean defaultVariant,
        Boolean active,
        Boolean availableForSale,
        Integer customerMinOrderQuantity,
        Integer customerMaxOrderQuantity,
        Integer merchantMinOrderQuantity,
        Integer merchantMaxOrderQuantity,
        List<@Valid VariantOptionRequest> optionValues
    ) {}

    public record AttributeOptionRequest(
        Long subcategoryAttributeId,
        String attributeCode,
        @NotBlank String optionValue,
        String optionLabel,
        String colorCode,
        @Size(max = 1000) String imageUrl,
        Integer displayOrder,
        Boolean active
    ) {}

    public record VariantOptionRequest(
        Long subcategoryAttributeId,
        String attributeCode,
        Long productAttributeOptionId,
        String optionValue
    ) {}

    public record VariantAttributeRequest(
        Long id,
        String attributeCode,
        String attributeName,
        String inputType,
        Boolean required,
        Integer displayOrder,
        Boolean active,
        Boolean delete
    ) {}

    public record ImageRequest(
        @NotBlank String imageUrl,
        String imageLabel,
        String imageType,
        Integer displayOrder,
        Long variantId
    ) {}

    public record FeatureRequest(
        @NotBlank String featureText,
        Integer displayOrder
    ) {}

    public record SpecificationRequest(
        @NotBlank String specificationName,
        @NotBlank String specificationValue,
        Integer displayOrder
    ) {}

    public record FaqRequest(
        @NotBlank @Size(max = 500) String question,
        @NotBlank String answer,
        Integer displayOrder,
        Boolean active
    ) {}
}
