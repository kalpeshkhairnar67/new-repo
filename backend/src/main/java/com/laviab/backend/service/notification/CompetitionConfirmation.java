package com.laviab.backend.service.notification;

import java.math.BigDecimal;

public record CompetitionConfirmation(
        String applicantName,
        String email,
        String competitionName,
        String registrationNo,
        BigDecimal amount,
        String paymentId
) {
}
