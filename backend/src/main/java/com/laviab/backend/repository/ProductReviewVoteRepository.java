package com.laviab.backend.repository;

import com.laviab.backend.entity.ProductReviewVote;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface ProductReviewVoteRepository extends JpaRepository<ProductReviewVote, Long> {

    Optional<ProductReviewVote> findByReviewIdAndUserId(Long reviewId, Long userId);

    @Query("SELECT v.review.id, v.voteType, COUNT(v) FROM ProductReviewVote v WHERE v.review.id IN :reviewIds GROUP BY v.review.id, v.voteType")
    List<Object[]> countVotesByReviewIds(@Param("reviewIds") List<Long> reviewIds);

    @Query("SELECT v.review.id, v.voteType FROM ProductReviewVote v WHERE v.review.id IN :reviewIds AND v.user.id = :userId")
    List<Object[]> findUserVotesByReviewIds(@Param("reviewIds") List<Long> reviewIds, @Param("userId") Long userId);
}
