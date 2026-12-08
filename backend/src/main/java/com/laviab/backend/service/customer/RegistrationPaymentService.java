package com.laviab.backend.service.customer;

import com.laviab.backend.entity.*;
import com.laviab.backend.enums.WalletTransactionType;
import com.laviab.backend.repository.WalletRepository;
import com.laviab.backend.repository.UserRepository;
import com.laviab.backend.repository.EventRegistrationRepository;
import com.laviab.backend.repository.ServiceRegistrationRepository;
import tools.jackson.databind.json.JsonMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.math.BigDecimal;
import java.net.URI;
import java.net.http.*;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Base64;
import java.util.HexFormat;

@Service
public class RegistrationPaymentService {
    private final WalletRepository walletRepository;
    private final WalletLedgerService ledger;
    // private final UserRepository users;
    private final EventRegistrationRepository events;
    private final ServiceRegistrationRepository services;
    private final com.laviab.backend.repository.CompetitionRegistrationRepository competitions;
    private final PaymentTransactionService txService;
    private final JsonMapper json;
    private final HttpClient http = HttpClient.newHttpClient();
    @Value("${razorpay.base-url:https://api.razorpay.com/v1}")
    private String baseUrl;

    @Value("${razorpay.key-id:}")
    private String keyId;
    @Value("${razorpay.key-secret:}")
    private String keySecret;

    public RegistrationPaymentService(WalletRepository w, WalletLedgerService l, UserRepository u,
            EventRegistrationRepository e, ServiceRegistrationRepository s,
            com.laviab.backend.repository.CompetitionRegistrationRepository c, PaymentTransactionService t,
            JsonMapper j) {
        walletRepository = w;
        ledger = l;
        // users = u;
        events = e;
        services = s;
        competitions = c;
        txService = t;
        json = j;
    }

    public String getRazorpayKeyId() {
        return keyId;
    }

    @Transactional
    public void prepare(EventRegistration r, String method, BigDecimal requestedWallet) {
        prepareCommon(r.getUser(), r.getAmount(), method, requestedWallet, r.getRegistrationNo(), "EVENT_REGISTRATION",
                r.getId(), r.getRazorpayAmount(), new Setter() {
                    public void set(BigDecimal w, BigDecimal rp, String m, String status, String order, String tx) {
                        r.setWalletAmountUsed(w);
                        r.setRazorpayAmount(rp);
                        r.setPaymentMethod(m);
                        r.setPaymentStatus(status);
                        r.setRazorpayOrderId(order);
                        r.setWalletTransactionReference(tx);
                        if ("PAID".equals(status))
                            r.setRegistrationStatus("REGISTERED");
                    }
                });
    }

    @Transactional
    public void prepare(ServiceRegistration r, String method, BigDecimal requestedWallet) {
        prepareCommon(r.getUser(), r.getAmount(), method, requestedWallet, r.getRegistrationNo(),
                "SERVICE_REGISTRATION", r.getId(), r.getRazorpayAmount(), new Setter() {
                    public void set(BigDecimal w, BigDecimal rp, String m, String status, String order, String tx) {
                        r.setWalletAmountUsed(w);
                        r.setRazorpayAmount(rp);
                        r.setPaymentMethod(m);
                        r.setPaymentStatus(status);
                        r.setRazorpayOrderId(order);
                        r.setWalletTransactionReference(tx);
                        if ("PAID".equals(status) || "NOT_REQUIRED".equals(status))
                            r.setRegistrationStatus("CONFIRMED");
                    }
                });
    }

