package com.laviab.backend.service.chatbot;

import com.laviab.backend.service.chatbot.tools.ProductToolService;
import com.laviab.backend.service.chatbot.tools.FaqToolService;
import com.laviab.backend.service.chatbot.tools.PolicyToolService;
import com.laviab.backend.service.chatbot.tools.OrderToolService;
import org.springframework.stereotype.Service;
import java.util.List;

@Service
public class ChatbotToolRouter {
    public enum Resolution { FOUND, MISSING, AMBIGUOUS }

    public record ProductResolution(
            Resolution resolution,
            ProductToolService.ProductDetails product
    ) {}

    private final ProductToolService products;
    private final FaqToolService faqs;
    private final PolicyToolService policies;
    private final OrderToolService orders;

    public ChatbotToolRouter(ProductToolService products, FaqToolService faqs,
                             PolicyToolService policies, OrderToolService orders) {
        this.products = products;
        this.faqs = faqs;
        this.policies = policies;
        this.orders = orders;
    }

    public ProductResolution resolveProduct(
            String searchTerm,
            Long pageProductId,
            String role
    ) {
        if (pageProductId != null) {
            try {
                return new ProductResolution(
                        Resolution.FOUND,
                        products.getProductById(pageProductId, role)
                );
            } catch (RuntimeException ignored) {
                return new ProductResolution(Resolution.MISSING, null);
            }
        }

        if (searchTerm == null || searchTerm.isBlank()) {
            return new ProductResolution(Resolution.MISSING, null);
        }

        List<ProductToolService.ProductDetails> matches =
                products.searchProducts(searchTerm, role);

        if (matches.isEmpty()) {
            return new ProductResolution(Resolution.MISSING, null);
        }
        if (matches.size() > 1) {
            return new ProductResolution(Resolution.AMBIGUOUS, null);
        }
        return new ProductResolution(Resolution.FOUND, matches.get(0));
    }

    public List<FaqToolService.FaqAnswer> searchFaqs(String term, Long productId) {
        return faqs.searchFaqs(term, productId);
    }

    public List<PolicyToolService.PolicyDetails> searchPolicies(String term) {
        return policies.searchPolicies(term);
    }

    public String buildOrderContext(String email, String orderNumber) {
        return orders.buildOrderContext(email, orderNumber);
    }
}
