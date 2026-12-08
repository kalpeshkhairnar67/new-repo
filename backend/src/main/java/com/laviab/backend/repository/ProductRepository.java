package com.laviab.backend.repository;
import com.laviab.backend.entity.Product;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;
public interface ProductRepository extends JpaRepository<Product,Long> {
    List<Product> findAllByOrderByIdDesc();
    Optional<Product> findBySlug(String slug);
    boolean existsBySlug(String slug);

    @Query("""
            SELECT p
            FROM Product p
            WHERE (:active IS NULL OR p.active = :active)
              AND (:q IS NULL
                   OR LOWER(p.name) LIKE LOWER(CONCAT('%', :q, '%'))
                   OR LOWER(COALESCE(p.sku, '')) LIKE LOWER(CONCAT('%', :q, '%'))
                   OR LOWER(COALESCE(p.slug, '')) LIKE LOWER(CONCAT('%', :q, '%')))
            ORDER BY p.id DESC
            """)
    Page<Product> searchAdminProducts(
            @Param("active") Boolean active,
            @Param("q") String q,
            Pageable pageable
    );
}
