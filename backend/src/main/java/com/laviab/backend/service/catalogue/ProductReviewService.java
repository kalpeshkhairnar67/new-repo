package com.laviab.backend.service.catalogue;

import com.laviab.backend.entity.Product;
import com.laviab.backend.entity.ProductReview;
import com.laviab.backend.entity.ProductReviewVote;
import com.laviab.backend.entity.ReviewAttachment;
import com.laviab.backend.entity.User;
import com.laviab.backend.repository.ProductRepository;
import com.laviab.backend.repository.ProductReviewRepository;
import com.laviab.backend.repository.ProductReviewVoteRepository;
import com.laviab.backend.repository.ReviewAttachmentRepository;
import com.laviab.backend.repository.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.*;

@Service
public class ProductReviewService {

    private static final int MAX_ATTACHMENTS = 5;
    private static final Set<String> ALLOWED_IMAGE_EXT = Set.of(".jpg", ".jpeg", ".png", ".webp", ".gif");
    private static final Set<String> ALLOWED_VIDEO_EXT = Set.of(".mp4", ".webm", ".mov");

    private final ProductReviewRepository reviewRepository;
    private final ReviewAttachmentRepository attachmentRepository;
    private final ProductReviewVoteRepository voteRepository;
    private final ProductRepository productRepository;
    private final UserRepository userRepository;
    private final Path uploadRoot;

