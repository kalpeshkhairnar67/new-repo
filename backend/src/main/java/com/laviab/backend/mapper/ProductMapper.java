
package com.laviab.backend.mapper;

import com.laviab.backend.dto.request.ProductRequest;
import com.laviab.backend.dto.response.ProductResponse;
import com.laviab.backend.entity.*;
import com.laviab.backend.repository.SubcategoryVariantAttributeRepository;
import org.springframework.stereotype.Component;

import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

@Component
public class ProductMapper {

    private final SubcategoryVariantAttributeRepository attributeRepo;

    public ProductMapper(SubcategoryVariantAttributeRepository attributeRepo) {
        this.attributeRepo = attributeRepo;
    }

    public ProductResponse toResponse(Product p) {

        Map<Long, SubcategoryVariantAttribute> attributes = attributeRepo
            .findBySubcategoryIdAndActiveTrueOrderByDisplayOrderAsc(
                p.getSubcategoryId()
            )
            .stream()
            .collect(Collectors.toMap(
                SubcategoryVariantAttribute::getId,
                Function.identity()
            ));

        String image = p.getImages().stream()
            .filter(x -> "MAIN".equals(x.getImageType()))
            .findFirst()
            .map(ProductImage::getImageUrl)
            .orElseGet(() -> p.getImages().stream()
                .findFirst()
                .map(ProductImage::getImageUrl)
                .orElse(null));

        var images = p.getImages().stream()
            .map(x -> new ProductResponse.ImageResponse(
                x.getId(),
                x.getImageUrl(),
                x.getImageLabel(),
                x.getImageType(),
                x.getDisplayOrder(),
                x.getVariant() == null ? null : x.getVariant().getId()
            ))
            .collect(Collectors.toList());

        var features = p.getFeatures().stream()
            .map(x -> new ProductResponse.FeatureResponse(
                x.getId(),
                x.getFeatureText(),
                x.getDisplayOrder()
            ))
            .collect(Collectors.toList());

        var specs = p.getSpecifications().stream()
            .map(x -> new ProductResponse.SpecificationResponse(
                x.getId(),
                x.getSpecificationName(),
                x.getSpecificationValue(),
                x.getDisplayOrder()
            ))
            .collect(Collectors.toList());

        var faqs = p.getFaqs().stream()
            .filter(x -> Boolean.TRUE.equals(x.getActive()))
            .map(x -> new ProductResponse.FaqResponse(
                x.getId(),
                x.getQuestion(),
                x.getAnswer(),
                x.getDisplayOrder(),
                x.getActive()
            ))
            .collect(Collectors.toList());

        var options = p.getAttributeOptions().stream()
            .map(x -> new ProductResponse.AttributeOptionResponse(
                x.getId(),
                x.getSubcategoryAttributeId(),
                x.getOptionValue(),
                x.getOptionLabel(),
                x.getColorCode(),
                x.getImageUrl(),
                x.getDisplayOrder(),
                x.getActive()
            ))
            .collect(Collectors.toList());

        var variants = p.getVariants().stream()
            .map(v -> new ProductResponse.VariantResponse(
                v.getId(),
                v.getSku(),
                v.getVariantName(),
                v.getNetQuantity(),
                v.getQuantityUnit(),
                v.getSellingPrice(),
                v.getMrp(),
                v.getStockQuantity(),
                v.getDefaultVariant(),
                v.getActive(),
                v.getCustomerMinOrderQuantity(),
                v.getCustomerMaxOrderQuantity(),
                v.getMerchantMinOrderQuantity(),
                v.getMerchantMaxOrderQuantity(),
                v.getAvailableForSale(),
                v.getOptionValues().stream().map(o -> {
                    ProductAttributeOption a = o.getProductAttributeOption();

                    SubcategoryVariantAttribute attribute =
                        attributes.get(o.getSubcategoryAttributeId());

                    return new ProductResponse.VariantOptionResponse(
                        o.getSubcategoryAttributeId(),
                        a.getId(),
                        attribute == null ? null : attribute.getAttributeCode(),
                        attribute == null ? null : attribute.getAttributeName(),
                        a.getOptionValue(),
                        a.getOptionLabel(),
                        a.getColorCode(),
                        a.getImageUrl()
                    );
                }).collect(Collectors.toList())
            ))
            .collect(Collectors.toList());

        return new ProductResponse(
            p.getId(),
            p.getCategoryId(),
            p.getSubcategoryId(),
            p.getBrandId(),

            p.getName(),
            p.getSlug(),
            p.getDescription(),
            p.getAbout(),
            p.getSuitableFor(),
            p.getShelfLifeMonths(),
            image,
            p.getCountryOfOrigin(),

            p.getReturnable(),
            p.getReturnWindowDays(),
            p.getReplaceable(),
            p.getReplacementWindowDays(),
            p.getFreeDelivery(),

            p.getActive(),
            p.getAvailableForSale(),
            p.getCreatedAt(),
            p.getUpdatedAt(),

            p.getHasVariants(),
            p.getSku(),
            p.getMrp(),
            p.getSellingPrice(),
            p.getStockQuantity(),
            p.getCustomerMinOrderQuantity(),
            p.getCustomerMaxOrderQuantity(),
            p.getMerchantMinOrderQuantity(),
            p.getMerchantMaxOrderQuantity(),

            p.getIngredients(),
            p.getHowToUse(),
            p.getPrecautions(),
            p.getStorageInstructions(),
            p.getManufacturedBy(),
            p.getMarketedBy(),
            p.getManufacturingPlace(),
            p.getProductLength(),
            p.getProductWidth(),
            p.getProductHeight(),
            p.getDimensionUnit(),
            p.getProductWeight(),
            p.getWeightUnit(),
            p.getHsnCode(),
            p.getCodAvailable(),

            variants,
            options,
            images,
            features,
            specs,
            faqs
        );
    }

