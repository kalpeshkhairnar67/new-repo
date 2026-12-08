
package com.laviab.backend.service.admin;

import com.laviab.backend.dto.request.CreateRefundAllocationRequest;
import com.laviab.backend.dto.response.RefundAllocationResponse;
import com.laviab.backend.entity.*;
import com.laviab.backend.enums.*;
import com.laviab.backend.repository.*;
import com.laviab.backend.service.customer.PaymentRefundService;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.UUID;

@Service
public class RefundAllocationService {

    private final OrderRepository orderRepository;
    private final UserRepository userRepository;
    private final ReturnRequestRepository returnRequestRepository;
    private final OrderCancellationRequestRepository cancellationRepository;
    private final RefundAllocationRepository allocationRepository;
    private final WalletRepository walletRepository;
    private final WalletTransactionRepository walletTransactionRepository;
    private final OrderPaymentRefundRepository paymentRefundRepository;
    private final PaymentRefundService paymentRefundService;

    public RefundAllocationService(
            OrderRepository orderRepository,
            UserRepository userRepository,
            ReturnRequestRepository returnRequestRepository,
            OrderCancellationRequestRepository cancellationRepository,
            RefundAllocationRepository allocationRepository,
            WalletRepository walletRepository,
            WalletTransactionRepository walletTransactionRepository,
            OrderPaymentRefundRepository paymentRefundRepository,
            PaymentRefundService paymentRefundService
    ) {
        this.orderRepository = orderRepository;
        this.userRepository = userRepository;
        this.returnRequestRepository = returnRequestRepository;
        this.cancellationRepository = cancellationRepository;
        this.allocationRepository = allocationRepository;
        this.walletRepository = walletRepository;
        this.walletTransactionRepository = walletTransactionRepository;
        this.paymentRefundRepository = paymentRefundRepository;
        this.paymentRefundService = paymentRefundService;
    }

    @Transactional
    public RefundAllocationResponse createRefundAllocation(
            String adminEmail,
            CreateRefundAllocationRequest input
    ) {
        User admin = getUser(adminEmail);

        String idempotencyKey =
                input.idempotencyKey() != null && !input.idempotencyKey().isBlank()
                        ? input.idempotencyKey().trim()
                        : UUID.randomUUID().toString();

        RefundAllocation existing =
                allocationRepository.findByIdempotencyKey(
                        idempotencyKey
                ).orElse(null);

        if (existing != null) {
            validateIdempotentReuse(existing, input);
            return toResponse(existing);
        }

        Order order = orderRepository.findByIdForUpdate(input.orderId())
                .orElseThrow(() -> notFound("Order not found"));

        validateRequestLink(order, input);

        BigDecimal total = money(input.totalRefundAmount());
        BigDecimal wallet = money(input.walletAmount());
        BigDecimal razorpay = money(input.razorpayAmount());
        BigDecimal manual = money(input.manualAmount());

        if (total.signum() <= 0) {
            throw badRequest("Refund amount must be greater than zero");
        }

        if (wallet.signum() < 0
                || razorpay.signum() < 0
                || manual.signum() < 0) {
            throw badRequest("Refund allocation legs cannot be negative");
        }

        RefundMode mode = parseMode(input.refundMode());
        RefundReason reason = parseReason(input.refundReason());

        BigDecimal[] allocation = calculateAllocation(
                order, mode, total, wallet, razorpay, manual
        );

        wallet = allocation[0];
        razorpay = allocation[1];
        manual = allocation[2];

        if (wallet.add(razorpay).add(manual).compareTo(total) != 0) {
            throw badRequest(
                    "Wallet, Razorpay and manual amounts must equal the refund total"
            );
        }

        validateRemainingRefundable(order, total);

        if (razorpay.signum() > 0
                && (order.getRazorpayPaymentId() == null
                || order.getRazorpayPaymentId().isBlank())) {
            throw conflict(
                    "Razorpay payment ID is missing for this order"
            );
        }

        RefundAllocation entity = new RefundAllocation();
        entity.setOrder(order);
        entity.setRefundMode(mode);
        entity.setRefundReason(reason);
        entity.setTotalRefundAmount(total);
        entity.setWalletAmount(wallet);
        entity.setRazorpayAmount(razorpay);
        entity.setManualAmount(manual);
        entity.setRequestedBy(admin);
        entity.setApprovedBy(admin);
        entity.setCustomerNote(input.customerNote());
        entity.setAdminNote(input.adminNote());
        entity.setIdempotencyKey(idempotencyKey);

        if (input.returnRequestId() != null) {
            ReturnRequest returnRequest =
                    returnRequestRepository.findById(
                            input.returnRequestId()
                    ).orElseThrow(() -> notFound(
                            "Return request not found"
                    ));

            if (!returnRequest.getOrder().getId().equals(order.getId())) {
                throw badRequest(
                        "Return request does not belong to this order"
                );
            }

            entity.setReturnRequest(returnRequest);
        }

        if (input.cancellationRequestId() != null) {
            OrderCancellationRequest cancellation =
                    cancellationRepository.findById(
                            input.cancellationRequestId()
                    ).orElseThrow(() -> notFound(
                            "Cancellation request not found"
                    ));

            if (!cancellation.getOrder().getId().equals(order.getId())) {
                throw badRequest(
                        "Cancellation request does not belong to this order"
                );
            }

            entity.setCancellationRequest(cancellation);
        }

        RefundAllocation saved = allocationRepository.save(entity);

        entity.setWalletStatus(
                wallet.signum() > 0
                        ? RefundLegStatus.PENDING
                        : RefundLegStatus.NOT_REQUIRED
        );

        entity.setRazorpayStatus(
                razorpay.signum() > 0
                        ? RefundLegStatus.PENDING
                        : RefundLegStatus.NOT_REQUIRED
        );

        entity.setManualStatus(
                manual.signum() > 0
                        ? RefundLegStatus.PENDING
                        : RefundLegStatus.NOT_REQUIRED
        );

        allocationRepository.save(entity);

        if (wallet.signum() > 0) {
            creditWallet(saved);
            saved.setWalletStatus(RefundLegStatus.PROCESSED);
        }

        if (razorpay.signum() > 0) {
            String gatewayKey = stableGatewayKey(saved.getIdempotencyKey());

            paymentRefundService.queueRefund(
                    order,
                    order.getRazorpayPaymentId(),
                    razorpay,
                    reason.name(),
                    saved,
                    gatewayKey
            );

            saved.setRazorpayStatus(RefundLegStatus.PENDING);
        }

        refreshAllocationStatus(saved);
        allocationRepository.save(saved);

        return toResponse(saved);
    }

