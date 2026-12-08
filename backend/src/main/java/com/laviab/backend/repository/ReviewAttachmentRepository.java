package com.laviab.backend.repository;

import com.laviab.backend.entity.ReviewAttachment;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ReviewAttachmentRepository extends JpaRepository<ReviewAttachment, Long> {
    List<ReviewAttachment> findByReviewIdInOrderByDisplayOrderAscIdAsc(List<Long> reviewIds);
    List<ReviewAttachment> findByReviewIdOrderByDisplayOrderAscIdAsc(Long reviewId);
}
