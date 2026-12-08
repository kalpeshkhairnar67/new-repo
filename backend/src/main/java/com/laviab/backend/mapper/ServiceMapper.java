
package com.laviab.backend.mapper;

import tools.jackson.core.JacksonException;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.ObjectMapper;
import com.laviab.backend.dto.request.ServiceRequest;
import com.laviab.backend.dto.response.ServiceResponse;
import com.laviab.backend.entity.Service;
import org.springframework.stereotype.Component;

import java.util.Collections;
import java.util.List;

@Component
public class ServiceMapper {

    private final ObjectMapper objectMapper;

    public ServiceMapper(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    public ServiceResponse toResponse(Service service) {
        if (service == null) {
            return null;
        }

        ServiceResponse response = new ServiceResponse();

        response.setId(service.getId());
        response.setName(service.getName());
        response.setCategory(service.getCategory());
        response.setShortDescription(service.getShortDescription());
        response.setDescription(service.getDescription());
        response.setPrice(service.getPrice());
        response.setPricingType(service.getPricingType());
        response.setDuration(service.getDuration());
        response.setInclusions(readList(service.getInclusions()));
        response.setPreparationInstructions(
                service.getPreparationInstructions()
        );
        response.setBookingInstructions(service.getBookingInstructions());
        response.setImageUrl(service.getImageUrl());
        response.setGallery(readList(service.getGallery()));
        response.setStatus(service.getStatus());
        response.setCreatedAt(service.getCreatedAt());
        response.setUpdatedAt(service.getUpdatedAt());

        return response;
    }

    public Service toEntity(ServiceRequest request) {
        if (request == null) {
            return null;
        }

        Service service = new Service();
        updateEntityFromRequest(service, request);
        return service;
    }

    public void updateEntityFromRequest(
            Service service,
            ServiceRequest request
    ) {
        service.setName(trim(request.getName()));
        service.setCategory(trim(request.getCategory()));
        service.setShortDescription(trim(request.getShortDescription()));
        service.setDescription(trim(request.getDescription()));

        service.setPrice(request.getPrice());
        service.setPricingType(normalize(request.getPricingType()));
        service.setDuration(request.getDuration());

        service.setInclusions(writeList(request.getInclusions()));
        service.setPreparationInstructions(
                trimToNull(request.getPreparationInstructions())
        );
        service.setBookingInstructions(
                trimToNull(request.getBookingInstructions())
        );

        service.setImageUrl(trimToNull(request.getImageUrl()));
        service.setGallery(writeList(request.getGallery()));
        service.setStatus(normalize(request.getStatus()));
    }

    private List<String> readList(String json) {
        if (json == null || json.isBlank()) {
            return Collections.emptyList();
        }

        try {
            return objectMapper.readValue(
                    json,
                    new TypeReference<List<String>>() {}
            );
        } catch (JacksonException exception) {
            throw new IllegalStateException(
                    "Could not read service JSON list", exception
            );
        }
    }

    private String writeList(List<String> values) {
        if (values == null || values.isEmpty()) {
            return "[]";
        }

        try {
            return objectMapper.writeValueAsString(values);
        } catch (JacksonException exception) {
            throw new IllegalStateException(
                    "Could not save service JSON list", exception
            );
        }
    }

    private String trim(String value) {
        return value == null ? null : value.trim();
    }

    private String trimToNull(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.trim();
    }

    private String normalize(String value) {
        return value == null ? null : value.trim().toUpperCase();
    }
}