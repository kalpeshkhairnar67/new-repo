package com.laviab.backend.service.notification;

import com.laviab.backend.entity.BusinessApplication;
/**
 * Sends messages to applicants. The default implementation only writes to the log.
 * Replace it with an email (JavaMailSender) / SMS (Twilio, MSG91...) implementation for production.
 */
public interface NotificationService {

    void sendVerificationCode(BusinessApplication application, String code);

    void sendApplicationApproved(BusinessApplication application);

    void sendApplicationRejected(BusinessApplication application);

    /** Sent after a competition payment is confirmed. Must never throw. */
    void sendCompetitionConfirmation(CompetitionConfirmation confirmation);

    /** Sent when a super admin creates an admin account. Must never throw. */
    void sendAdminCreated(String name, String email, String password);
}
