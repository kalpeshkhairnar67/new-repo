
package com.laviab.backend.controller.customer;

import com.laviab.backend.dto.request.CreateCancellationRequest;
import com.laviab.backend.dto.response.CancellationRequestResponse;
import com.laviab.backend.service.customer.CustomerCancellationService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/customer")
public class CustomerCancellationController {

    private final CustomerCancellationService cancellationService;

    public CustomerCancellationController(
            CustomerCancellationService cancellationService) {
        this.cancellationService = cancellationService;
    }

    /**
     * Customer submits a cancellation request.
     *
     * Important:
     * This endpoint does not directly cancel packed/dispatched orders
     * and does not initiate refunds.
     *
     * The service determines whether the order is eligible for
     * immediate cancellation or requires admin intervention.
     */
    @PostMapping("/orders/{orderNumber}/cancellation-requests")
    @ResponseStatus(HttpStatus.CREATED)
    public CancellationRequestResponse createCancellationRequest(
            Authentication authentication,
            @PathVariable String orderNumber,
            @Valid @RequestBody CreateCancellationRequest request) {

        return cancellationService.createRequest(
                authentication.getName(),
                orderNumber,
                request
        );
    }

    /**
     * Customer views cancellation requests for a particular order.
     */
    @GetMapping("/orders/{orderNumber}/cancellation-requests")
    public List<CancellationRequestResponse> getOrderCancellationRequests(
            Authentication authentication,
            @PathVariable String orderNumber) {

        return cancellationService.getOrderRequests(
                authentication.getName(),
                orderNumber
        );
    }

    /**
     * Customer views a specific cancellation request.
     */
    @GetMapping("/cancellation-requests/{requestId}")
    public CancellationRequestResponse getCancellationRequest(
            Authentication authentication,
            @PathVariable Long requestId) {

        return cancellationService.getCustomerRequest(
                authentication.getName(),
                requestId
        );
    }
}
