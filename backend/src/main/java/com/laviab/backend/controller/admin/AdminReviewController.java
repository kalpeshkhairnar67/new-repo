package com.laviab.backend.controller.admin;

import com.laviab.backend.service.catalogue.ProductReviewService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin/reviews")
public class AdminReviewController {

    private final ProductReviewService reviewService;

    public AdminReviewController(ProductReviewService reviewService) {
        this.reviewService = reviewService;
    }

    @GetMapping
    public ResponseEntity<List<Map<String, Object>>> list(
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String q
    ) {
        return ResponseEntity.ok(reviewService.getAdminReviews(status, q));
    }

    @GetMapping("/paged")
    public ResponseEntity<org.springframework.data.domain.Page<Map<String, Object>>> listPaged(
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String q,
            org.springframework.data.domain.Pageable pageable
    ) {
        return ResponseEntity.ok(
                reviewService.getAdminReviewsPaged(
                        status,
                        q,
                        pageable.getPageNumber(),
                        pageable.getPageSize()
                )
        );
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<Map<String, Object>> updateStatus(
            @PathVariable Long id,
            @RequestBody Map<String, String> body
    ) {
        return ResponseEntity.ok(
                reviewService.updateReviewStatus(id, body.get("status"), body.get("rejectionReason"))
        );
    }
}
