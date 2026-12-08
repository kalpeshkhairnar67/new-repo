
package com.laviab.backend.controller.customer;

import com.laviab.backend.dto.request.CreateReturnRequest;
import com.laviab.backend.dto.response.ReturnRequestResponse;
import com.laviab.backend.service.customer.CustomerReturnService;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/customer")
public class CustomerReturnController {

    private final CustomerReturnService returnService;

    public CustomerReturnController(
            CustomerReturnService returnService) {
        this.returnService = returnService;
    }

    /**
     * Customer submits a return or replacement request.
     *
     * Supports:
     * - Full or partial item quantities.
     * - Refund requests.
     * - Replacement requests.
     * - Customer-provided reason and evidence.
     *
     * Product return/replacement eligibility is checked by the service
     * using the current product configuration.
     */
    @PostMapping("/orders/{orderNumber}/return-requests")
    @ResponseStatus(HttpStatus.CREATED)
    public ReturnRequestResponse createReturnRequest(
            Authentication authentication,
            @PathVariable String orderNumber,
            @Valid @RequestBody CreateReturnRequest request) {

        return returnService.createRequest(
                authentication.getName(),
                orderNumber,
                request
        );
    }

    /**
     * Customer views return/replacement requests for an order.
     */
    @GetMapping("/orders/{orderNumber}/return-requests")
    public List<ReturnRequestResponse> getOrderReturnRequests(
            Authentication authentication,
            @PathVariable String orderNumber) {

        return returnService.getOrderRequests(
                authentication.getName(),
                orderNumber
        );
    }

    /**
     * Customer views a specific return/replacement request.
     */
    @GetMapping("/return-requests/{requestId}")
    public ReturnRequestResponse getReturnRequest(
            Authentication authentication,
            @PathVariable Long requestId) {

        return returnService.getCustomerRequest(
                authentication.getName(),
                requestId
        );
    }

    /**
     * Customer attaches evidence URL to an existing return request.
     */
    @PostMapping("/return-requests/{requestId}/evidence")
    @ResponseStatus(HttpStatus.CREATED)
    public ReturnRequestResponse uploadEvidence(
            Authentication authentication,
            @PathVariable Long requestId,
            @Valid @RequestBody UploadReturnEvidenceRequest request) {

        return returnService.addEvidence(
                authentication.getName(),
                requestId,
                request.returnRequestItemId(),
                request.fileUrl(),
                request.fileType()
        );
    }

    public record UploadReturnEvidenceRequest(
            Long returnRequestItemId,
            @NotBlank(message = "File URL is required")
            @Size(max = 1000, message = "File URL cannot exceed 1000 characters")
            String fileUrl,
            @Size(max = 30, message = "File type cannot exceed 30 characters")
            String fileType
    ) {
    }
}
