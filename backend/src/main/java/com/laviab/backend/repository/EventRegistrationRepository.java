package com.laviab.backend.repository;

import com.laviab.backend.entity.EventRegistration;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.Optional;

@Repository
public interface EventRegistrationRepository extends JpaRepository<EventRegistration, Long> {
    Optional<EventRegistration> findByRegistrationNo(String registrationNo);
    List<EventRegistration> findByUser_IdOrderByCreatedAtDesc(Long userId);
    List<EventRegistration> findByEvent_IdOrderByCreatedAtDesc(Long eventId);
    List<EventRegistration> findAllByOrderByCreatedAtDesc();
    boolean existsByUser_IdAndEvent_IdAndRegistrationStatusIn(Long userId, Long eventId, List<String> statuses);
    @org.springframework.data.jpa.repository.Query("select coalesce(sum(r.participantCount), 0) from EventRegistration r where r.event.id = :eventId and r.registrationStatus in :statuses")
    long sumParticipantsByEventAndStatuses(@org.springframework.data.repository.query.Param("eventId") Long eventId, @org.springframework.data.repository.query.Param("statuses") List<String> statuses);
}
