package com.laviab.backend.controller.admin;

import com.laviab.backend.dto.request.PromotionRequest;
import com.laviab.backend.dto.response.PromotionResponse;
import com.laviab.backend.service.admin.PromotionService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
public class PromotionController {

    private final PromotionService promotionService;

    public PromotionController(PromotionService promotionService) {
        this.promotionService = promotionService;
    }

    // Public endpoint - homepage announcements
    @GetMapping("/api/promotions/active")
    public ResponseEntity<List<PromotionResponse>> getActivePromotions() {
        return ResponseEntity.ok(
                promotionService.getActivePromotions()
        );
    }

    // Admin endpoints
    @GetMapping("/api/admin/promotions")
    public ResponseEntity<List<PromotionResponse>> getAllPromotions() {
        return ResponseEntity.ok(
                promotionService.getAllPromotions()
        );
    }

    @GetMapping("/api/admin/promotions/paged")
    public ResponseEntity<org.springframework.data.domain.Page<PromotionResponse>> getAllPromotionsPaged(
            @RequestParam(required = false) Boolean active,
            @RequestParam(required = false) String q,
            org.springframework.data.domain.Pageable pageable
    ) {
        return ResponseEntity.ok(
                promotionService.getAllPromotionsPaged(
                        active,
                        q,
                        pageable.getPageNumber(),
                        pageable.getPageSize()
                )
        );
    }

    @GetMapping("/api/admin/promotions/{id}")
    public ResponseEntity<PromotionResponse> getPromotionById(
            @PathVariable Long id
    ) {
        return ResponseEntity.ok(
                promotionService.getPromotionById(id)
        );
    }

    @PostMapping("/api/admin/promotions")
    public ResponseEntity<PromotionResponse> createPromotion(
            @Valid @RequestBody PromotionRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(promotionService.createPromotion(request));
    }

    @PutMapping("/api/admin/promotions/{id}")
    public ResponseEntity<PromotionResponse> updatePromotion(
            @PathVariable Long id,
            @Valid @RequestBody PromotionRequest request
    ) {
        return ResponseEntity.ok(
                promotionService.updatePromotion(id, request)
        );
    }

    @DeleteMapping("/api/admin/promotions/{id}")
    public ResponseEntity<Void> deletePromotion(@PathVariable Long id) {
        promotionService.deletePromotion(id);
        return ResponseEntity.noContent().build();
    }
}