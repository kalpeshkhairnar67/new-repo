package com.laviab.backend.service.customer;

import com.laviab.backend.dto.response.BookingInvoiceResponse;
import com.laviab.backend.entity.EventRegistration;
import com.laviab.backend.entity.ServiceRegistration;
import com.laviab.backend.repository.EventRegistrationRepository;
import com.laviab.backend.repository.ServiceRegistrationRepository;
import com.laviab.backend.service.admin.StoreSettingsService;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;

@Service
@Transactional(readOnly = true)
public class BookingInvoiceService {
    private final ServiceRegistrationRepository serviceRegistrations;
    private final EventRegistrationRepository eventRegistrations;
    private final StoreSettingsService storeSettingsService;

    public BookingInvoiceService(
            ServiceRegistrationRepository serviceRegistrations,
            EventRegistrationRepository eventRegistrations,
            StoreSettingsService storeSettingsService
    ) {
        this.serviceRegistrations = serviceRegistrations;
        this.eventRegistrations = eventRegistrations;
        this.storeSettingsService = storeSettingsService;
    }

    public BookingInvoiceResponse getServiceInvoice(String registrationNumber, String email) {
        ServiceRegistration registration = serviceRegistrations.findByRegistrationNo(registrationNumber)
                .orElseThrow(() -> notFound("Service booking not found"));
        ensureOwner(
                registration.getUser() == null ? null : registration.getUser().getEmail(),
                email,
                "Service booking not found"
        );

        BookingInvoiceResponse invoice = baseInvoice(
                "SERVICE",
                registration.getRegistrationNo(),
                registration.getCreatedAt(),
                registration.getService().getName(),
                registration.getQuantity(),
                registration.getUnitPrice(),
                registration.getAmount(),
                registration.getCurrency(),
                registration.getCustomerName(),
                registration.getCustomerEmail(),
                registration.getCustomerPhone(),
                registration.getRegistrationStatus(),
                registration.getPaymentStatus(),
                registration.getPaymentMethod(),
                registration.getRazorpayPaymentId(),
                registration.getRazorpayOrderId(),
                registration.getWalletTransactionReference(),
                registration.getRazorpayAmount(),
                registration.getWalletAmountUsed()
        );
        invoice.setBookingDate(registration.getServiceDate());
        invoice.setBookingTime(registration.getServiceTime() == null ? null : registration.getServiceTime().toString());
        return invoice;
    }

    public BookingInvoiceResponse getEventInvoice(String registrationNumber, String email) {
        EventRegistration registration = eventRegistrations.findByRegistrationNo(registrationNumber)
                .orElseThrow(() -> notFound("Event registration not found"));
        ensureOwner(
                registration.getUser() == null ? null : registration.getUser().getEmail(),
                email,
                "Event registration not found"
        );

        int quantity = registration.getParticipantCount();
        BigDecimal unitPrice = registration.getAmount()
                .divide(BigDecimal.valueOf(quantity), 2, RoundingMode.HALF_UP);
        BookingInvoiceResponse invoice = baseInvoice(
                "EVENT",
                registration.getRegistrationNo(),
                registration.getCreatedAt(),
                registration.getEvent().getTitle(),
                quantity,
                unitPrice,
                registration.getAmount(),
                registration.getCurrency(),
                registration.getParticipantName(),
                registration.getParticipantEmail(),
                registration.getParticipantPhone(),
                registration.getRegistrationStatus(),
                registration.getPaymentStatus(),
                registration.getPaymentMethod(),
                registration.getRazorpayPaymentId(),
                registration.getRazorpayOrderId(),
                registration.getWalletTransactionReference(),
                registration.getRazorpayAmount(),
                registration.getWalletAmountUsed()
        );
        invoice.setBookingDate(registration.getEvent().getStartDate());
        invoice.setBookingTime(registration.getEvent().getStartTime());
        return invoice;
    }

    private BookingInvoiceResponse baseInvoice(
            String bookingType,
            String registrationNumber,
            LocalDateTime invoiceDate,
            String itemName,
            Integer quantity,
            BigDecimal unitPrice,
            BigDecimal amount,
            String currency,
            String customerName,
            String customerEmail,
            String customerPhone,
            String registrationStatus,
            String paymentStatus,
            String paymentMethod,
            String paymentId,
            String orderId,
            String walletReference,
            BigDecimal razorpayAmount,
            BigDecimal walletAmountUsed
    ) {
        BookingInvoiceResponse invoice = new BookingInvoiceResponse();
        invoice.setInvoiceNumber("INV-" + bookingType + "-" + registrationNumber);
        invoice.setRegistrationNumber(registrationNumber);
        invoice.setBookingType(bookingType);
        invoice.setInvoiceDate(invoiceDate);
        invoice.setItemName(itemName);
        invoice.setQuantity(quantity);
        invoice.setUnitPrice(unitPrice);
        invoice.setAmount(amount);
        invoice.setCurrency(currency);
        invoice.setCustomerName(customerName);
        invoice.setCustomerEmail(customerEmail);
        invoice.setCustomerPhone(customerPhone);
        invoice.setRegistrationStatus(registrationStatus);
        invoice.setPaymentStatus(paymentStatus);
        invoice.setPaymentMethod(paymentMethod);
        invoice.setPaymentReference(firstValue(paymentId, orderId, walletReference));
        invoice.setRazorpayAmount(razorpayAmount);
        invoice.setWalletAmountUsed(walletAmountUsed);
        var settings = storeSettingsService.getEntity();
        invoice.setSellerLegalName(settings.getSellerLegalName());
        invoice.setSellerTradeName(settings.getSellerTradeName());
        invoice.setSellerAddress(settings.getSellerAddress());
        invoice.setSellerEmail(settings.getSellerEmail());
        invoice.setSellerPhone(settings.getSellerPhone());
        return invoice;
    }

    private void ensureOwner(String registrationEmail, String email, String message) {
        if (registrationEmail == null || !registrationEmail.equalsIgnoreCase(email)) {
            throw notFound(message);
        }
    }

    private String firstValue(String... values) {
        for (String value : values) {
            if (value != null && !value.isBlank()) return value;
        }
        return null;
    }

    private ResponseStatusException notFound(String message) {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, message);
    }
}
