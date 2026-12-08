package com.laviab.backend.controller.auth;

import com.laviab.backend.dto.request.BusinessStartRequest;
import com.laviab.backend.dto.request.VerifyCodeRequest;
import com.laviab.backend.dto.response.BusinessResumeResponse;
import com.laviab.backend.dto.response.BusinessStartResponse;
import com.laviab.backend.dto.response.CodeSentResponse;
import com.laviab.backend.service.auth.BusinessRegistrationService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.Map;

@RestController
@RequestMapping("/api/auth/business")
public class BusinessRegistrationController {

    private final BusinessRegistrationService service;

    public BusinessRegistrationController(BusinessRegistrationService service) {
        this.service = service;
    }

    /** Step 1: business details. */
    @PostMapping("/start")
    public ResponseEntity<BusinessStartResponse> start(@Valid @RequestBody BusinessStartRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.start(request));
    }

    /** Step 2: documents. Sends the verification code. */
    @PostMapping(value = "/{token}/documents", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<CodeSentResponse> documents(
            @PathVariable String token,
            @RequestPart(value = "tradeLicense", required = false) MultipartFile tradeLicense,
            @RequestPart(value = "businessRegistration", required = false) MultipartFile businessRegistration,
            @RequestPart(value = "idProof", required = false) MultipartFile idProof
    ) {
        return ResponseEntity.ok(service.uploadDocuments(token, tradeLicense, businessRegistration, idProof));
    }

    @PostMapping("/{token}/resend")
    public ResponseEntity<CodeSentResponse> resend(@PathVariable String token) {
        return ResponseEntity.ok(service.resendCode(token));
    }

    /** Step 3: verify the code. The application then waits for admin review. */
    @PostMapping("/{token}/verify")
    public ResponseEntity<Map<String, String>> verify(
            @PathVariable String token,
            @Valid @RequestBody VerifyCodeRequest request
    ) {
        service.verify(token, request.getCode());
        return ResponseEntity.ok(Map.of(
                "status", "PENDING",
                "message", "Your application has been submitted for admin approval"
        ));
    }

    @GetMapping("/my-status")
    public ResponseEntity<BusinessResumeResponse> getMyStatus(
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        return ResponseEntity.ok(
                service.getMyBusinessStatus(userDetails.getUsername())
        );
    }

    @GetMapping("/{token}/resume")
public ResponseEntity<BusinessResumeResponse> resume(
        @PathVariable String token
) {
    return ResponseEntity.ok(
            service.resume(token)
    );
}
}
