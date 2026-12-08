package com.laviab.backend.service.notification;

import com.laviab.backend.entity.Notification;
import com.laviab.backend.repository.NotificationRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class NotificationStoreService {
    private final NotificationRepository repository;
    public NotificationStoreService(NotificationRepository repository) { this.repository = repository; }
    @Transactional
    public void create(String type, String title, String message, String targetUrl, String referenceId) {
        Notification n = new Notification();
        n.setType(type); n.setTitle(title); n.setMessage(message);
        n.setTargetUrl(targetUrl); n.setReferenceId(referenceId);
        repository.save(n);
    }
}
