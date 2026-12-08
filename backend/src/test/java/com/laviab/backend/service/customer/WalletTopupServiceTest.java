package com.laviab.backend.service.customer;

import com.laviab.backend.entity.BusinessApplication;
import com.laviab.backend.enums.BusinessApplicationStatus;
import com.laviab.backend.entity.Role;
import com.laviab.backend.entity.User;
import com.laviab.backend.entity.Wallet;
import com.laviab.backend.entity.WalletTopupPayment;
import com.laviab.backend.repository.BusinessApplicationRepository;
import com.laviab.backend.repository.RazorpayWebhookEventRepository;
import com.laviab.backend.repository.RoleRepository;
import com.laviab.backend.repository.UserRepository;
import com.laviab.backend.repository.WalletRepository;
import com.laviab.backend.repository.WalletTopupPaymentRepository;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.json.JsonMapper;

import java.lang.reflect.Field;
import java.math.BigDecimal;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class WalletTopupServiceTest {

    @Test
    void activatesApprovedMerchantWhenVerifiedInitialFundingPredatesApproval()
            throws Exception {
        WalletRepository wallets = mock(WalletRepository.class);
        WalletTopupPaymentRepository payments =
                mock(WalletTopupPaymentRepository.class);
        UserRepository users = mock(UserRepository.class);
        RoleRepository roles = mock(RoleRepository.class);
        BusinessApplicationRepository applications =
                mock(BusinessApplicationRepository.class);

        User user = new User();
        set(user, "id", 42L);
        user.setEmail("merchant@example.com");

        BusinessApplication app = new BusinessApplication();
        app.setStatus(BusinessApplicationStatus.APPROVED);
        app.setEmail(user.getEmail());
        app.setUserId(user.getId());

        Wallet wallet = new Wallet();
        set(wallet, "id", 8L);
        wallet.setUser(user);
        wallet.setBalance(new BigDecimal("1000.00"));

        WalletTopupPayment payment = new WalletTopupPayment();
        payment.setWallet(wallet);
        payment.setAmount(new BigDecimal("1000.00"));
        payment.setCurrency("INR");
        payment.setStatus("PAID");
        payment.setSignatureVerified(true);

        when(wallets.findByUser_Id(42L)).thenReturn(Optional.of(wallet));
        when(wallets.findByIdForUpdate(8L)).thenReturn(Optional.of(wallet));
        when(payments
                .findFirstByWallet_IdAndAmountAndStatusAndSignatureVerifiedTrueOrderByPaidAtAsc(
                        8L,
                        new BigDecimal("1000.00"),
                        "PAID"
                ))
                .thenReturn(Optional.of(payment));
        when(roles.findByName("MERCHANT"))
                .thenReturn(Optional.of(new Role("MERCHANT")));
        when(applications.findByUserId(user.getId()))
                .thenReturn(Optional.of(app));
        when(applications.findByEmail(user.getEmail()))
                .thenReturn(Optional.of(app));

        WalletTopupService service = new WalletTopupService(
                wallets,
                payments,
                users,
                roles,
                applications,
                mock(WalletService.class),
                mock(WalletLedgerService.class),
                mock(RazorpayWebhookEventRepository.class),
                mock(PaymentTransactionService.class),
                JsonMapper.builder().build()
        );

        assertTrue(service.activatePendingMerchantIfAlreadyFunded(user));
        assertEquals(BusinessApplicationStatus.ACTIVE, app.getStatus());
        assertEquals(new BigDecimal("500.00"), wallet.getReservedBalance());
        assertTrue(user.getRoles().stream()
                .anyMatch(role -> "MERCHANT".equals(role.getName())));
        verify(users).save(user);
        verify(wallets).save(wallet);
    }

    private static void set(Object target, String name, Object value)
            throws ReflectiveOperationException {
        Field field = target.getClass().getDeclaredField(name);
        field.setAccessible(true);
        field.set(target, value);
    }
}
