
package com.laviab.backend.controller.customer;

import com.laviab.backend.dto.response.ServiceResponse;
import com.laviab.backend.service.customer.ServiceCatalogueService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/services")
public class ServiceController {

    private final ServiceCatalogueService serviceCatalogueService;

    public ServiceController(
            ServiceCatalogueService serviceCatalogueService
    ) {
        this.serviceCatalogueService = serviceCatalogueService;
    }

    @GetMapping
    public ResponseEntity<List<ServiceResponse>> getAll(
            @RequestParam(required = false) String category
    ) {
        if (category != null && !category.isBlank()) {
            return ResponseEntity.ok(
                    serviceCatalogueService.getActiveServicesByCategory(
                            category
                    )
            );
        }

        return ResponseEntity.ok(
                serviceCatalogueService.getActiveServices()
        );
    }

    @GetMapping("/{id}")
    public ResponseEntity<ServiceResponse> getById(
            @PathVariable Long id
    ) {
        return ResponseEntity.ok(
                serviceCatalogueService.getActiveServiceById(id)
        );
    }
}