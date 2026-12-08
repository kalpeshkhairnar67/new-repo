package com.laviab.backend.controller.customer;

import com.laviab.backend.service.catalogue.ProductReviewService;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.Map;

@RestController
public class StoreReviewController {

    private final ProductReviewService reviewService;

    public StoreReviewController(ProductReviewService reviewService) {
        this.reviewService = reviewService;
    }

    @GetMapping("/api/store/products/{productId}/reviews")
    public ResponseEntity<Map<String, Object>> getProductReviews(
            @PathVariable Long productId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "5") int size,
            Authentication authentication
    ) {
        String viewerEmail = authentication != null && authentication.isAuthenticated()
                ? authentication.getName()
                : null;
        return ResponseEntity.ok(reviewService.getStoreProductReviews(productId, page, size, viewerEmail));
    }

    @PostMapping(value = "/api/customer/reviews", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<Map<String, Object>> submitReview(
            Authentication authentication,
            @RequestParam Long productId,
            @RequestParam(required = false) Long variantId,
            @RequestParam int rating,
            @RequestParam String title,
            @RequestParam String reviewText,
            @RequestParam(value = "files", required = false) MultipartFile[] files
    ) {
        String email = authentication != null ? authentication.getName() : null;
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(reviewService.submitReview(email, productId, variantId, rating, title, reviewText, files));
    }

    @PostMapping("/api/customer/reviews/{reviewId}/vote")
    public ResponseEntity<Map<String, Object>> voteReview(
            Authentication authentication,
            @PathVariable Long reviewId,
            @RequestBody Map<String, String> body
    ) {
        String email = authentication != null ? authentication.getName() : null;
        return ResponseEntity.ok(reviewService.voteReview(email, reviewId, body.get("voteType")));
    }

    @GetMapping("/api/customer/reviews/my")
    public ResponseEntity<List<Map<String, Object>>> getMyReviews(Authentication authentication) {
        String email = authentication != null ? authentication.getName() : null;
        return ResponseEntity.ok(reviewService.getMyReviews(email));
    }
}
