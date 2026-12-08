
package com.laviab.backend.service.admin;

import com.laviab.backend.dto.request.ServiceRequest;
import com.laviab.backend.dto.response.ServiceResponse;
import com.laviab.backend.exception.ResourceNotFoundException;
import com.laviab.backend.mapper.ServiceMapper;
import com.laviab.backend.repository.ServiceRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Service
public class AdminServiceCatalogueService {

    private static final Set<String> STATUSES =
            Set.of("ACTIVE", "INACTIVE");

    private static final Set<String> PRICING_TYPES =
            Set.of("FIXED", "STARTING_FROM", "QUOTE");

    private final ServiceRepository serviceRepository;
    private final ServiceMapper serviceMapper;

    public AdminServiceCatalogueService(
            ServiceRepository serviceRepository,
            ServiceMapper serviceMapper
    ) {
        this.serviceRepository = serviceRepository;
        this.serviceMapper = serviceMapper;
    }

    @Transactional(readOnly = true)
    public List<ServiceResponse> getAllAdminServices() {
        return serviceRepository.findAllByOrderByCreatedAtDesc()
                .stream()
                .map(serviceMapper::toResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public ServiceResponse getAdminServiceById(Long id) {
        com.laviab.backend.entity.Service service =
                serviceRepository.findById(id)
                        .orElseThrow(() ->
                                new ResourceNotFoundException(
                                        "Service not found with ID: " + id
                                )
                        );

        return serviceMapper.toResponse(service);
    }

    @Transactional
    public ServiceResponse createService(ServiceRequest request) {
        validateRequest(request);

        com.laviab.backend.entity.Service service =
                serviceMapper.toEntity(request);

        com.laviab.backend.entity.Service saved =
                serviceRepository.save(service);

        return serviceMapper.toResponse(saved);
    }

    @Transactional
    public ServiceResponse updateService(
            Long id,
            ServiceRequest request
    ) {
        validateRequest(request);

        com.laviab.backend.entity.Service service =
                serviceRepository.findById(id)
                        .orElseThrow(() ->
                                new ResourceNotFoundException(
                                        "Service not found with ID: " + id
                                )
                        );

        serviceMapper.updateEntityFromRequest(service, request);

        com.laviab.backend.entity.Service updated =
                serviceRepository.save(service);

        return serviceMapper.toResponse(updated);
    }

    @Transactional
    public void deleteService(Long id) {
        if (!serviceRepository.existsById(id)) {
            throw new ResourceNotFoundException(
                    "Service not found with ID: " + id
            );
        }

        serviceRepository.deleteById(id);
    }

    @Transactional
    public ServiceResponse updateStatus(Long id, String status) {
        String normalizedStatus = normalize(status);

        if (!STATUSES.contains(normalizedStatus)) {
            throw new IllegalArgumentException(
                    "Service status must be ACTIVE or INACTIVE"
            );
        }

        com.laviab.backend.entity.Service service =
                serviceRepository.findById(id)
                        .orElseThrow(() ->
                                new ResourceNotFoundException(
                                        "Service not found with ID: " + id
                                )
                        );

        service.setStatus(normalizedStatus);

        return serviceMapper.toResponse(
                serviceRepository.save(service)
        );
    }

    private void validateRequest(ServiceRequest request) {
        if (request == null) {
            throw new IllegalArgumentException(
                    "Service request cannot be empty"
            );
        }

        String status = normalize(request.getStatus());
        String pricingType = normalize(request.getPricingType());

        if (!STATUSES.contains(status)) {
            throw new IllegalArgumentException(
                    "Service status must be ACTIVE or INACTIVE"
            );
        }

        if (!PRICING_TYPES.contains(pricingType)) {
            throw new IllegalArgumentException(
                    "Pricing type must be FIXED, STARTING_FROM or QUOTE"
            );
        }

        if (request.getPrice() == null
                || request.getPrice().signum() < 0) {
            throw new IllegalArgumentException(
                    "Service price cannot be negative"
            );
        }

        if (request.getDuration() != null
                && request.getDuration() <= 0) {
            throw new IllegalArgumentException(
                    "Service duration must be greater than zero"
            );
        }
    }

    private String normalize(String value) {
        return value == null ? "" : value.trim().toUpperCase();
    }
}
