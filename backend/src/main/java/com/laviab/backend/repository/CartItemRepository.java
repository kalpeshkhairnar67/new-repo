package com.laviab.backend.repository;

import com.laviab.backend.entity.CartItem;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface CartItemRepository extends JpaRepository<CartItem, Long> {

    List<CartItem> findByUserId(Long userId);

    List<CartItem> findByUserIdOrderByIdAsc(Long userId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
        SELECT c
        FROM CartItem c
        WHERE c.user.id = :userId
        ORDER BY c.id ASC
    """)
    List<CartItem> findByUserIdOrderByIdAscForUpdate(
        @Param("userId") Long userId
    );

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
        SELECT c
        FROM CartItem c
        WHERE c.id = :cartItemId
          AND c.user.id = :userId
    """)
    Optional<CartItem> findByIdAndUserIdForUpdate(
        @Param("cartItemId") Long cartItemId,
        @Param("userId") Long userId
    );

    Optional<CartItem> findByUserIdAndProductIdAndSizeLabel(
        Long userId,
        Long productId,
        String sizeLabel
    );

    Optional<CartItem> findByUserIdAndProductIdAndVariantIdAndSizeLabel(
        Long userId,
        Long productId,
        Long variantId,
        String sizeLabel
    );

    @Modifying
    @Query("DELETE FROM CartItem c WHERE c.user.id = :userId")
    void deleteByUserId(@Param("userId") Long userId);

    @Modifying
    @Query("""
        DELETE FROM CartItem c
        WHERE c.user.id = :userId
          AND c.product.id = :productId
          AND c.sizeLabel = :sizeLabel
    """)
    void deleteByUserIdAndProductIdAndSizeLabel(
        @Param("userId") Long userId,
        @Param("productId") Long productId,
        @Param("sizeLabel") String sizeLabel
    );
}