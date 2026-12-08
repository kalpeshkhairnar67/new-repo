package com.laviab.backend.repository;

import com.laviab.backend.entity.Order;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;

@Repository
public interface OrderRepository extends JpaRepository<Order, Long> {

    Optional<Order> findByOrderNumber(String orderNumber);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            SELECT o
            FROM Order o
            WHERE o.id = :id
            """)
    Optional<Order> findByIdForUpdate(@Param("id") Long id);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            SELECT o
            FROM Order o
            WHERE o.orderNumber = :orderNumber
            """)
    Optional<Order> findByOrderNumberForUpdate(
            @Param("orderNumber") String orderNumber
    );

    Optional<Order> findByOrderNumberAndUserId(
            String orderNumber,
            Long userId
    );

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            SELECT o
            FROM Order o
            WHERE o.orderNumber = :orderNumber
              AND o.user.id = :userId
            """)
    Optional<Order> findByOrderNumberAndUserIdForUpdate(
            @Param("orderNumber") String orderNumber,
            @Param("userId") Long userId
    );

    List<Order> findByUserIdOrderByCreatedAtDesc(Long userId);

    org.springframework.data.domain.Page<Order> findByUserIdOrderByCreatedAtDesc(Long userId, org.springframework.data.domain.Pageable pageable);

    List<Order> findAllByOrderByCreatedAtDesc();

    List<Order> findByOrderStatusOrderByCreatedAtDesc(
            String orderStatus
    );

    List<Order> findByPaymentStatusOrderByCreatedAtDesc(
            String paymentStatus
    );

    @Query("""
            SELECT o
            FROM Order o
            WHERE (:orderStatus IS NULL OR UPPER(o.orderStatus) = :orderStatus)
              AND (:paymentStatus IS NULL OR UPPER(o.paymentStatus) = :paymentStatus)
              AND (:q IS NULL
                   OR LOWER(o.orderNumber) LIKE LOWER(CONCAT('%', :q, '%'))
                   OR LOWER(o.shippingName) LIKE LOWER(CONCAT('%', :q, '%'))
                   OR LOWER(o.shippingPhone) LIKE LOWER(CONCAT('%', :q, '%')))
            ORDER BY o.createdAt DESC
            """)
    org.springframework.data.domain.Page<Order> searchAdminOrders(
            @Param("orderStatus") String orderStatus,
            @Param("paymentStatus") String paymentStatus,
            @Param("q") String q,
            org.springframework.data.domain.Pageable pageable
    );

    Optional<Order> findByRazorpayOrderId(String razorpayOrderId);

    boolean existsByOrderNumber(String orderNumber);

    @EntityGraph(attributePaths = "items")
    Optional<Order> findWithItemsByOrderNumberAndUserId(
            String orderNumber,
            Long userId
    );

    @EntityGraph(attributePaths = "items")
    Optional<Order> findWithItemsById(Long id);
}