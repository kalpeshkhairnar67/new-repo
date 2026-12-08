package com.laviab.backend.controller.customer;

import com.laviab.backend.dto.response.PromotionResponse;
import com.laviab.backend.service.customer.PromotionCustomerService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/customer/promotions")
public class PromotionCustomerController {

    private final PromotionCustomerService promotionCustomerService;

    public PromotionCustomerController(
            PromotionCustomerService promotionCustomerService) {
        this.promotionCustomerService = promotionCustomerService;
    }

    @GetMapping("/active")
    public ResponseEntity<List<PromotionResponse>> getActivePromotions() {
        return ResponseEntity.ok(
                promotionCustomerService.getActivePromotions()
        );
    }
}