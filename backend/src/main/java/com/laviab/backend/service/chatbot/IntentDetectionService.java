
package com.laviab.backend.service.chatbot;

import org.springframework.stereotype.Service;

import java.util.Locale;

@Service
public class IntentDetectionService {

    public enum Intent {
        PRODUCT,
        COMPANY_FAQ,
        COMPANY_POLICY,
        ORDER,
        GENERAL
    }

    public Intent detectIntent(String message) {
        if (message == null || message.isBlank()) {
            return Intent.GENERAL;
        }

        String text = normalize(message);

        // Order-related questions must be handled before general
        // delivery, cancellation or refund policy questions.
        if (containsAny(
                text,
                "where is my order",
                "track my order",
                "tracking my order",
                "order tracking",
                "order status",
                "my order status",
                "my recent order",
                "my orders",
                "my refund status",
                "refund status",
                "has my order shipped",
                "when will my order arrive",
                "when will i receive my order",
                "cancel my order",
                "cancel the order"
        )) {
            return Intent.ORDER;
        }

        if (containsAny(
                text,
                "return policy",
                "refund policy",
                "cancellation policy",
                "shipping policy",
                "delivery policy",
                "exchange policy",
                "replacement policy",
                "privacy policy",
                "terms and conditions",
                "terms of service",
                "return window",
                "refund rules",
                "return rules",
                "return",
                "can i return",
                "used products",
                "opened products",
                "unused products",
                "opened product",
                "used product",
                "shipping charges",
                "delivery charges",
                "how do returns work",
                "how can i return",
                "how can i get a refund",
                "how do i exchange"
        )) {
            return Intent.COMPANY_POLICY;
        }

        if (containsAny(
                text,
                "ingredients",
                "ingredient",
                "how to use",
                "how do i use",
                "benefits",
                "benefit",
                "suitable for",
                "skin type",
                "hair type",
                "shade",
                "colour",
                "color",
                "spf",
                "serum",
                "shampoo",
                "moisturizer",
                "moisturiser",
                "face wash",
                "sunscreen",
                "lipstick",
                "foundation",
                "makeup",
                "beauty product",
                "product details",
                "product information",
                "product page",
                "tell me about the product",
                "tell me about this product",
                "product",
                "price",
                "prices",
                "cost",
                "selling price",
                "mrp",
                "discount",
                "available",
                "availability",
                "in stock",
                "out of stock",
                "stock",
                "quantity",
                "buy",
                "purchase",
                "more than",
                "less than",
                "maximum order",
                "minimum order",
                "order limit",
                "units",
                "recommend",
                "recommendation",
                "suggest a product",
                "show me products",
                "what products",
                "which products",
                "list products",
                "what do you sell"
        )) {
            return Intent.PRODUCT;
        }

        if (containsAny(
                text,
                "who are you",
                "about luvia",
                "about luviab",
                "what is luvia",
                "what is luviab",
                "contact",
                "contact details",
                "customer care",
                "customer support",
                "how can i contact",
                "payment methods",
                "payment options",
                "cash on delivery",
                "cod",
                "working hours",
                "business hours",
                "faq",
                "frequently asked",
                "how can i pay",
                "do you accept"
        )) {
            return Intent.COMPANY_FAQ;
        }

        return Intent.GENERAL;
    }

    /**
     * Removes common conversational words so the product search
     * service can search using the likely product name or keywords.
     *
     * Example:
     * "What is the price of Vitamin C Serum?"
     * becomes:
     * "vitamin c serum"
     */
    public String extractProductSearchTerm(String message) {
        if (message == null || message.isBlank()) {
            return "";
        }

        String text = normalize(message);

        String[] phrasesToRemove = {
                "what is the price of",
                "what is the latest price of",
                "what is the current price of",
                "latest price of",
                "current price of",
                "today's price of",
                "what is the cost of",
                "how much does",
                "how much is",
                "tell me about",
                "can you tell me about",
                "i want to know about",
                "show me",
                "find me",
                "search for",
                "looking for",
                "do you have",
                "is there",
                "is the",
                "are the",
                "what are the benefits of",
                "what are the ingredients of",
                "what sizes does this product have",
                "what sizes does this have",
                "what size does this product have",
                "available sizes",
                "available variants",
                "does this product have",
                "does this have",
                "does it have",
                "what ingredients are in",
                "how do i use",
                "how to use",
                "is",
                "are",
                "the",
                "a",
                "an",
                "of",
                "for",
                "please",
                "price",
                "cost",
                "selling price",
                "mrp",
                "available",
                "availability",
                "latest",
                "current",
                "today's",
                "today",
                "in stock",
                "out of stock",
                "stock",
                "size",
                "sizes",
                "variant",
                "variants",
                "options",
                "benefits",
                "ingredients",
                "ingredient",
                "recommend",
                "recommendation",
                "suggest",
                "me",
                "them",
                "those",
                "these",
                "my",
                "your",
                "you",
                "can",
                "could",
                "would",
                "tell",
                "know",
                "about",
                "does",
                "this",
                "have",
                "what",
                "which",
                "give",
                "show",
                "want",
                "need",
                "can i buy",
                "can i purchase",
                "may i buy",
                "may i purchase",
                "more than",
                "less than",
                "maximum quantity",
                "minimum quantity",
                "order limit",
                "units"
        };

        for (String phrase : phrasesToRemove) {
            text = text.replaceAll(
                    "\\b" + java.util.regex.Pattern.quote(phrase) + "\\b",
                    " "
            );
        }

        text = text.replaceAll("[^a-z0-9\\s-]", " ");
        text = text.replaceAll("\\s+", " ").trim();

        return text;
    }

    private String normalize(String message) {
        return message
                .toLowerCase(Locale.ROOT)
                .replaceAll("[’']", "")
                .replaceAll("\\s+", " ")
                .trim();
    }

    private boolean containsAny(
            String text,
            String... keywords
    ) {
        for (String keyword : keywords) {
            if (text.contains(keyword)) {
                return true;
            }
        }

        return false;
    }
}
