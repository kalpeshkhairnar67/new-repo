package com.laviab.backend.repository; import com.laviab.backend.entity.SupportTicketEvent; import org.springframework.data.jpa.repository.JpaRepository; import java.util.List;
public interface SupportTicketEventRepository extends JpaRepository<SupportTicketEvent,Long> { List<SupportTicketEvent> findByTicketIdOrderByCreatedAtAsc(Long ticketId); }
