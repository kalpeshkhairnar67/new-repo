package com.laviab.backend.controller.customer;

import com.laviab.backend.dto.request.EventRegistrationRequest;
import com.laviab.backend.dto.response.EventRegistrationResponse;
import com.laviab.backend.dto.response.BookingInvoiceResponse;
import com.laviab.backend.service.customer.EventRegistrationService;
import com.laviab.backend.service.customer.RegistrationPaymentService;
import com.laviab.backend.service.customer.BookingInvoiceService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/events/registrations")
public class EventRegistrationController {
    private final EventRegistrationService service;
    private final RegistrationPaymentService payments;
    private final BookingInvoiceService invoices;
    public EventRegistrationController(EventRegistrationService service, RegistrationPaymentService payments, BookingInvoiceService invoices) { this.service = service; this.payments = payments; this.invoices = invoices; }

    @PostMapping
    public ResponseEntity<EventRegistrationResponse> register(@Valid @RequestBody EventRegistrationRequest request, @AuthenticationPrincipal UserDetails user) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.register(request, user.getUsername()));
    }
    @GetMapping("/my")
    public List<EventRegistrationResponse> mine(@AuthenticationPrincipal UserDetails user) { return service.mine(user.getUsername()); }
    @GetMapping("/{registrationNo}/invoice")
    public BookingInvoiceResponse invoice(@PathVariable String registrationNo, @AuthenticationPrincipal UserDetails user) { return invoices.getEventInvoice(registrationNo, user.getUsername()); }
    @GetMapping("/{registrationNo}")
    public EventRegistrationResponse get(@PathVariable String registrationNo, @AuthenticationPrincipal UserDetails user) { return service.get(registrationNo, user.getUsername()); }
    @PostMapping("/{registrationNo}/payment/fail")
    public EventRegistrationResponse fail(@PathVariable String registrationNo, @AuthenticationPrincipal UserDetails user) { payments.failEvent(registrationNo, user.getUsername()); return service.get(registrationNo, user.getUsername()); }
    @PostMapping("/{registrationNo}/payment/verify")
    public EventRegistrationResponse verify(@PathVariable String registrationNo, @RequestBody Map<String,String> body, @AuthenticationPrincipal UserDetails user) { payments.verifyEvent(registrationNo, user.getUsername(), body.get("razorpayOrderId"), body.get("razorpayPaymentId"), body.get("razorpaySignature")); return service.get(registrationNo, user.getUsername()); }
}
