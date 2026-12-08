package com.laviab.backend.mapper;

import com.laviab.backend.dto.request.CompetitionRegistrationRequest;
import com.laviab.backend.dto.response.RegistrationResponse;
import com.laviab.backend.entity.Competition;
import com.laviab.backend.entity.CompetitionRegistration;
import com.laviab.backend.entity.User;
import com.laviab.backend.entity.RegistrationPayment;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.Locale;

@Component
public class RegistrationMapper {

    public CompetitionRegistration toEntity(
            CompetitionRegistrationRequest req,
            Competition comp,
            User user,
            String registrationNo,
            BigDecimal amount
    ) {
        if (req == null) {
            return null;
        }

        CompetitionRegistration reg = new CompetitionRegistration();
        reg.setRegistrationNo(registrationNo);
        reg.setCompetition(comp);
        reg.setUser(user);
        reg.setApplicantName(req.getApplicantName().trim());
        reg.setEmail(req.getEmail().trim().toLowerCase(Locale.ROOT));
        reg.setPhone(req.getPhone().trim());
        reg.setRegistrationType(req.getRegistrationType());
        reg.setInstituteName(req.getInstituteName() != null && !req.getInstituteName().isBlank()
                ? req.getInstituteName().trim() : null);
        reg.setAmount(amount != null ? amount : (comp != null ? comp.getFee() : BigDecimal.ZERO));
        reg.setTermsAccepted(req.isTermsAccepted());
        reg.setStatus("PENDING");
        return reg;
    }

    public RegistrationResponse toResponse(CompetitionRegistration reg) {
        if (reg == null) {
            return null;
        }

        RegistrationResponse res = new RegistrationResponse();
        res.setId(reg.getId());
        res.setRegistrationNo(reg.getRegistrationNo());
        if (reg.getCompetition() != null) {
            res.setCompetitionId(reg.getCompetition().getId());
            res.setCompetitionName(reg.getCompetition().getName());
        }
        res.setApplicantName(reg.getApplicantName());
        res.setEmail(reg.getEmail());
        res.setPhone(reg.getPhone());
        res.setRegistrationType(reg.getRegistrationType());
        res.setInstituteName(reg.getInstituteName());
        res.setAmount(reg.getAmount());
        res.setStatus(reg.getStatus());
        RegistrationPayment latestPayment = reg.getPayments().stream()
                .max(java.util.Comparator.comparing(RegistrationPayment::getCreatedAt,
                        java.util.Comparator.nullsFirst(java.util.Comparator.naturalOrder())))
                .orElse(null);
        res.setPaymentStatus(latestPayment != null ? latestPayment.getStatus().name()
                : (reg.getAmount() != null && reg.getAmount().signum() == 0 ? "NOT_REQUIRED" : "NOT_STARTED"));
        res.setWalletAmountUsed(reg.getWalletAmountUsed());
        res.setRazorpayAmount(reg.getRazorpayAmount());
        res.setPaymentMethod(reg.getPaymentMethod());
        res.setWalletTransactionReference(reg.getWalletTransactionReference());
        res.setRazorpayOrderId(reg.getRazorpayOrderId());
        res.setTermsAccepted(reg.isTermsAccepted());
        res.setRegisteredAt(reg.getRegisteredAt());
        return res;
    }
}
