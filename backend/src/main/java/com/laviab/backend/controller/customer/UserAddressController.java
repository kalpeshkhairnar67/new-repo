package com.laviab.backend.controller.customer;

import com.laviab.backend.dto.request.UserAddressRequest;
import com.laviab.backend.dto.response.UserAddressResponse;
import com.laviab.backend.service.customer.UserAddressService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/customer/addresses")
public class UserAddressController {

    private final UserAddressService userAddressService;

    public UserAddressController(UserAddressService userAddressService) {
        this.userAddressService = userAddressService;
    }

    @GetMapping
    public ResponseEntity<List<UserAddressResponse>> getMyAddresses(
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        return ResponseEntity.ok(
                userAddressService.getMyAddresses(userDetails.getUsername())
        );
    }

    @PostMapping
    public ResponseEntity<UserAddressResponse> createAddress(
            @AuthenticationPrincipal UserDetails userDetails,
            @Valid @RequestBody UserAddressRequest request
    ) {
        UserAddressResponse response = userAddressService.createAddress(
                userDetails.getUsername(),
                request
        );

        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @PutMapping("/{addressId}")
    public ResponseEntity<UserAddressResponse> updateAddress(
            @AuthenticationPrincipal UserDetails userDetails,
            @PathVariable Long addressId,
            @Valid @RequestBody UserAddressRequest request
    ) {
        return ResponseEntity.ok(
                userAddressService.updateAddress(
                        userDetails.getUsername(),
                        addressId,
                        request
                )
        );
    }

    @DeleteMapping("/{addressId}")
    public ResponseEntity<Map<String, String>> deleteAddress(
            @AuthenticationPrincipal UserDetails userDetails,
            @PathVariable Long addressId
    ) {
        userAddressService.deleteAddress(
                userDetails.getUsername(),
                addressId
        );

        return ResponseEntity.ok(
                Map.of("message", "Address deleted successfully")
        );
    }

    @PatchMapping("/{addressId}/default")
    public ResponseEntity<UserAddressResponse> setDefaultAddress(
            @AuthenticationPrincipal UserDetails userDetails,
            @PathVariable Long addressId
    ) {
        return ResponseEntity.ok(
                userAddressService.setDefaultAddress(
                        userDetails.getUsername(),
                        addressId
                )
        );
    }
}