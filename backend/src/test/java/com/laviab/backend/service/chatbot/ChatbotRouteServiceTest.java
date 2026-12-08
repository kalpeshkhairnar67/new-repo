package com.laviab.backend.service.chatbot;

import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class ChatbotRouteServiceTest {
    private final ChatbotRouteService router = new ChatbotRouteService();

    @Test
    void routesPriceToDirectProductAction() {
        var route = router.classify("What is the latest price of this product?");
        assertEquals(ChatbotRouteService.Action.PRODUCT_PRICE, route.action());
        assertTrue(route.direct());
        assertTrue(route.confidence() >= .90);
    }

    @Test
    void routesOptionsToDirectProductAction() {
        var route = router.classify("What sizes and shades are available?");
        assertEquals(ChatbotRouteService.Action.PRODUCT_OPTIONS, route.action());
        assertTrue(route.direct());
    }

    @Test
    void routesPoliciesAwayFromProduct() {
        var route = router.classify("Can I return a used product?");
        assertEquals(ChatbotRouteService.Action.POLICY, route.action());
        assertFalse(route.direct());
    }

    @Test
    void routesRecommendationsToLlm() {
        var route = router.classify("Which serum is best for oily skin?");
        assertEquals(ChatbotRouteService.Action.RECOMMENDATION, route.action());
        assertFalse(route.direct());
    }

    @Test
    void keepsAmbiguousQuestionLowConfidence() {
        var route = router.classify("Tell me more.");
        assertEquals(ChatbotRouteService.Action.GENERAL, route.action());
        assertFalse(route.direct());
        assertTrue(route.confidence() < .90);
    }
}
