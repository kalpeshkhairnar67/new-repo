package com.laviab.backend.service.notification;

import com.laviab.backend.entity.BusinessApplication;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Service;

/** Used while app.mail.enabled=false: nothing is emailed, the code is only written to the server log. */
@Service
@ConditionalOnProperty(name = "app.mail.enabled", havingValue = "false", matchIfMissing = true)
public class LoggingNotificationService implements NotificationService {

    private static final Logger log = LoggerFactory.getLogger(LoggingNotificationService.class);

    @Override
    public void sendVerificationCode(BusinessApplication a, String code) {
        // DEV ONLY: no email/SMS provider is configured, so the code is written to the server log.
        log.info("[DEV] Verification code for {} / {}: {}", a.getEmail(), a.getPhone(), code);
    }

    @Override
    public void sendApplicationApproved(BusinessApplication a) {
        log.info("Business application approved for {}", a.getEmail());
    }

    @Override
    public void sendApplicationRejected(BusinessApplication a) {
        log.info("Business application rejected for {}: {}", a.getEmail(), a.getRejectionReason());
    }

    @Override
    public void sendCompetitionConfirmation(CompetitionConfirmation confirmation) {
        log.info("[DEV] Competition registration {} confirmed for {} (payment {})",
                confirmation.registrationNo(), confirmation.email(), confirmation.paymentId());
    }

    @Override
    public void sendAdminCreated(String name, String email, String password) {
        log.info("[DEV] Admin account created for {} ({}). Email is disabled, so no login mail was sent.", email, name);
    }
}
