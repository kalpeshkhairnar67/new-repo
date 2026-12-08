package com.laviab.backend.controller.customer;

import com.laviab.backend.dto.request.ServiceRegistrationRequest;
import com.laviab.backend.dto.response.ServiceRegistrationResponse;
import com.laviab.backend.dto.response.BookingInvoiceResponse;
import com.laviab.backend.service.customer.ServiceRegistrationService;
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
@RequestMapping("/api/services/bookings")
public class ServiceRegistrationController {
    private final ServiceRegistrationService service;
    private final RegistrationPaymentService payments;
    private final BookingInvoiceService invoices;
    public ServiceRegistrationController(ServiceRegistrationService service, RegistrationPaymentService payments, BookingInvoiceService invoices) { this.service = service; this.payments = payments; this.invoices = invoices; }

    @PostMapping
    public ResponseEntity<ServiceRegistrationResponse> book(@Valid @RequestBody ServiceRegistrationRequest request, @AuthenticationPrincipal UserDetails user) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.book(request, user.getUsername()));
    }
    @GetMapping("/my")
    public List<ServiceRegistrationResponse> mine(@AuthenticationPrincipal UserDetails user) { return service.mine(user.getUsername()); }
    @GetMapping("/{registrationNo}/invoice")
    public BookingInvoiceResponse invoice(@PathVariable String registrationNo, @AuthenticationPrincipal UserDetails user) { return invoices.getServiceInvoice(registrationNo, user.getUsername()); }
    @GetMapping("/{registrationNo}")
    public ServiceRegistrationResponse get(@PathVariable String registrationNo, @AuthenticationPrincipal UserDetails user) { return service.get(registrationNo, user.getUsername()); }
    @PostMapping("/{registrationNo}/payment/fail")
    public ServiceRegistrationResponse fail(@PathVariable String registrationNo, @AuthenticationPrincipal UserDetails user) { payments.failService(registrationNo, user.getUsername()); return service.get(registrationNo, user.getUsername()); }
    @PostMapping("/{registrationNo}/payment/verify")
    public ServiceRegistrationResponse verify(@PathVariable String registrationNo, @RequestBody Map<String,String> body, @AuthenticationPrincipal UserDetails user) { payments.verifyService(registrationNo, user.getUsername(), body.get("razorpayOrderId"), body.get("razorpayPaymentId"), body.get("razorpaySignature")); return service.get(registrationNo, user.getUsername()); }
}
