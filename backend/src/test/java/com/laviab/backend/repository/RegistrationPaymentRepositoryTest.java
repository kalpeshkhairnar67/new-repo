package com.laviab.backend.repository;

import com.laviab.backend.entity.Competition;
import com.laviab.backend.entity.CompetitionRegistration;
import com.laviab.backend.entity.RegistrationPayment;
import com.laviab.backend.enums.PaymentStatus;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase;
import org.springframework.test.context.ActiveProfiles;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;

@DataJpaTest
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
@ActiveProfiles("test")
class RegistrationPaymentRepositoryTest {
    @Autowired private RegistrationPaymentRepository payments;
    @Autowired private CompetitionRegistrationRepository registrations;
    @Autowired private CompetitionRepository competitions;

    @Test
    void findsPaymentByOrderAndByLatestStatusForRegistration() {
        Competition competition = new Competition("Test competition", "Test", "Test", "star", null,
                "Test", LocalDate.now().plusDays(1), "10:00", "Test venue", new BigDecimal("125.00"), "UPCOMING");
        competitions.save(competition);

        CompetitionRegistration registration = new CompetitionRegistration();
        registration.setRegistrationNo("TEST-REPO-1");
        registration.setCompetition(competition);
        registration.setApplicantName("Test Applicant");
        registration.setEmail("repo-test@example.com");
        registration.setPhone("9999999999");
        registration.setRegistrationType("INDIVIDUAL");
        registration.setAmount(new BigDecimal("125.00"));
        registrations.save(registration);

        RegistrationPayment payment = new RegistrationPayment();
        payment.setRegistration(registration);
        payment.setRazorpayOrderId("order_repo_1");
        payment.setAmount(new BigDecimal("125.00"));
        payment.setStatus(PaymentStatus.PENDING);
        payments.saveAndFlush(payment);

        assertTrue(payments.findByRazorpayOrderId("order_repo_1").isPresent());
        Optional<RegistrationPayment> pending = payments
                .findFirstByRegistration_IdAndStatusOrderByCreatedAtDesc(registration.getId(), PaymentStatus.PENDING);
        assertTrue(pending.isPresent());
        assertEquals("order_repo_1", pending.get().getRazorpayOrderId());
    }
}