    @Transactional(readOnly = true)
    public List<RefundAllocationResponse> getAdminRefunds(
            String status,
            String orderNumber
    ) {
        List<RefundAllocation> allocations;

        if (status == null || status.isBlank()) {
            allocations = allocationRepository.findAll();
        } else {
            RefundAllocationStatus parsed;

            try {
                parsed = RefundAllocationStatus.valueOf(
                        status.toUpperCase()
                );
            } catch (IllegalArgumentException ex) {
                throw badRequest("Invalid refund allocation status");
            }

            allocations = allocationRepository
                    .findByAllocationStatusOrderByCreatedAtAsc(parsed);
        }

        return allocations.stream()
                .filter(allocation ->
                        orderNumber == null
                                || orderNumber.isBlank()
                                || allocation.getOrder().getOrderNumber()
                                .equalsIgnoreCase(orderNumber))
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public RefundAllocationResponse getRefundAllocation(Long id) {
        return toResponse(getAllocation(id));
    }

    @Transactional
    public RefundAllocationResponse retryRefund(
            String adminEmail,
            Long allocationId
    ) {
        User admin = getUser(adminEmail);

        RefundAllocation allocation =
                allocationRepository.findByIdForUpdate(allocationId)
                        .orElseThrow(() -> notFound(
                                "Refund allocation not found"
                        ));

        if (allocation.getRazorpayStatus() != RefundLegStatus.FAILED) {
            throw conflict(
                    "Only failed Razorpay refund legs can be retried here"
            );
        }

        if (allocation.getRazorpayAmount().signum() <= 0) {
            throw conflict("This allocation has no Razorpay refund leg");
        }

        List<OrderPaymentRefund> attempts =
                paymentRefundRepository
                        .findByRefundAllocation_IdOrderByCreatedAtAsc(
                                allocationId
                        );

        String retryKey = UUID.nameUUIDFromBytes(
                (
                        allocation.getIdempotencyKey()
                                + ":retry:"
                                + (attempts.size() + 1)
                ).getBytes(StandardCharsets.UTF_8)
        ).toString();

        paymentRefundService.queueRefund(
                allocation.getOrder(),
                allocation.getOrder().getRazorpayPaymentId(),
                allocation.getRazorpayAmount(),
                allocation.getRefundReason().name(),
                allocation,
                retryKey
        );

        allocation.setRazorpayStatus(RefundLegStatus.PENDING);
        allocation.setAllocationStatus(
                RefundAllocationStatus.PROCESSING
        );
        allocation.setApprovedBy(admin);
        allocation.setFailureReason(null);

        allocationRepository.save(allocation);

        return toResponse(allocation);
    }

    @Transactional
    public RefundAllocationResponse completeManualPayout(
            String adminEmail,
            Long allocationId,
            String note
    ) {
        User admin = getUser(adminEmail);

        RefundAllocation allocation =
                allocationRepository.findByIdForUpdate(allocationId)
                        .orElseThrow(() -> notFound(
                                "Refund allocation not found"
                        ));

        if (allocation.getManualAmount().signum() <= 0
                || allocation.getManualStatus()
                        == RefundLegStatus.NOT_REQUIRED) {
            throw conflict("This allocation has no manual payout leg");
        }

        if (allocation.getAllocationStatus()
                == RefundAllocationStatus.CANCELLED) {
            throw conflict("Cancelled refund allocation cannot be completed");
        }

        if (allocation.getManualStatus() == RefundLegStatus.PROCESSED) {
            return toResponse(allocation);
        }

        allocation.setManualStatus(RefundLegStatus.PROCESSED);
        allocation.setApprovedBy(admin);
        allocation.setFailureReason(null);

        if (note != null && !note.isBlank()) {
            String existingNote = allocation.getAdminNote();
            allocation.setAdminNote(
                    existingNote == null || existingNote.isBlank()
                            ? note.trim()
                            : existingNote + " | " + note.trim()
            );
        }

        refreshAllocationStatus(allocation);
        allocationRepository.save(allocation);

        return toResponse(allocation);
    }

    private void validateIdempotentReuse(
            RefundAllocation existing,
            CreateRefundAllocationRequest input
    ) {
        RefundMode requestedMode = parseMode(input.refundMode());
        RefundReason requestedReason = parseReason(input.refundReason());
        BigDecimal requestedTotal = money(input.totalRefundAmount());

        Long existingReturnId = existing.getReturnRequest() == null
                ? null : existing.getReturnRequest().getId();
        Long existingCancelId = existing.getCancellationRequest() == null
                ? null : existing.getCancellationRequest().getId();

        boolean mismatch =
                !existing.getOrder().getId().equals(input.orderId())
                        || existing.getRefundMode() != requestedMode
                        || existing.getRefundReason() != requestedReason
                        || existing.getTotalRefundAmount()
                                .compareTo(requestedTotal) != 0
                        || !java.util.Objects.equals(
                                existingReturnId, input.returnRequestId())
                        || !java.util.Objects.equals(
                                existingCancelId,
                                input.cancellationRequestId());

        if (!mismatch && requestedMode == RefundMode.CUSTOM_SPLIT) {
            mismatch =
                    existing.getWalletAmount()
                            .compareTo(money(input.walletAmount())) != 0
                    || existing.getRazorpayAmount()
                            .compareTo(money(input.razorpayAmount())) != 0
                    || existing.getManualAmount()
                            .compareTo(money(input.manualAmount())) != 0;
        }

        if (mismatch) {
            throw conflict(
                    "Idempotency key was already used for a different refund allocation"
            );
        }
    }

    private BigDecimal[] calculateAllocation(
            Order order,
            RefundMode mode,
            BigDecimal total,
            BigDecimal requestedWallet,
            BigDecimal requestedRazorpay,
            BigDecimal requestedManual
    ) {
        BigDecimal wallet = BigDecimal.ZERO;
        BigDecimal razorpay = BigDecimal.ZERO;
        BigDecimal manual = BigDecimal.ZERO;

        switch (mode) {

            case WALLET_ONLY -> wallet = total;

            case MANUAL_PAYOUT -> manual = total;

            case CUSTOM_SPLIT -> {
                wallet = requestedWallet;
                razorpay = requestedRazorpay;
                manual = requestedManual;
            }

            case ORIGINAL_SOURCE -> {
                BigDecimal originalWallet = zero(order.getWalletAmountUsed());
                BigDecimal originalRazorpay = zero(order.getRazorpayAmount());
                BigDecimal originalManual = zero(order.getCodAmount());

                BigDecimal originalTotal = originalWallet
                        .add(originalRazorpay)
                        .add(originalManual);

                if (originalTotal.signum() <= 0) {
                    throw conflict(
                            "Original payment contributions are unavailable"
                    );
                }

                wallet = total.multiply(originalWallet)
                        .divide(originalTotal, 2, RoundingMode.DOWN);

                razorpay = total.multiply(originalRazorpay)
                        .divide(originalTotal, 2, RoundingMode.DOWN);

                manual = total.subtract(wallet).subtract(razorpay);
            }
        }

        return new BigDecimal[]{wallet, razorpay, manual};
    }

    private void validateRemainingRefundable(
            Order order,
            BigDecimal requested
    ) {
        BigDecimal alreadyAllocated =
                allocationRepository
                        .findByOrder_IdOrderByCreatedAtDesc(order.getId())
                        .stream()
                        .filter(a -> a.getAllocationStatus()
                                != RefundAllocationStatus.CANCELLED)
                        .map(RefundAllocation::getTotalRefundAmount)
                        .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal maximum = zero(order.getTotalAmount());
        BigDecimal remaining = maximum.subtract(alreadyAllocated);

        if (requested.compareTo(remaining) > 0) {
            throw conflict(
                    "Refund exceeds remaining refundable amount: "
                            + remaining
            );
        }
    }

    private void validateRequestLink(
            Order order,
            CreateRefundAllocationRequest input
    ) {
        if (input.returnRequestId() == null
                && input.cancellationRequestId() == null
                && input.refundReason() != null
                && !input.refundReason().equals("GOODWILL")
                && !input.refundReason().equals("OTHER")) {
            throw badRequest(
                    "A return or cancellation request is required for this refund reason"
            );
        }
    }

    private void creditWallet(RefundAllocation allocation) {
        String walletKey = allocation.getIdempotencyKey() + "-WALLET";

        if (walletTransactionRepository
                .findByIdempotencyKey(walletKey).isPresent()) {
            return;
        }

        User customer = allocation.getOrder().getUser();

        Wallet wallet = walletRepository
                .findByUser_Id(customer.getId())
                .orElseGet(() -> {
                    Wallet created = new Wallet();
                    created.setUser(customer);
                    created.setBalance(BigDecimal.ZERO);
                    created.setCurrency("INR");
                    created.setStatus(WalletStatus.ACTIVE);
                    return walletRepository.save(created);
                });

        wallet = walletRepository.findByIdForUpdate(wallet.getId())
                .orElseThrow(() -> conflict("Customer wallet is unavailable"));

        if (wallet.getStatus() != WalletStatus.ACTIVE) {
            throw conflict("Customer wallet is not active");
        }

        BigDecimal before = zero(wallet.getBalance());
        BigDecimal after = before.add(allocation.getWalletAmount());

        wallet.setBalance(after);
        walletRepository.save(wallet);

        WalletTransaction transaction = new WalletTransaction();
        transaction.setWallet(wallet);
        transaction.setTransactionType(WalletTransactionType.REFUND);
        transaction.setAmount(allocation.getWalletAmount());
        transaction.setBalanceBefore(before);
        transaction.setBalanceAfter(after);
        transaction.setReferenceType("REFUND_ALLOCATION");
        transaction.setReferenceId(allocation.getOrder().getOrderNumber());
        transaction.setIdempotencyKey(walletKey);
        transaction.setDescription(
                "Refund allocation " + allocation.getId()
        );

        walletTransactionRepository.save(transaction);
    }

    private void refreshAllocationStatus(RefundAllocation allocation) {
        boolean walletDone =
                allocation.getWalletStatus() == RefundLegStatus.NOT_REQUIRED
                        || allocation.getWalletStatus() == RefundLegStatus.PROCESSED;

        boolean razorpayDone =
                allocation.getRazorpayStatus() == RefundLegStatus.NOT_REQUIRED
                        || allocation.getRazorpayStatus() == RefundLegStatus.PROCESSED;

        boolean manualDone =
                allocation.getManualStatus() == RefundLegStatus.NOT_REQUIRED
                        || allocation.getManualStatus() == RefundLegStatus.PROCESSED;

        boolean anyProcessed =
                allocation.getWalletStatus() == RefundLegStatus.PROCESSED
                        || allocation.getRazorpayStatus() == RefundLegStatus.PROCESSED
                        || allocation.getManualStatus() == RefundLegStatus.PROCESSED;

        boolean anyFailed =
                allocation.getWalletStatus() == RefundLegStatus.FAILED
                        || allocation.getRazorpayStatus() == RefundLegStatus.FAILED
                        || allocation.getManualStatus() == RefundLegStatus.FAILED;

        if (walletDone && razorpayDone && manualDone) {
            allocation.setAllocationStatus(
                    RefundAllocationStatus.PROCESSED
            );
            allocation.setProcessedAt(java.time.LocalDateTime.now());
        } else if (anyFailed) {
            allocation.setAllocationStatus(
                    anyProcessed
                            ? RefundAllocationStatus.PARTIALLY_PROCESSED
                            : RefundAllocationStatus.FAILED
            );
        } else if (anyProcessed) {
            allocation.setAllocationStatus(
                    RefundAllocationStatus.PARTIALLY_PROCESSED
            );
        } else {
            allocation.setAllocationStatus(
                    RefundAllocationStatus.PROCESSING
            );
        }
    }

    private RefundAllocation getAllocation(Long id) {
        return allocationRepository.findById(id)
                .orElseThrow(() -> notFound(
                        "Refund allocation not found"
                ));
    }

    private User getUser(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> notFound("Admin user not found"));
    }