    public ProductReviewService(
            ProductReviewRepository reviewRepository,
            ReviewAttachmentRepository attachmentRepository,
            ProductReviewVoteRepository voteRepository,
            ProductRepository productRepository,
            UserRepository userRepository,
            @Value("${app.uploads.dir:uploads}") String uploadsDir
    ) {
        this.reviewRepository = reviewRepository;
        this.attachmentRepository = attachmentRepository;
        this.voteRepository = voteRepository;
        this.productRepository = productRepository;
        this.userRepository = userRepository;
        this.uploadRoot = Paths.get(uploadsDir, "reviews").toAbsolutePath().normalize();
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getStoreProductReviews(Long productId, int page, int size, String viewerEmail) {
        int safePage = Math.max(0, page);
        int safeSize = Math.min(Math.max(1, size), 20);

        Page<ProductReview> pageData = reviewRepository.findByProductIdAndStatusOrderByCreatedAtDesc(
                productId,
                "APPROVED",
                PageRequest.of(safePage, safeSize)
        );

        Map<Integer, Long> ratingCounts = new LinkedHashMap<>();
        for (int star = 5; star >= 1; star--) {
            ratingCounts.put(star, 0L);
        }
        long totalApproved = 0;
        long weightedSum = 0;
        for (Object[] row : reviewRepository.countApprovedRatingsByProduct(productId)) {
            int star = ((Number) row[0]).intValue();
            long count = ((Number) row[1]).longValue();
            if (ratingCounts.containsKey(star)) {
                ratingCounts.put(star, count);
                totalApproved += count;
                weightedSum += star * count;
            }
        }
        double averageRating = totalApproved > 0 ? Math.round((weightedSum * 10.0) / totalApproved) / 10.0 : 0.0;

        User viewer = (viewerEmail != null && !viewerEmail.isBlank())
                ? userRepository.findByEmail(viewerEmail).orElse(null)
                : null;

        List<ProductReview> pageReviews = pageData.getContent();
        Map<Long, List<Map<String, Object>>> attachmentsByReview = loadAttachmentsMap(pageReviews);
        Map<Long, Map<String, Object>> votesByReview = loadVoteStatsMap(
                pageReviews.stream().map(ProductReview::getId).toList(),
                viewer != null ? viewer.getId() : null
        );

        List<Map<String, Object>> items = pageReviews.stream()
                .map(r -> {
                    Map<String, Object> item = toReviewMap(r, attachmentsByReview.getOrDefault(r.getId(), List.of()), false);
                    Map<String, Object> vStats = votesByReview.getOrDefault(r.getId(), Map.of("upvotes", 0L, "downvotes", 0L));
                    item.put("upvotes", vStats.getOrDefault("upvotes", 0L));
                    item.put("downvotes", vStats.getOrDefault("downvotes", 0L));
                    item.put("myVote", vStats.get("myVote"));
                    item.put("isOwnReview", viewer != null && r.getCustomer() != null && r.getCustomer().getId().equals(viewer.getId()));
                    return item;
                })
                .toList();

        boolean canReview = false;
        boolean hasReviewed = false;
        Map<String, Object> myReview = null;
        List<Map<String, Object>> purchasedVariants = List.of();

        if (viewer != null) {
            Optional<ProductReview> existing = reviewRepository.findByProductIdAndCustomerId(productId, viewer.getId());
            if (existing.isPresent()) {
                hasReviewed = true;
                ProductReview r = existing.get();
                List<Map<String, Object>> myAtts = loadAttachmentsMap(List.of(r)).getOrDefault(r.getId(), List.of());
                myReview = toReviewMap(r, myAtts, false);
            } else {
                canReview = reviewRepository.hasPurchasedProduct(viewer.getId(), productId);
                if (canReview) {
                    purchasedVariants = reviewRepository.findPurchasedVariants(viewer.getId(), productId).stream()
                            .map(row -> {
                                Map<String, Object> vm = new LinkedHashMap<>();
                                vm.put("variantId", ((Number) row[0]).longValue());
                                vm.put("variantName", row[1] != null ? String.valueOf(row[1]) : "Variant");
                                return vm;
                            })
                            .toList();
                }
            }
        }

        List<ProductReview> allApprovedReviews = reviewRepository.findByProductIdOrderByCreatedAtDesc(productId).stream()
                .filter(r -> "APPROVED".equalsIgnoreCase(r.getStatus()))
                .toList();
        Map<Long, List<Map<String, Object>>> allApprovedAttachments = loadAttachmentsMap(allApprovedReviews);
        List<Map<String, Object>> galleryAttachments = allApprovedReviews.stream()
                .flatMap(r -> allApprovedAttachments.getOrDefault(r.getId(), List.of()).stream()
                        .map(att -> {
                            Map<String, Object> copy = new LinkedHashMap<>(att);
                            copy.put("customerName", r.getCustomer() != null ? r.getCustomer().getName() : "Customer");
                            copy.put("rating", r.getRating() != null ? r.getRating().intValue() : 0);
                            return copy;
                        }))
                .toList();

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("items", items);
        out.put("galleryAttachments", galleryAttachments);
        out.put("page", pageData.getNumber());
        out.put("size", pageData.getSize());
        out.put("totalElements", pageData.getTotalElements());
        out.put("totalPages", pageData.getTotalPages());
        out.put("totalApproved", totalApproved);
        out.put("averageRating", averageRating);
        out.put("ratingCounts", ratingCounts);
        out.put("canReview", canReview);
        out.put("hasReviewed", hasReviewed);
        out.put("myReview", myReview);
        out.put("purchasedVariants", purchasedVariants);
        return out;
    }

    @Transactional
    public Map<String, Object> submitReview(
            String customerEmail,
            Long productId,
            Long variantId,
            int rating,
            String title,
            String reviewText,
            MultipartFile[] files
    ) {
        if (customerEmail == null || customerEmail.isBlank()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Please log in to submit a review");
        }
        User customer = userRepository.findByEmail(customerEmail)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found"));

        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Product not found"));

        if (reviewRepository.findByProductIdAndCustomerId(productId, customer.getId()).isPresent()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "You have already reviewed this product");
        }

        if (!reviewRepository.hasPurchasedProduct(customer.getId(), productId)) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Only customers who have purchased this product can submit a review"
            );
        }

        if (rating < 1 || rating > 5) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Rating must be between 1 and 5");
        }
        String cleanTitle = title == null ? "" : title.trim();
        String cleanText = reviewText == null ? "" : reviewText.trim();
        if (cleanTitle.length() < 3 || cleanTitle.length() > 150) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Title must be between 3 and 150 characters");
        }
        if (cleanText.length() < 10 || cleanText.length() > 500) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Review must be between 10 and 500 characters");
        }

        List<MultipartFile> validFiles = files == null ? List.of() : Arrays.stream(files)
                .filter(f -> f != null && !f.isEmpty())
                .toList();
        if (validFiles.size() > MAX_ATTACHMENTS) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "You can upload up to " + MAX_ATTACHMENTS + " files");
        }

        ProductReview review = new ProductReview();
        review.setProduct(product);
        review.setCustomer(customer);
        if (variantId != null) {
            List<Object[]> purchasedVars = reviewRepository.findPurchasedVariants(customer.getId(), productId);
            Object[] matched = purchasedVars.stream()
                    .filter(row -> ((Number) row[0]).longValue() == variantId)
                    .findFirst()
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.BAD_REQUEST,
                            "Selected variant was not found in your orders for this product"
                    ));
            review.setVariantId(variantId);
            review.setVariantName(matched[1] != null ? String.valueOf(matched[1]) : null);
        }
        review.setRating((byte) rating);
        review.setTitle(cleanTitle);
        review.setReviewText(cleanText);
        review.setStatus("PENDING");
        review.setVerifiedPurchase(true);
        ProductReview saved = reviewRepository.save(review);

        List<ReviewAttachment> savedAttachments = saveAttachments(saved, validFiles);
        List<Map<String, Object>> attachmentMaps = savedAttachments.stream().map(this::toAttachmentMap).toList();
        return toReviewMap(saved, attachmentMaps, false);
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> getMyReviews(String userEmail) {
        if (userEmail == null || userEmail.isBlank()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Please log in to view your reviews");
        }
        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found"));
        List<ProductReview> reviews = reviewRepository.findByCustomerIdOrderByCreatedAtDesc(user.getId());
        Map<Long, List<Map<String, Object>>> attachmentsByReview = loadAttachmentsMap(reviews);
        return reviews.stream()
                .map(r -> {
                    Map<String, Object> m = toReviewMap(r, attachmentsByReview.getOrDefault(r.getId(), List.of()), false);
                    m.put("productName", r.getProduct() != null ? r.getProduct().getName() : "Product");
                    return m;
                })
                .toList();
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> getAdminReviews(String status, String query) {
        List<ProductReview> reviews;
        if (status != null && !status.isBlank() && !"ALL".equalsIgnoreCase(status.trim())) {
            reviews = reviewRepository.findByStatusOrderByCreatedAtDesc(status.trim().toUpperCase(Locale.ROOT));
        } else {
            reviews = reviewRepository.findAllByOrderByCreatedAtDesc();
        }

        Map<Long, List<Map<String, Object>>> attachmentsByReview = loadAttachmentsMap(reviews);
        String q = query == null ? "" : query.trim().toLowerCase(Locale.ROOT);

        return reviews.stream()
                .filter(r -> {
                    if (q.isEmpty()) return true;
                    String pName = r.getProduct() != null && r.getProduct().getName() != null
                            ? r.getProduct().getName().toLowerCase(Locale.ROOT) : "";
                    String cName = r.getCustomer() != null && r.getCustomer().getName() != null
                            ? r.getCustomer().getName().toLowerCase(Locale.ROOT) : "";
                    String cEmail = r.getCustomer() != null && r.getCustomer().getEmail() != null
                            ? r.getCustomer().getEmail().toLowerCase(Locale.ROOT) : "";
                    String rTitle = r.getTitle() != null ? r.getTitle().toLowerCase(Locale.ROOT) : "";
                    return pName.contains(q) || cName.contains(q) || cEmail.contains(q) || rTitle.contains(q);
                })
                .map(r -> toReviewMap(r, attachmentsByReview.getOrDefault(r.getId(), List.of()), true))
                .toList();
    }

    @Transactional(readOnly = true)
    public org.springframework.data.domain.Page<Map<String, Object>> getAdminReviewsPaged(
            String status,
            String query,
            int page,
            int size
    ) {
        String normalizedStatus = (status == null || status.isBlank() || "ALL".equalsIgnoreCase(status.trim()))
                ? null : status.trim().toUpperCase(Locale.ROOT);
        String q = (query == null || query.isBlank()) ? null : query.trim();
        int safePage = Math.max(0, page);
        int safeSize = Math.min(Math.max(1, size), 100);

        org.springframework.data.domain.Page<ProductReview> reviewPage =
                reviewRepository.searchAdminReviews(
                        normalizedStatus,
                        q,
                        org.springframework.data.domain.PageRequest.of(safePage, safeSize)
                );

        Map<Long, List<Map<String, Object>>> attachmentsByReview =
                loadAttachmentsMap(reviewPage.getContent());

        return reviewPage.map(r ->
                toReviewMap(r, attachmentsByReview.getOrDefault(r.getId(), List.of()), true)
        );
    }

    @Transactional
    public Map<String, Object> voteReview(String userEmail, Long reviewId, String voteType) {
        if (userEmail == null || userEmail.isBlank()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Please log in to vote");
        }
        String normalized = voteType == null ? "" : voteType.trim().toUpperCase(Locale.ROOT);
        if (!"UPVOTE".equals(normalized) && !"DOWNVOTE".equals(normalized)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Vote type must be UPVOTE or DOWNVOTE");
        }
        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found"));
        ProductReview review = reviewRepository.findById(reviewId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Review not found"));

        if (review.getCustomer() != null && review.getCustomer().getId().equals(user.getId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You cannot vote on your own review");
        }

        Optional<ProductReviewVote> existing = voteRepository.findByReviewIdAndUserId(reviewId, user.getId());
        if (existing.isPresent()) {
            ProductReviewVote vote = existing.get();
            if (normalized.equals(vote.getVoteType())) {
                voteRepository.delete(vote);
            } else {
                vote.setVoteType(normalized);
                voteRepository.save(vote);
            }
        } else {
            ProductReviewVote vote = new ProductReviewVote();
            vote.setReview(review);
            vote.setUser(user);
            vote.setVoteType(normalized);
            voteRepository.save(vote);
        }

        Map<String, Object> stats = loadVoteStatsMap(List.of(reviewId), user.getId())
                .getOrDefault(reviewId, Map.of("upvotes", 0L, "downvotes", 0L));
        Map<String, Object> res = new LinkedHashMap<>();
        res.put("reviewId", reviewId);
        res.put("upvotes", stats.getOrDefault("upvotes", 0L));
        res.put("downvotes", stats.getOrDefault("downvotes", 0L));
        res.put("myVote", stats.get("myVote"));
        return res;
    }

    private Map<Long, Map<String, Object>> loadVoteStatsMap(List<Long> reviewIds, Long viewerId) {
        if (reviewIds.isEmpty()) return Map.of();
        Map<Long, Map<String, Object>> result = new HashMap<>();
        for (Long id : reviewIds) {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("upvotes", 0L);
            m.put("downvotes", 0L);
            m.put("myVote", null);
            result.put(id, m);
        }
        for (Object[] row : voteRepository.countVotesByReviewIds(reviewIds)) {
            Long id = ((Number) row[0]).longValue();
            String type = String.valueOf(row[1]);
            long count = ((Number) row[2]).longValue();
            Map<String, Object> m = result.get(id);
            if (m != null) {
                if ("UPVOTE".equals(type)) m.put("upvotes", count);
                else if ("DOWNVOTE".equals(type)) m.put("downvotes", count);
            }
        }
        if (viewerId != null) {
            for (Object[] row : voteRepository.findUserVotesByReviewIds(reviewIds, viewerId)) {
                Long id = ((Number) row[0]).longValue();
                String type = String.valueOf(row[1]);
                Map<String, Object> m = result.get(id);
                if (m != null) m.put("myVote", type);
            }
        }
        return result;
    }

    @Transactional
    public Map<String, Object> updateReviewStatus(Long reviewId, String status, String rejectionReason) {
        String normalized = status == null ? "" : status.trim().toUpperCase(Locale.ROOT);
        if (!"APPROVED".equals(normalized) && !"REJECTED".equals(normalized) && !"PENDING".equals(normalized)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid review status");
        }
        String cleanReason = rejectionReason == null ? "" : rejectionReason.trim();
        if ("REJECTED".equals(normalized) && cleanReason.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Rejection reason is required");
        }
        ProductReview review = reviewRepository.findById(reviewId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Review not found"));
        review.setStatus(normalized);
        review.setRejectionReason("REJECTED".equals(normalized) ? cleanReason : null);
        ProductReview saved = reviewRepository.save(review);
        List<Map<String, Object>> atts = loadAttachmentsMap(List.of(saved)).getOrDefault(saved.getId(), List.of());
        return toReviewMap(saved, atts, true);
    }

    private List<ReviewAttachment> saveAttachments(ProductReview review, List<MultipartFile> files) {
        if (files.isEmpty()) return List.of();
        Path reviewDir = uploadRoot.resolve(String.valueOf(review.getId())).normalize();
        try {
            Files.createDirectories(reviewDir);
        } catch (IOException ex) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Could not prepare upload directory");
        }

        List<ReviewAttachment> list = new ArrayList<>();
        int order = 0;
        for (MultipartFile file : files) {
            String original = file.getOriginalFilename() == null ? "file" : Path.of(file.getOriginalFilename()).getFileName().toString();
            String ext = extractExtension(original);
            String mime = file.getContentType() == null ? "" : file.getContentType().toLowerCase(Locale.ROOT);

            String mediaType;
            if (mime.startsWith("image/") || ALLOWED_IMAGE_EXT.contains(ext)) {
                mediaType = "IMAGE";
            } else if (mime.startsWith("video/") || ALLOWED_VIDEO_EXT.contains(ext)) {
                mediaType = "VIDEO";
            } else {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Unsupported file type: " + original + ". Only images and videos are allowed."
                );
            }

            String storedName = UUID.randomUUID() + (ext.isEmpty() ? (mediaType.equals("IMAGE") ? ".jpg" : ".mp4") : ext);
            Path target = reviewDir.resolve(storedName).normalize();
            if (!target.startsWith(reviewDir)) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid file path");
            }
            try {
                Files.copy(file.getInputStream(), target, StandardCopyOption.REPLACE_EXISTING);
            } catch (IOException ex) {
                throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Failed to save attachment: " + original);
            }

            ReviewAttachment att = new ReviewAttachment();
            att.setReview(review);
            att.setMediaType(mediaType);
            att.setFileUrl("/uploads/reviews/" + review.getId() + "/" + storedName);
            att.setOriginalFilename(original);
            att.setMimeType(file.getContentType());
            att.setFileSize(file.getSize());
            att.setDisplayOrder(order++);
            list.add(attachmentRepository.save(att));
        }
        return list;
    }

    private String extractExtension(String filename) {
        int idx = filename.lastIndexOf('.');
        if (idx < 0) return "";
        return filename.substring(idx).toLowerCase(Locale.ROOT);
    }

    private Map<Long, List<Map<String, Object>>> loadAttachmentsMap(List<ProductReview> reviews) {
        if (reviews.isEmpty()) return Map.of();
        List<Long> ids = reviews.stream().map(ProductReview::getId).toList();
        Map<Long, List<Map<String, Object>>> map = new HashMap<>();
        for (ReviewAttachment att : attachmentRepository.findByReviewIdInOrderByDisplayOrderAscIdAsc(ids)) {
            map.computeIfAbsent(att.getReview().getId(), k -> new ArrayList<>()).add(toAttachmentMap(att));
        }
        return map;
    }

    private Map<String, Object> toAttachmentMap(ReviewAttachment att) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", att.getId());
        m.put("mediaType", att.getMediaType());
        m.put("fileUrl", att.getFileUrl());
        m.put("originalFilename", att.getOriginalFilename());
        m.put("mimeType", att.getMimeType());
        m.put("fileSize", att.getFileSize());
        return m;
    }

    private Map<String, Object> toReviewMap(ProductReview r, List<Map<String, Object>> attachments, boolean includeAdminFields) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", r.getId());
        m.put("productId", r.getProduct() != null ? r.getProduct().getId() : null);
        m.put("variantId", r.getVariantId());
        m.put("variantName", r.getVariantName());
        m.put("rating", r.getRating() != null ? r.getRating().intValue() : 0);
        m.put("title", r.getTitle());
        m.put("reviewText", r.getReviewText());
        m.put("status", r.getStatus());
        m.put("rejectionReason", r.getRejectionReason());
        m.put("verifiedPurchase", Boolean.TRUE.equals(r.getVerifiedPurchase()));
        m.put("customerName", r.getCustomer() != null ? r.getCustomer().getName() : "Customer");
        m.put("createdAt", r.getCreatedAt());
        m.put("attachments", attachments);
        if (includeAdminFields) {
            m.put("productName", r.getProduct() != null ? r.getProduct().getName() : "Product");
            m.put("customerEmail", r.getCustomer() != null ? r.getCustomer().getEmail() : "");
        }
        return m;
    }
}
