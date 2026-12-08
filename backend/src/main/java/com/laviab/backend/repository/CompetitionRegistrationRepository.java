package com.laviab.backend.repository;

import com.laviab.backend.entity.CompetitionRegistration;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface CompetitionRegistrationRepository extends JpaRepository<CompetitionRegistration, Long> {

    Optional<CompetitionRegistration> findByRegistrationNo(String registrationNo);

    List<CompetitionRegistration> findByCompetitionId(Long competitionId);

    List<CompetitionRegistration> findByEmailOrderByRegisteredAtDesc(String email);

    List<CompetitionRegistration> findByUserIdOrderByRegisteredAtDesc(Long userId);

    boolean existsByUser_IdAndCompetition_IdAndStatusIn(Long userId, Long competitionId, List<String> statuses);

    List<CompetitionRegistration> findAllByOrderByRegisteredAtDesc();
}
