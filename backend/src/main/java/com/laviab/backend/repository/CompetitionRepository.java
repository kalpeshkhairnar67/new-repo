package com.laviab.backend.repository;

import com.laviab.backend.entity.Competition;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

@Repository
public interface CompetitionRepository extends JpaRepository<Competition, Long> {

    List<Competition> findByStatusOrderByEventDateAsc(String status);

    List<Competition> findAllByOrderByEventDateAsc();

    List<Competition> findAllByOrderByIdDesc();

    List<Competition> findByEventDateGreaterThanEqualOrderByEventDateAsc(LocalDate date);

    @Query("""
            SELECT c FROM Competition c
            WHERE (:status IS NULL OR UPPER(c.status) = :status)
              AND (:q IS NULL
                   OR LOWER(c.name) LIKE LOWER(CONCAT('%', :q, '%'))
                   OR LOWER(COALESCE(c.venue, '')) LIKE LOWER(CONCAT('%', :q, '%')))
            ORDER BY c.id DESC
            """)
    Page<Competition> searchAdminCompetitions(
            @Param("status") String status,
            @Param("q") String q,
            Pageable pageable
    );
}
