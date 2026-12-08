
package com.laviab.backend.repository;

import com.laviab.backend.entity.Event;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface EventRepository extends JpaRepository<Event, Long> {

    List<Event> findAllByOrderByStartDateAsc();

    List<Event> findByContentTypeOrderByStartDateAsc(String contentType);

    List<Event> findByContentTypeAndStatusOrderByStartDateAsc(
            String contentType,
            String status
    );

    List<Event> findByStatusOrderByStartDateAsc(String status);

    List<Event> findByContentTypeAndStatusInOrderByStartDateAsc(
            String contentType,
            List<String> statuses
    );

    @Query("""
            SELECT e
            FROM Event e
            WHERE e.contentType = :contentType
              AND (:status IS NULL OR UPPER(e.status) = :status)
              AND (:q IS NULL
                   OR LOWER(e.title) LIKE LOWER(CONCAT('%', :q, '%'))
                   OR LOWER(COALESCE(e.venue, '')) LIKE LOWER(CONCAT('%', :q, '%'))
                   OR LOWER(COALESCE(e.city, '')) LIKE LOWER(CONCAT('%', :q, '%'))
                   OR LOWER(COALESCE(e.category, '')) LIKE LOWER(CONCAT('%', :q, '%')))
            ORDER BY e.startDate ASC
            """)
    Page<Event> searchAdminEvents(
            @Param("contentType") String contentType,
            @Param("status") String status,
            @Param("q") String q,
            Pageable pageable
    );
}