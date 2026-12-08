package com.laviab.backend.service.chatbot;

import org.springframework.stereotype.Service;
import java.util.Locale;

@Service
public class ChatbotRouteService {
    public enum Action {
        PRODUCT_LIST, PRODUCT_PRICE, PRODUCT_AVAILABILITY, PRODUCT_OPTIONS,
        PRODUCT_QUANTITY_LIMIT, PRODUCT_INFORMATION, RECOMMENDATION,
        ORDER_STATUS, POLICY, FAQ, GENERAL
    }

    public record Route(Action action, double confidence, boolean direct) {}

    public Route classify(String question) {
        String text = question == null ? "" : question.toLowerCase(Locale.ROOT);
        if (contains(text, "what products", "which products", "list products",
                "list all products", "show all products", "show me all products",
                "complete catalogue", "complete list of products", "exact product names",
                "what do you sell", "available products", "products available"))
            return new Route(Action.PRODUCT_LIST, .98, true);
        if (contains(text, "return", "refund", "exchange", "cancellation", "shipping policy"))
            return new Route(Action.POLICY, .95, false);
        if (contains(text, "order status", "where is my order", "track my order", "has my order shipped"))
            return new Route(Action.ORDER_STATUS, .95, false);
        if (contains(text, "recommend", "which is best", "best for", "routine", "suitable for"))
            return new Route(Action.RECOMMENDATION, .90, false);
        if (contains(text, "price", "prices", "cost", "mrp"))
            return new Route(Action.PRODUCT_PRICE, .95, true);
        // Ask about sizes/shades/options before generic availability terms:
        // e.g. "What sizes and shades are available?" is an options query.
        if (contains(text, "size", "sizes", "shade", "colour", "color", "finish", "variant", "options"))
            return new Route(Action.PRODUCT_OPTIONS, .92, true);
        if (contains(text, "in stock", "available", "availability", "stock"))
            return new Route(Action.PRODUCT_AVAILABILITY, .92, true);
        if (contains(text, "maximum quantity", "minimum quantity", "order limit", "buy more", "purchase more"))
            return new Route(Action.PRODUCT_QUANTITY_LIMIT, .92, true);
        if (contains(text, "ingredient", "benefit", "how to use", "product details"))
            return new Route(Action.PRODUCT_INFORMATION, .85, false);
        if (contains(text, "faq", "payment", "contact", "support"))
            return new Route(Action.FAQ, .85, false);
        return new Route(Action.GENERAL, .30, false);
    }

    private boolean contains(String text, String... terms) {
        for (String term : terms) if (text.contains(term)) return true;
        return false;
    }
}
