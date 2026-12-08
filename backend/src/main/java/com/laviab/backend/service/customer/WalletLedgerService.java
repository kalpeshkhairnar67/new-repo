package com.laviab.backend.service.customer;

import com.laviab.backend.entity.Wallet;
import com.laviab.backend.entity.WalletTransaction;
import com.laviab.backend.enums.WalletStatus;
import com.laviab.backend.enums.WalletTransactionType;
import com.laviab.backend.repository.WalletRepository;
import com.laviab.backend.repository.WalletTransactionRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;

@Service
public class WalletLedgerService {

    private final WalletRepository walletRepository;
    private final WalletTransactionRepository transactionRepository;

    public WalletLedgerService(
            WalletRepository walletRepository,
            WalletTransactionRepository transactionRepository
    ) {
        this.walletRepository = walletRepository;
        this.transactionRepository = transactionRepository;
    }

    @Transactional
    public WalletTransaction credit(
            Long walletId,
            WalletTransactionType type,
            BigDecimal amount,
            String referenceType,
            String referenceId,
            String idempotencyKey,
            String description
    ) {
        validateAmount(amount);
        validateIdempotencyKey(idempotencyKey);

        Wallet wallet = lockWallet(walletId);

        WalletTransaction existing = transactionRepository
                .findByIdempotencyKey(idempotencyKey)
                .orElse(null);

        if (existing != null) {
            validateDuplicate(existing, walletId, type, amount);
            return existing;
        }

        if (type != WalletTransactionType.TOP_UP
                && type != WalletTransactionType.REFUND
                && type != WalletTransactionType.ADJUSTMENT
                && type != WalletTransactionType.REVERSAL) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "This transaction type cannot credit a wallet"
            );
        }

        if (type != WalletTransactionType.REFUND) {
            ensureWalletActive(wallet);
        }

        BigDecimal before = wallet.getBalance();
        BigDecimal after = before.add(amount);

        wallet.setBalance(after);
        walletRepository.save(wallet);

        WalletTransaction transaction = new WalletTransaction();
        transaction.setWallet(wallet);
        transaction.setTransactionType(type);
        transaction.setAmount(amount);
        transaction.setBalanceBefore(before);
        transaction.setBalanceAfter(after);
        transaction.setReferenceType(referenceType);
        transaction.setReferenceId(referenceId);
        transaction.setIdempotencyKey(idempotencyKey);
        transaction.setDescription(description);

        return transactionRepository.save(transaction);
    }

    @Transactional
    public WalletTransaction debit(
            Long walletId,
            WalletTransactionType type,
            BigDecimal amount,
            String referenceType,
            String referenceId,
            String idempotencyKey,
            String description
    ) {
        validateAmount(amount);
        validateIdempotencyKey(idempotencyKey);

        Wallet wallet = lockWallet(walletId);

        WalletTransaction existing = transactionRepository
                .findByIdempotencyKey(idempotencyKey)
                .orElse(null);

        if (existing != null) {
            validateDuplicate(existing, walletId, type, amount);
            return existing;
        }

        if (type != WalletTransactionType.PURCHASE
                && type != WalletTransactionType.ADJUSTMENT) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "This transaction type cannot debit a wallet"
            );
        }

        ensureWalletActive(wallet);

        BigDecimal spendable = wallet.getBalance()
                .subtract(wallet.getReservedBalance());

        if (spendable.compareTo(amount) < 0) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Insufficient spendable wallet balance"
            );
        }

        BigDecimal before = wallet.getBalance();
        BigDecimal after = before.subtract(amount);

        wallet.setBalance(after);
        walletRepository.save(wallet);

        WalletTransaction transaction = new WalletTransaction();
        transaction.setWallet(wallet);
        transaction.setTransactionType(type);
        transaction.setAmount(amount);
        transaction.setBalanceBefore(before);
        transaction.setBalanceAfter(after);
        transaction.setReferenceType(referenceType);
        transaction.setReferenceId(referenceId);
        transaction.setIdempotencyKey(idempotencyKey);
        transaction.setDescription(description);

        return transactionRepository.save(transaction);
    }

    private Wallet lockWallet(Long walletId) {
        return walletRepository.findByIdForUpdate(walletId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Wallet not found"
                ));
    }

    private void ensureWalletActive(Wallet wallet) {
        if (wallet.getStatus() != WalletStatus.ACTIVE) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Wallet is not active"
            );
        }
    }

    private void validateAmount(BigDecimal amount) {
        if (amount == null
                || amount.signum() <= 0
                || amount.scale() > 2) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Amount must be positive and have at most two decimal places"
            );
        }
    }

    private void validateIdempotencyKey(String key) {
        if (key == null || key.isBlank() || key.length() > 100) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "A valid idempotency key is required"
            );
        }
    }

    private void validateDuplicate(
            WalletTransaction existing,
            Long walletId,
            WalletTransactionType type,
            BigDecimal amount
    ) {
        if (!existing.getWallet().getId().equals(walletId)
                || existing.getTransactionType() != type
                || existing.getAmount().compareTo(amount) != 0) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Idempotency key was already used for a different transaction"
            );
        }
    }
}