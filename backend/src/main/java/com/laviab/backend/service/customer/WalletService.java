package com.laviab.backend.service.customer;

import com.laviab.backend.dto.response.WalletResponse;
import com.laviab.backend.dto.response.WalletTransactionResponse;
import com.laviab.backend.entity.User;
import com.laviab.backend.entity.Wallet;
import com.laviab.backend.entity.WalletTransaction;
import com.laviab.backend.enums.WalletStatus;
import com.laviab.backend.exception.ResourceNotFoundException;
import com.laviab.backend.repository.UserRepository;
import com.laviab.backend.repository.WalletRepository;
import com.laviab.backend.repository.WalletTransactionRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.Locale;

@Service
public class WalletService {

    private final WalletRepository walletRepository;
    private final WalletTransactionRepository transactionRepository;
    private final UserRepository userRepository;

    public WalletService(
            WalletRepository walletRepository,
            WalletTransactionRepository transactionRepository,
            UserRepository userRepository
    ) {
        this.walletRepository = walletRepository;
        this.transactionRepository = transactionRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public Wallet createWallet(User user) {
        return walletRepository.findByUser_Id(user.getId())
                .orElseGet(() -> {
                    Wallet wallet = new Wallet();
                    wallet.setUser(user);
                    wallet.setBalance(BigDecimal.ZERO);
                    wallet.setReservedBalance(BigDecimal.ZERO);
                    wallet.setCurrency("INR");
                    wallet.setStatus(WalletStatus.ACTIVE);
                    return walletRepository.save(wallet);
                });
    }

    @Transactional
    public WalletResponse getMyWallet(String email) {
        User user = findUser(email);

        Wallet wallet = walletRepository.findByUser_Id(user.getId())
                .orElseGet(() -> createWallet(user));

        return toWalletResponse(wallet);
    }

    @Transactional
    public List<WalletTransactionResponse> getMyTransactions(String email) {
        User user = findUser(email);

        Wallet wallet = walletRepository.findByUser_Id(user.getId())
                .orElseGet(() -> createWallet(user));

        return transactionRepository
                .findTop50ByWallet_IdOrderByCreatedAtDesc(wallet.getId())
                .stream()
                .map(this::toTransactionResponse)
                .toList();
    }

    private User findUser(String email) {
        return userRepository.findByEmail(email.toLowerCase(Locale.ROOT))
                .orElseThrow(() ->
                        new ResourceNotFoundException("User not found")
                );
    }

    private WalletResponse toWalletResponse(Wallet wallet) {
        return new WalletResponse(
                wallet.getId(),
                wallet.getBalance(),
                wallet.getReservedBalance(),
                wallet.getSpendableBalance(),
                wallet.getCurrency(),
                wallet.getStatus().name(),
                wallet.getCreatedAt()
        );
    }

    private WalletTransactionResponse toTransactionResponse(
            WalletTransaction transaction
    ) {
        return new WalletTransactionResponse(
                transaction.getId(),
                transaction.getReferenceNumber(),
                transaction.getTransactionType().name(),
                transaction.getAmount(),
                transaction.getBalanceBefore(),
                transaction.getBalanceAfter(),
                transaction.getReferenceType(),
                transaction.getReferenceId(),
                transaction.getDescription(),
                transaction.getCreatedAt()
        );
    }
}
