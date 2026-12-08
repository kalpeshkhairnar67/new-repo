
package com.laviab.backend.service.chatbot;

import com.laviab.backend.service.chatbot.tools.FaqToolService;
import com.laviab.backend.service.chatbot.tools.PolicyToolService;
import com.laviab.backend.service.chatbot.tools.ProductToolService;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class LiveBusinessContextBuilderService {

    public String buildProductContext(
            List<ProductToolService.ProductDetails> products
    ) {
        if (products == null || products.isEmpty()) {
            return "";
        }

        StringBuilder context = new StringBuilder();

        context.append("LIVE PRODUCT INFORMATION FROM MYSQL\n");

        for (ProductToolService.ProductDetails product : products) {
            context.append("\nProduct ID: ")
                    .append(product.id());

            append(context, "Name", product.name());
            append(context, "Description", product.description());
            append(context, "About", product.about());
            append(context, "Suitable for", product.suitableFor());
            append(context, "Ingredients", product.ingredients());
            append(context, "How to use", product.howToUse());
            append(context, "Precautions", product.precautions());
            append(
                    context,
                    "Storage instructions",
                    product.storageInstructions()
            );

            append(context, "Selling price", product.sellingPrice());
            append(context, "MRP", product.mrp());

            context.append("\nAvailable for purchase: ")
                    .append(product.available() ? "Yes" : "No");

            context.append("\nHas variants: ")
                    .append(product.hasVariants() ? "Yes" : "No");

            append(
                    context,
                    "Minimum order quantity",
                    product.minimumOrderQuantity()
            );

            append(
                    context,
                    "Maximum order quantity",
                    product.maximumOrderQuantity()
            );

            if (product.variants() != null
                    && !product.variants().isEmpty()) {

                context.append("\nVariants:");

                for (ProductToolService.ProductVariantDetails variant
                        : product.variants()) {

                    context.append("\n- ")
                            .append(variant.variantName());

                    append(context, "SKU", variant.sku());
                    append(
                            context,
                            "Quantity",
                            variant.netQuantity()
                    );
                    append(
                            context,
                            "Unit",
                            variant.quantityUnit()
                    );
                    append(
                            context,
                            "Selling price",
                            variant.sellingPrice()
                    );
                    append(context, "MRP", variant.mrp());

                    context.append(" | Available: ")
                            .append(
                                    variant.available() ? "Yes" : "No"
                            );

                    if (variant.defaultVariant()) {
                        context.append(" | Default variant");
                    }

                    append(
                            context,
                            "Minimum order quantity",
                            variant.minimumOrderQuantity()
                    );

                    append(
                            context,
                            "Maximum order quantity",
                            variant.maximumOrderQuantity()
                    );
                }
            }

            context.append("\n");
        }

        return context.toString().trim();
    }

    public String buildFaqContext(
            List<FaqToolService.FaqAnswer> faqs
    ) {
        if (faqs == null || faqs.isEmpty()) {
            return "";
        }

        StringBuilder context = new StringBuilder();

        context.append("LIVE FAQ INFORMATION FROM MYSQL\n");

        for (FaqToolService.FaqAnswer faq : faqs) {
            context.append("\nSource: ")
                    .append(faq.sourceType());

            append(context, "Category", faq.category());
            append(context, "Product", faq.productName());

            context.append("\nQuestion: ")
                    .append(faq.question());

            context.append("\nAnswer: ")
                    .append(faq.answer())
                    .append("\n");
        }

        return context.toString().trim();
    }

    public String buildPolicyContext(
            List<PolicyToolService.PolicyDetails> policies
    ) {
        if (policies == null || policies.isEmpty()) {
            return "";
        }

        StringBuilder context = new StringBuilder();

        context.append("CURRENT COMPANY POLICIES FROM MYSQL\n");

        for (PolicyToolService.PolicyDetails policy : policies) {
            context.append("\nPolicy ID: ")
                    .append(policy.id());

            append(context, "Policy group", policy.policyGroup());
            append(context, "Policy type", policy.policyType());
            append(context, "Title", policy.title());
            append(context, "Version", policy.version());
            append(
                    context,
                    "Effective from",
                    policy.effectiveFrom()
            );

            context.append("\nPolicy content:\n")
                    .append(policy.content())
                    .append("\n");
        }

        return context.toString().trim();
    }

    private void append(
            StringBuilder context,
            String label,
            Object value
    ) {
        if (value == null) {
            return;
        }

        String text = value.toString().trim();

        if (!text.isBlank()) {
            context.append("\n")
                    .append(label)
                    .append(": ")
                    .append(text);
        }
    }
}
