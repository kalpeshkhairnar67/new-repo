package com.laviab.backend.controller.customer;

import com.laviab.backend.dto.request.CompetitionRegistrationRequest;
import com.laviab.backend.dto.response.RegistrationResponse;
import com.laviab.backend.service.customer.CompetitionRegistrationService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/competitions")
public class CompetitionRegistrationController {

    private final CompetitionRegistrationService registrationService;
    private final com.laviab.backend.service.customer.RegistrationPaymentService payments;

    public CompetitionRegistrationController(CompetitionRegistrationService registrationService, com.laviab.backend.service.customer.RegistrationPaymentService payments) {
        this.registrationService = registrationService;
        this.payments = payments;
    }

    @PostMapping("/register")
    public ResponseEntity<RegistrationResponse> register(
            @Valid @RequestBody CompetitionRegistrationRequest request,
            Authentication authentication
    ) {
        String authenticatedEmail = authentication != null
                && authentication.isAuthenticated()
                && authentication.getPrincipal() != null
                && !"anonymousUser".equals(authentication.getPrincipal())
                ? authentication.getName()
                : null;
        RegistrationResponse res = registrationService.register(request, authenticatedEmail);
        return ResponseEntity.status(HttpStatus.CREATED).body(res);
    }

    @GetMapping("/my-registrations")
    public ResponseEntity<java.util.List<RegistrationResponse>> getMyRegistrations(Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated() || authentication.getName() == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        return ResponseEntity.ok(registrationService.getMyRegistrations(authentication.getName()));
    }

    @GetMapping("/registrations/{regNo}")
    public ResponseEntity<RegistrationResponse> getRegistrationByNo(@PathVariable String regNo) {
        return ResponseEntity.ok(registrationService.getByRegistrationNo(regNo));
    }

    @PostMapping("/registrations/{regNo}/payment/fail")
    public ResponseEntity<Void> fail(@PathVariable String regNo, Authentication authentication) {
        String email = authentication != null ? authentication.getName() : null;
        payments.failCompetition(regNo, email);
        return ResponseEntity.ok().build();
    }

    @PostMapping("/registrations/{regNo}/payment/verify")
    public ResponseEntity<RegistrationResponse> verify(
            @PathVariable String regNo,
            @RequestBody java.util.Map<String, String> body,
            Authentication authentication
    ) {
        String email = authentication != null ? authentication.getName() : null;
        payments.verifyCompetition(
                regNo,
                email,
                body.get("razorpayOrderId"),
                body.get("razorpayPaymentId"),
                body.get("razorpaySignature")
        );
        return ResponseEntity.ok(registrationService.getByRegistrationNo(regNo));
    }
}


