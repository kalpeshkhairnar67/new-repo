package com.laviab.backend.repository; import com.laviab.backend.entity.SupportConversationEvent; import org.springframework.data.jpa.repository.JpaRepository; import java.util.List;
public interface SupportConversationEventRepository extends JpaRepository<SupportConversationEvent,Long> { List<SupportConversationEvent> findByConversationIdOrderByCreatedAtAsc(Long conversationId); }