    @Transactional
    public void prepare(CompetitionRegistration r, String method, BigDecimal requestedWallet) {
        prepareCommon(r.getUser(), r.getAmount(), method, requestedWallet, r.getRegistrationNo(),
                "COMPETITION_REGISTRATION", r.getId(), r.getRazorpayAmount(), new Setter() {
                    public void set(BigDecimal w, BigDecimal rp, String m, String status, String order, String tx) {
                        r.setWalletAmountUsed(w);
                        r.setRazorpayAmount(rp);
                        r.setPaymentMethod(m);
                        r.setStatus("PAID".equals(status) ? "CONFIRMED" : "PENDING");
                        r.setRazorpayOrderId(order);
                        r.setWalletTransactionReference(tx);
                    }
                });
    }

    private interface Setter {
        void set(BigDecimal w, BigDecimal rp, String method, String status, String order, String tx);
    }

    private void prepareCommon(User user, BigDecimal total, String method, BigDecimal requested, String ref,
            String type, Long id, BigDecimal ignored, Setter setter) {
        String choice = method == null ? "RAZORPAY" : method.trim().toUpperCase();
        if (total.signum() == 0) {
            setter.set(BigDecimal.ZERO, BigDecimal.ZERO, "FREE", "NOT_REQUIRED", null, null);
            txService.recordCreated(type, id, ref, user, "FREE", "NONE", null, total, BigDecimal.ZERO, BigDecimal.ZERO,
                    "NOT_REQUIRED");
            return;
        }
        if (!choice.equals("WALLET") && !choice.equals("RAZORPAY") && !choice.equals("WALLET_RAZORPAY"))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unsupported payment method");
        BigDecimal walletPart = BigDecimal.ZERO;
        if (choice.equals("WALLET") || choice.equals("WALLET_RAZORPAY")) {
            if (user == null)
                throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Sign in to use wallet payment");
            Wallet w = walletRepository.findByUser_Id(user.getId())
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.CONFLICT, "Wallet not found"));
            BigDecimal spendable = w.getSpendableBalance();
            walletPart = choice.equals("WALLET") ? total : (requested == null ? spendable.min(total) : requested);
            if (walletPart.signum() <= 0 || walletPart.compareTo(total) > 0 || walletPart.compareTo(spendable) > 0)
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Invalid or insufficient wallet amount");
        }
        BigDecimal razor = total.subtract(walletPart);
        if (razor.signum() == 0) {
            Wallet w = walletRepository.findByUser_Id(user.getId()).orElseThrow();
            WalletTransaction tx = ledger.debit(w.getId(), WalletTransactionType.PURCHASE, walletPart, type, ref,
                    type + ":" + ref + ":WALLET", "Wallet payment for " + ref);
            setter.set(walletPart, BigDecimal.ZERO, "WALLET", "PAID", null, tx.getReferenceNumber());
            txService.recordCreated(type, id, ref, user, "WALLET", "WALLET", null, total, walletPart, BigDecimal.ZERO,
                    "PAID");
            return;
        }
        if (walletPart.signum() > 0) {
            Wallet w = walletRepository.findByUser_Id(user.getId()).orElseThrow();
            w = walletRepository.findByIdForUpdate(w.getId()).orElseThrow();
            if (w.getSpendableBalance().compareTo(walletPart) < 0)
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Insufficient spendable wallet balance");
            w.setReservedBalance(w.getReservedBalance().add(walletPart));
            walletRepository.save(w);
        }
        String order = createRazorpayOrder(ref, id, razor);
        String usedMethod = walletPart.signum() > 0 ? "WALLET_RAZORPAY" : "RAZORPAY";
        setter.set(walletPart, razor, usedMethod, "PENDING", order, null);
        txService.recordCreated(type, id, ref, user, usedMethod, "RAZORPAY", order, total, walletPart, razor,
                "PENDING");
    }

    private String createRazorpayOrder(String ref, Long id, BigDecimal amount) {
        if (keyId.isBlank() || keySecret.isBlank())
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Razorpay is not configured");
        try {
            long paise = amount.movePointRight(2).longValueExact();
            String body = json.createObjectNode().put("amount", paise).put("currency", "INR").put("receipt", ref)
                    .toString();
            String auth = Base64.getEncoder()
                    .encodeToString((keyId + ":" + keySecret).getBytes(StandardCharsets.UTF_8));
            HttpRequest req = HttpRequest.newBuilder(URI.create(baseUrl + "/orders"))
                    .header("Authorization", "Basic " + auth).header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(body)).build();
            HttpResponse<String> res = http.send(req, HttpResponse.BodyHandlers.ofString());
            if (res.statusCode() < 200 || res.statusCode() >= 300)
                throw new IllegalStateException("Razorpay order creation failed");
            return json.readTree(res.body()).path("id").asString();
        } catch (Exception ex) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Unable to create Razorpay order", ex);
        }
    }

    @Transactional
    public void failEvent(String regNo, String email) {
        EventRegistration r = events.findByRegistrationNo(regNo)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Event registration not found"));
        assertOwner(r.getUser(), email);
        if (!"PENDING".equals(r.getPaymentStatus()))
            return;
        releaseReservation(r.getUser(), r.getWalletAmountUsed());
        r.setPaymentStatus("FAILED");
        r.setRegistrationStatus("CANCELLED");
        txService.markFailed("EVENT_REGISTRATION", regNo, r.getRazorpayOrderId(), "Payment cancelled or failed");
    }

    @Transactional
    public void failService(String regNo, String email) {
        ServiceRegistration r = services.findByRegistrationNo(regNo)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Service booking not found"));
        assertOwner(r.getUser(), email);
        if (!"PENDING".equals(r.getPaymentStatus()))
            return;
        releaseReservation(r.getUser(), r.getWalletAmountUsed());
        r.setPaymentStatus("FAILED");
        r.setRegistrationStatus("CANCELLED");
        txService.markFailed("SERVICE_REGISTRATION", regNo, r.getRazorpayOrderId(), "Payment cancelled or failed");
    }

    @Transactional
    public void failCompetition(String regNo, String email) {
        CompetitionRegistration r = competitions.findByRegistrationNo(regNo).orElseThrow(
                () -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Competition registration not found"));
        assertOwner(r.getUser(), email);
        if (!"PENDING".equals(r.getStatus()))
            return;
        releaseReservation(r.getUser(), r.getWalletAmountUsed());
        r.setStatus("CANCELLED");
        txService.markFailed("COMPETITION_REGISTRATION", regNo, r.getRazorpayOrderId(), "Payment cancelled or failed");
    }

    private void assertOwner(User user, String email) {
        if (user == null || email == null || !user.getEmail().equalsIgnoreCase(email))
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Registration not found");
    }

    private void releaseReservation(User user, BigDecimal amount) {
        if (user == null || amount == null || amount.signum() <= 0)
            return;
        Wallet w = walletRepository.findByUser_Id(user.getId()).orElseThrow();
        w = walletRepository.findByIdForUpdate(w.getId()).orElseThrow();
        if (w.getReservedBalance().compareTo(amount) >= 0) {
            w.setReservedBalance(w.getReservedBalance().subtract(amount));
            walletRepository.save(w);
        }
    }

    @Transactional
    public void verifyEvent(String regNo, String email, String orderId, String paymentId, String signature) {
        EventRegistration r = events.findByRegistrationNo(regNo)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Event registration not found"));
        assertOwner(r.getUser(), email);
        verify(orderId, paymentId, signature, r.getRazorpayAmount(), r.getRazorpayOrderId());
        if (r.getPaymentStatus().equals("PAID"))
            return;
        if (r.getWalletAmountUsed().signum() > 0)
            commitReserved(r.getUser(), r.getWalletAmountUsed(), "EVENT_REGISTRATION", regNo);
        r.setRazorpayPaymentId(paymentId);
        r.setPaymentStatus("PAID");
        r.setRegistrationStatus("REGISTERED");
        txService.markPaid("EVENT_REGISTRATION", regNo, orderId, paymentId, signature);
    }

    @Transactional
    public void verifyService(String regNo, String email, String orderId, String paymentId, String signature) {
        ServiceRegistration r = services.findByRegistrationNo(regNo)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Service booking not found"));
        assertOwner(r.getUser(), email);
        verify(orderId, paymentId, signature, r.getRazorpayAmount(), r.getRazorpayOrderId());
        if (r.getPaymentStatus().equals("PAID"))
            return;
        if (r.getWalletAmountUsed().signum() > 0)
            commitReserved(r.getUser(), r.getWalletAmountUsed(), "SERVICE_REGISTRATION", regNo);
        r.setRazorpayPaymentId(paymentId);
        r.setPaymentStatus("PAID");
        r.setRegistrationStatus("CONFIRMED");
        txService.markPaid("SERVICE_REGISTRATION", regNo, orderId, paymentId, signature);
    }

    @Transactional
    public void verifyCompetition(String regNo, String email, String orderId, String paymentId, String signature) {
        CompetitionRegistration r = competitions.findByRegistrationNo(regNo).orElseThrow(
                () -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Competition registration not found"));
        assertOwner(r.getUser(), email);
        verify(orderId, paymentId, signature, r.getRazorpayAmount(), r.getRazorpayOrderId());
        if ("CONFIRMED".equals(r.getStatus()))
            return;
        if (r.getWalletAmountUsed().signum() > 0)
            commitReserved(r.getUser(), r.getWalletAmountUsed(), "COMPETITION_REGISTRATION", regNo);
        r.setRazorpayPaymentId(paymentId);
        r.setStatus("CONFIRMED");
        txService.markPaid("COMPETITION_REGISTRATION", regNo, orderId, paymentId, signature);
    }

    private void verify(String order, String payment, String signature, BigDecimal expected, String stored) {
        if (stored == null || !stored.equals(order))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Payment order does not match registration");
        String expectedSig = hmac(keySecret, order + "|" + payment);
        if (signature == null || !MessageDigest.isEqual(expectedSig.getBytes(StandardCharsets.UTF_8),
                signature.getBytes(StandardCharsets.UTF_8)))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid Razorpay signature");
        try {
            String auth = Base64.getEncoder()
                    .encodeToString((keyId + ":" + keySecret).getBytes(StandardCharsets.UTF_8));
            HttpRequest req = HttpRequest.newBuilder(URI.create(baseUrl + "/payments/" + payment))
                    .header("Authorization", "Basic " + auth).GET().build();
            HttpResponse<String> res = http.send(req, HttpResponse.BodyHandlers.ofString());
            if (res.statusCode() < 200 || res.statusCode() >= 300)
                throw new IllegalStateException();
            var node = json.readTree(res.body());
            if (!order.equals(node.path("order_id").asString())
                    || node.path("amount").asLong(-1) != expected.movePointRight(2).longValueExact()
                    || !"INR".equals(node.path("currency").asString())
                    || !"captured".equals(node.path("status").asString()))
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "Payment is not captured for the expected amount");
        } catch (ResponseStatusException ex) {
            throw ex;
        } catch (Exception ex) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Could not verify Razorpay payment", ex);
        }
    }

    private void commitReserved(User user, BigDecimal amount, String type, String ref) {
        Wallet w = walletRepository.findByUser_Id(user.getId()).orElseThrow();
        w = walletRepository.findByIdForUpdate(w.getId()).orElseThrow();
        if (w.getReservedBalance().compareTo(amount) < 0)
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Wallet reservation is missing");
        w.setReservedBalance(w.getReservedBalance().subtract(amount));
        walletRepository.save(w);
        ledger.debit(w.getId(), WalletTransactionType.PURCHASE, amount, type, ref, type + ":" + ref + ":WALLET",
                "Wallet contribution for " + ref);
    }

    private String hmac(String secret, String value) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            return HexFormat.of().formatHex(mac.doFinal(value.getBytes(StandardCharsets.UTF_8)));
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }
}
