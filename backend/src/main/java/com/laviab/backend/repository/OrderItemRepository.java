package com.laviab.backend.repository;

import com.laviab.backend.entity.OrderItem;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface OrderItemRepository
        extends JpaRepository<OrderItem, Long> {

    List<OrderItem> findByOrderIdOrderByIdAsc(Long orderId);

    List<OrderItem> findByProductId(Long productId);

    List<OrderItem> findByVariantId(Long variantId);

    long countByOrderId(Long orderId);
}