    public Product from(ProductRequest r) {
        Product p = new Product();
        copy(p, r);
        return p;
    }

    public void copy(Product p, ProductRequest r) {

        p.setCategoryId(r.categoryId());
        p.setSubcategoryId(r.subcategoryId());
        p.setBrandId(r.brandId());

        p.setName(r.name().trim());
        p.setDescription(r.description().trim());
        p.setAbout(r.about());

        p.setSuitableFor(r.suitableFor());
        p.setShelfLifeMonths(r.shelfLifeMonths());
        p.setCountryOfOrigin(r.countryOfOrigin());

        p.setHasVariants(Boolean.TRUE.equals(r.hasVariants()));

        p.setSku(r.sku());
        p.setMrp(r.mrp());
        p.setSellingPrice(r.sellingPrice());

        p.setStockQuantity(
            r.stockQuantity() == null ? 0 : r.stockQuantity()
        );

        p.setCustomerMinOrderQuantity(
            r.customerMinOrderQuantity() == null
                ? 1 : r.customerMinOrderQuantity()
        );

        p.setCustomerMaxOrderQuantity(
            r.customerMaxOrderQuantity() == null
                ? 5 : r.customerMaxOrderQuantity()
        );

        p.setMerchantMinOrderQuantity(
            r.merchantMinOrderQuantity() == null
                ? 10 : r.merchantMinOrderQuantity()
        );

        p.setMerchantMaxOrderQuantity(r.merchantMaxOrderQuantity());

        // Product information
        p.setIngredients(r.ingredients());
        p.setHowToUse(r.howToUse());
        p.setPrecautions(r.precautions());
        p.setStorageInstructions(r.storageInstructions());

        p.setManufacturedBy(r.manufacturedBy());
        p.setMarketedBy(r.marketedBy());
        p.setManufacturingPlace(r.manufacturingPlace());

        p.setProductLength(r.productLength());
        p.setProductWidth(r.productWidth());
        p.setProductHeight(r.productHeight());
        p.setDimensionUnit(r.dimensionUnit());

        p.setProductWeight(r.productWeight());
        p.setWeightUnit(r.weightUnit());
        p.setHsnCode(r.hsnCode());

        // Returns and replacement are independent.
        p.setReturnable(
            Boolean.TRUE.equals(r.returnable())
        );

        p.setReturnWindowDays(
            r.returnWindowDays() == null ? 0 : r.returnWindowDays()
        );

        p.setReplaceable(
            Boolean.TRUE.equals(r.replaceable())
        );

        p.setReplacementWindowDays(
            r.replacementWindowDays() == null
                ? 0 : r.replacementWindowDays()
        );

        p.setFreeDelivery(
            r.freeDelivery() == null || r.freeDelivery()
        );

        p.setCodAvailable(
            r.codAvailable() == null || r.codAvailable()
        );

        p.setActive(
            r.active() == null || r.active()
        );

        if (r.availableForSale() != null) {
            p.setAvailableForSale(r.availableForSale());
        }
    }
}
