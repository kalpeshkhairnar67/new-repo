package com.laviab.backend.service.customer;

import com.laviab.backend.entity.Order;
import com.laviab.backend.entity.Wallet;
import com.laviab.backend.entity.WalletTransaction;
import com.laviab.backend.enums.WalletStatus;
import com.laviab.backend.enums.WalletTransactionType;
import com.laviab.backend.repository.WalletRepository;
import com.laviab.backend.repository.WalletTransactionRepository;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;

@Service
public class WalletOrderReservationService {

    private final JdbcTemplate jdbcTemplate;
    private final WalletRepository walletRepository;
    private final WalletTransactionRepository transactionRepository;
    private final WalletLedgerService walletLedgerService;

    public WalletOrderReservationService(
            JdbcTemplate jdbcTemplate,
            WalletRepository walletRepository,
            WalletTransactionRepository transactionRepository,
            WalletLedgerService walletLedgerService
    ) {
        this.jdbcTemplate = jdbcTemplate;
        this.walletRepository = walletRepository;
        this.transactionRepository = transactionRepository;
        this.walletLedgerService = walletLedgerService;
    }

    @Transactional
    public void reserveForOrder(Order order) {
        BigDecimal amount = money(order.getWalletAmountUsed());
        if (amount.signum() <= 0) {
            return;
        }

        WalletReservation existing = findForUpdate(order.getId());
        if (existing != null) {
            if (existing.amount.compareTo(amount) != 0 ||
                    !existing.walletId.equals(
                            walletForUser(order.getUser().getId()).getId()
                    ) ||
                    !"HELD".equals(existing.status)) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "A different wallet reservation already exists for this order"
                );
            }
            return;
        }

        Wallet wallet = walletForUser(order.getUser().getId());
        wallet = lockWallet(wallet.getId());
        if (wallet.getStatus() != WalletStatus.ACTIVE ||
                wallet.getSpendableBalance().compareTo(amount) < 0) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Insufficient spendable wallet balance"
            );
        }

        wallet.setReservedBalance(
                money(wallet.getReservedBalance().add(amount))
        );
        walletRepository.save(wallet);

        jdbcTemplate.update(
                """
                INSERT INTO order_wallet_reservations (
                    order_id,
                    wallet_id,
                    amount,
                    reservation_status,
                    created_at,
                    updated_at
                )
                VALUES (?, ?, ?, 'HELD', CURRENT_TIMESTAMP(6), CURRENT_TIMESTAMP(6))
                """,
                order.getId(),
                wallet.getId(),
                amount
        );
    }

    @Transactional
    public boolean canCommitForOrder(Order order) {
        BigDecimal amount = money(order.getWalletAmountUsed());
        if (amount.signum() <= 0) {
            return true;
        }

        WalletReservation reservation = findForUpdate(order.getId());
        if (reservation != null) {
            if ("COMMITTED".equals(reservation.status)) {
                return true;
            }
            if (!"HELD".equals(reservation.status) ||
                    reservation.amount.compareTo(amount) != 0) {
                return false;
            }

            Wallet wallet = lockWallet(reservation.walletId);
            return wallet.getReservedBalance().compareTo(amount) >= 0
                    && wallet.getBalance().compareTo(amount) >= 0;
        }

        Wallet wallet = walletRepository
                .findByUser_Id(order.getUser().getId())
                .map(found -> lockWallet(found.getId()))
                .orElse(null);
        return wallet != null
                && wallet.getStatus() == WalletStatus.ACTIVE
                && wallet.getSpendableBalance().compareTo(amount) >= 0;
    }

    @Transactional
    public void commitForOrder(Order order) {
        BigDecimal amount = money(order.getWalletAmountUsed());
        if (amount.signum() <= 0) {
            return;
        }

        WalletReservation reservation = findForUpdate(order.getId());
        if (reservation == null) {
            walletLedgerService.debit(
                    walletForUser(order.getUser().getId()).getId(),
                    WalletTransactionType.PURCHASE,
                    amount,
                    "ORDER",
                    order.getOrderNumber(),
                    walletDebitKey(order),
                    "Wallet contribution for order " + order.getOrderNumber()
            );
            return;
        }

        if ("COMMITTED".equals(reservation.status)) {
            return;
        }
        if (!"HELD".equals(reservation.status) ||
                reservation.amount.compareTo(amount) != 0) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Wallet reservation is no longer active"
            );
        }

        Wallet wallet = lockWallet(reservation.walletId);
        if (wallet.getReservedBalance().compareTo(amount) < 0 ||
                wallet.getBalance().compareTo(amount) < 0) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Wallet reservation cannot be committed"
            );
        }

        String idempotencyKey = walletDebitKey(order);
        WalletTransaction existingTransaction = transactionRepository
                .findByIdempotencyKey(idempotencyKey)
                .orElse(null);

        if (existingTransaction == null) {
            BigDecimal balanceBefore = wallet.getBalance();
            wallet.setBalance(money(balanceBefore.subtract(amount)));
            wallet.setReservedBalance(
                    money(wallet.getReservedBalance().subtract(amount))
            );
            walletRepository.save(wallet);

            WalletTransaction transaction = new WalletTransaction();
            transaction.setWallet(wallet);
            transaction.setTransactionType(WalletTransactionType.PURCHASE);
            transaction.setAmount(amount);
            transaction.setBalanceBefore(balanceBefore);
            transaction.setBalanceAfter(wallet.getBalance());
            transaction.setReferenceType("ORDER");
            transaction.setReferenceId(order.getOrderNumber());
            transaction.setIdempotencyKey(idempotencyKey);
            transaction.setDescription(
                    "Wallet contribution for order " + order.getOrderNumber()
            );
            transactionRepository.save(transaction);
        } else {
            if (!existingTransaction.getWallet().getId()
                    .equals(wallet.getId())
                    || existingTransaction.getTransactionType()
                    != WalletTransactionType.PURCHASE
                    || existingTransaction.getAmount().compareTo(amount) != 0) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Wallet debit does not match this order"
                );
            }
            wallet.setReservedBalance(
                    money(wallet.getReservedBalance().subtract(amount))
            );
            walletRepository.save(wallet);
        }

        updateReservationStatus(
                order.getId(),
                "HELD",
                "COMMITTED",
                "committed_at"
        );
    }

    @Transactional
    public void releaseForOrder(Long orderId) {
        WalletReservation reservation = findForUpdate(orderId);
        if (reservation == null || !"HELD".equals(reservation.status)) {
            return;
        }

        Wallet wallet = lockWallet(reservation.walletId);
        if (wallet.getReservedBalance().compareTo(reservation.amount) < 0) {
            throw new IllegalStateException(
                    "Wallet reserved balance is below the order hold"
            );
        }

        wallet.setReservedBalance(
                money(wallet.getReservedBalance().subtract(reservation.amount))
        );
        walletRepository.save(wallet);
        updateReservationStatus(
                orderId,
                "HELD",
                "RELEASED",
                "released_at"
        );
    }

    @Transactional
    public void refundOrReleaseForCancellation(Order order) {
        WalletReservation reservation = findForUpdate(order.getId());
        if (reservation != null) {
            if ("HELD".equals(reservation.status)) {
                releaseForOrder(order.getId());
                return;
            }
            if (!"COMMITTED".equals(reservation.status)) {
                return;
            }

            creditWallet(order, reservation.walletId, reservation.amount);
            updateReservationStatus(
                    order.getId(),
                    "COMMITTED",
                    "REFUNDED",
                    "refunded_at"
            );
            return;
        }

        boolean walletWasDebited =
                !"RAZORPAY".equals(order.getPaymentMethod())
                        || "PAID".equals(order.getPaymentStatus());
        BigDecimal amount = money(order.getWalletAmountUsed());
        if (walletWasDebited && amount.signum() > 0) {
            Wallet wallet = walletForUser(order.getUser().getId());
            creditWallet(order, wallet.getId(), amount);
        }
    }

    private void creditWallet(
            Order order,
            Long walletId,
            BigDecimal amount
    ) {
        walletLedgerService.credit(
                walletId,
                WalletTransactionType.REFUND,
                amount,
                "ORDER",
                order.getOrderNumber(),
                "ORDER:" + order.getOrderNumber() + ":WALLET:CANCEL_REFUND",
                "Wallet refund for cancelled order " + order.getOrderNumber()
        );
    }

    private Wallet walletForUser(Long userId) {
        return walletRepository.findByUser_Id(userId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Wallet not found for this order"
                ));
    }

    private Wallet lockWallet(Long walletId) {
        return walletRepository.findByIdForUpdate(walletId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Wallet is unavailable"
                ));
    }

    private WalletReservation findForUpdate(Long orderId) {
        List<WalletReservation> reservations = jdbcTemplate.query(
                """
                SELECT wallet_id, amount, reservation_status
                FROM order_wallet_reservations
                WHERE order_id = ?
                FOR UPDATE
                """,
                (rs, rowNum) -> new WalletReservation(
                        rs.getLong("wallet_id"),
                        rs.getBigDecimal("amount"),
                        rs.getString("reservation_status")
                ),
                orderId
        );
        if (reservations.size() > 1) {
            throw new IllegalStateException(
                    "Multiple wallet reservations exist for one order"
            );
        }
        return reservations.isEmpty() ? null : reservations.get(0);
    }

    private void updateReservationStatus(
            Long orderId,
            String expectedStatus,
            String nextStatus,
            String timestampColumn
    ) {
        if (!List.of("committed_at", "released_at", "refunded_at")
                .contains(timestampColumn)) {
            throw new IllegalArgumentException(
                    "Unsupported wallet reservation timestamp"
            );
        }
        int updated = jdbcTemplate.update(
                "UPDATE order_wallet_reservations " +
                        "SET reservation_status = ?, " + timestampColumn +
                        " = CURRENT_TIMESTAMP(6), updated_at = CURRENT_TIMESTAMP(6) " +
                        "WHERE order_id = ? AND reservation_status = ?",
                nextStatus,
                orderId,
                expectedStatus
        );
        if (updated != 1) {
            throw new IllegalStateException(
                    "Wallet reservation state changed unexpectedly"
            );
        }
    }

    private String walletDebitKey(Order order) {
        return "ORDER:" + order.getOrderNumber() + ":WALLET";
    }

    private BigDecimal money(BigDecimal amount) {
        return amount == null
                ? BigDecimal.ZERO.setScale(2)
                : amount.setScale(2, RoundingMode.HALF_UP);
    }

    private static class WalletReservation {
        private final Long walletId;
        private final BigDecimal amount;
        private final String status;

        private WalletReservation(
                Long walletId,
                BigDecimal amount,
                String status
        ) {
            this.walletId = walletId;
            this.amount = amount;
            this.status = status;
        }
    }
}
