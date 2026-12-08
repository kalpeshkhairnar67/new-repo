package com.laviab.backend.repository;

import com.laviab.backend.entity.RazorpayWebhookEvent;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface RazorpayWebhookEventRepository
        extends JpaRepository<RazorpayWebhookEvent, Long> {

    Optional<RazorpayWebhookEvent> findByEventKey(String eventKey);

    Optional<RazorpayWebhookEvent> findByRazorpayEventId(String razorpayEventId);
}