    private RefundMode parseMode(String value) {
        try {
            return RefundMode.valueOf(value.toUpperCase());
        } catch (IllegalArgumentException ex) {
            throw badRequest("Invalid refund mode");
        }
    }

    private RefundReason parseReason(String value) {
        try {
            return RefundReason.valueOf(value.toUpperCase());
        } catch (IllegalArgumentException ex) {
            throw badRequest("Invalid refund reason");
        }
    }

    private String stableGatewayKey(String allocationKey) {
        return UUID.nameUUIDFromBytes(
                (allocationKey + ":RAZORPAY")
                        .getBytes(StandardCharsets.UTF_8)
        ).toString();
    }

    private BigDecimal money(BigDecimal value) {
        if (value == null) return BigDecimal.ZERO;
        return value.setScale(2, RoundingMode.UNNECESSARY);
    }

    private BigDecimal zero(BigDecimal value) {
        return value == null ? BigDecimal.ZERO : value;
    }

    private RefundAllocationResponse toResponse(
            RefundAllocation allocation
    ) {
        List<OrderPaymentRefund> attempts =
                paymentRefundRepository
                        .findByRefundAllocation_IdOrderByCreatedAtAsc(
                                allocation.getId()
                        );

        String razorpayRefundId = attempts.isEmpty()
                ? null
                : attempts.get(attempts.size() - 1)
                        .getRazorpayRefundId();

        return new RefundAllocationResponse(
                allocation.getId(),
                allocation.getOrder().getId(),
                allocation.getReturnRequest() == null
                        ? null : allocation.getReturnRequest().getId(),
                allocation.getCancellationRequest() == null
                        ? null : allocation.getCancellationRequest().getId(),
                allocation.getRefundMode(),
                allocation.getRefundReason(),
                allocation.getTotalRefundAmount(),
                allocation.getWalletAmount(),
                allocation.getRazorpayAmount(),
                allocation.getManualAmount(),
                allocation.getWalletStatus(),
                allocation.getRazorpayStatus(),
                allocation.getManualStatus(),
                allocation.getAllocationStatus(),
                razorpayRefundId,
                allocation.getFailureReason(),
                allocation.getCustomerNote(),
                allocation.getAdminNote(),
                allocation.getCreatedAt(),
                allocation.getProcessedAt()
        );
    }

    private ResponseStatusException notFound(String message) {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, message);
    }

    private ResponseStatusException badRequest(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }

    private ResponseStatusException conflict(String message) {
        return new ResponseStatusException(HttpStatus.CONFLICT, message);
    }
}
