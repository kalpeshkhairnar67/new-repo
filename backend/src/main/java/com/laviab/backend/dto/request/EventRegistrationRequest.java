package com.laviab.backend.dto.request;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;

public class EventRegistrationRequest {
    @NotNull private Long eventId;
    @NotBlank @Size(max=150) private String participantName;
    @NotBlank @Email @Size(max=254) private String participantEmail;
    @NotBlank @Size(max=30) private String participantPhone;
    @NotBlank @Size(max=80) private String participationRole = "Participant";
    @NotNull @Min(1) @Max(20) private Integer participantCount = 1;
    private boolean termsAccepted;
    @Size(max=2000) private String customerNote;
    @NotBlank private String paymentMethod = "RAZORPAY";
    @DecimalMin("0.00") private BigDecimal walletAmount;
    public Long getEventId(){return eventId;} public void setEventId(Long v){eventId=v;}
    public String getParticipantName(){return participantName;} public void setParticipantName(String v){participantName=v;}
    public String getParticipantEmail(){return participantEmail;} public void setParticipantEmail(String v){participantEmail=v;}
    public String getParticipantPhone(){return participantPhone;} public void setParticipantPhone(String v){participantPhone=v;}
    public String getParticipationRole(){return participationRole;} public void setParticipationRole(String v){participationRole=v;}
    public Integer getParticipantCount(){return participantCount;} public void setParticipantCount(Integer v){participantCount=v;}
    public boolean isTermsAccepted(){return termsAccepted;} public void setTermsAccepted(boolean v){termsAccepted=v;}
    public String getCustomerNote(){return customerNote;} public void setCustomerNote(String v){customerNote=v;}
    public String getPaymentMethod(){return paymentMethod;} public void setPaymentMethod(String v){paymentMethod=v;}
    public BigDecimal getWalletAmount(){return walletAmount;} public void setWalletAmount(BigDecimal v){walletAmount=v;}
}
