package com.laviab.backend.controller.customer;

import com.laviab.backend.dto.response.WalletResponse;
import com.laviab.backend.dto.response.WalletTransactionResponse;
import com.laviab.backend.service.customer.WalletService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/wallet")
public class WalletController {

    private final WalletService walletService;

    public WalletController(WalletService walletService) {
        this.walletService = walletService;
    }

    @GetMapping("/me")
    public ResponseEntity<WalletResponse> getMyWallet(
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        return ResponseEntity.ok(
                walletService.getMyWallet(userDetails.getUsername())
        );
    }

    @GetMapping("/me/transactions")
    public ResponseEntity<List<WalletTransactionResponse>> getMyTransactions(
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        return ResponseEntity.ok(
                walletService.getMyTransactions(userDetails.getUsername())
        );
    }
}