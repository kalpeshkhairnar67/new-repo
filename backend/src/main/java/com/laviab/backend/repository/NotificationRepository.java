package com.laviab.backend.repository;
import com.laviab.backend.entity.Notification;
import org.springframework.data.jpa.repository.*;
import java.util.List;
public interface NotificationRepository extends JpaRepository<Notification, Long> {
    @Query("select n from Notification n where n.recipient is null or n.recipient.id = :userId order by n.createdAt desc")
    List<Notification> findForUser(Long userId);
    @Modifying @Query("update Notification n set n.read = true where n.recipient is null or n.recipient.id = :userId")
    int markAllRead(Long userId);
}
