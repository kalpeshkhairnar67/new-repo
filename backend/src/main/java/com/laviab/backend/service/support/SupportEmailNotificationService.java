package com.laviab.backend.service.support;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
@ConditionalOnProperty(name = "app.support.email.enabled", havingValue = "true")
public class SupportEmailNotificationService {
    private static final Logger log = LoggerFactory.getLogger(SupportEmailNotificationService.class);
    private final JavaMailSender mailSender;
    private final String from;

    public SupportEmailNotificationService(JavaMailSender mailSender,
            @Value("${app.support.email.from:${app.mail.from:${spring.mail.username:}}}") String from) {
        this.mailSender = mailSender;
        this.from = from;
    }

    public void send(String to, String subject, String body) {
        if (to == null || to.isBlank())
            return;
        try {
            SimpleMailMessage message = new SimpleMailMessage();
            if (from != null && !from.isBlank())
                message.setFrom(from);
            message.setTo(to);
            message.setSubject(subject);
            message.setText(body + "\n\nLuviaB Support");
            mailSender.send(message);
        } catch (Exception ex) {
            log.warn("Support email could not be sent to {}: {}", to, ex.getMessage());
        }
    }
}
