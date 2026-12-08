package com.laviab.backend.service.notification;

import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

@Component
public class CompetitionConfirmationListener {
    private final NotificationService notifications;

    public CompetitionConfirmationListener(NotificationService notifications) {
        this.notifications = notifications;
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void onPaymentConfirmed(CompetitionConfirmation confirmation) {
        notifications.sendCompetitionConfirmation(confirmation);
    }
}
