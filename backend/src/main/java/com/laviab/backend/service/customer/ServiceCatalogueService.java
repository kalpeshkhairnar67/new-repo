
package com.laviab.backend.service.customer;

import com.laviab.backend.dto.response.ServiceResponse;
import com.laviab.backend.exception.ResourceNotFoundException;
import com.laviab.backend.mapper.ServiceMapper;
import com.laviab.backend.repository.ServiceRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
public class ServiceCatalogueService {

    private final ServiceRepository serviceRepository;
    private final ServiceMapper serviceMapper;

    public ServiceCatalogueService(
            ServiceRepository serviceRepository,
            ServiceMapper serviceMapper
    ) {
        this.serviceRepository = serviceRepository;
        this.serviceMapper = serviceMapper;
    }

    @Transactional(readOnly = true)
    public List<ServiceResponse> getActiveServices() {
        return serviceRepository
                .findByStatusOrderByCreatedAtDesc("ACTIVE")
                .stream()
                .map(serviceMapper::toResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public ServiceResponse getActiveServiceById(Long id) {
        com.laviab.backend.entity.Service service =
                serviceRepository.findById(id)
                        .filter(item ->
                                "ACTIVE".equalsIgnoreCase(item.getStatus())
                        )
                        .orElseThrow(() ->
                                new ResourceNotFoundException(
                                        "Active service not found with ID: " + id
                                )
                        );

        return serviceMapper.toResponse(service);
    }

    @Transactional(readOnly = true)
    public List<ServiceResponse> getActiveServicesByCategory(
            String category
    ) {
        if (category == null || category.isBlank()) {
            throw new IllegalArgumentException(
                    "Category is required"
            );
        }

        return serviceRepository
                .findByStatusAndCategoryIgnoreCaseOrderByCreatedAtDesc(
                        "ACTIVE",
                        category.trim()
                )
                .stream()
                .map(serviceMapper::toResponse)
                .collect(Collectors.toList());
    }
}
