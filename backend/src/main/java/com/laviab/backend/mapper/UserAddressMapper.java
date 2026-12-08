package com.laviab.backend.mapper;

import com.laviab.backend.dto.request.UserAddressRequest;
import com.laviab.backend.dto.response.UserAddressResponse;
import com.laviab.backend.entity.UserAddress;
import org.springframework.stereotype.Component;

@Component
public class UserAddressMapper {

    public UserAddress toEntity(UserAddressRequest request) {
        if (request == null) {
            return null;
        }

        UserAddress address = new UserAddress();
        copyToEntity(address, request);

        return address;
    }

    public void copyToEntity(
            UserAddress address,
            UserAddressRequest request
    ) {
        if (address == null || request == null) {
            throw new IllegalArgumentException(
                    "Address and request are required"
            );
        }

        address.setFullName(clean(request.getFullName()));
        address.setPhone(clean(request.getPhone()));

        address.setAddressLine1(clean(request.getAddressLine1()));
        address.setAddressLine2(cleanNullable(request.getAddressLine2()));
        address.setLandmark(cleanNullable(request.getLandmark()));

        address.setCity(clean(request.getCity()));
        address.setState(cleanNullable(request.getState()));
        address.setPostalCode(cleanNullable(request.getPostalCode()));
        address.setCountry(clean(request.getCountry()));

        address.setAddressType(
                request.getAddressType() == null
                        ? "HOME"
                        : request.getAddressType().trim().toUpperCase()
        );

        address.setDefaultAddress(
                Boolean.TRUE.equals(request.getDefaultAddress())
        );
    }

    public UserAddressResponse toResponse(UserAddress address) {
        if (address == null) {
            return null;
        }

        UserAddressResponse response = new UserAddressResponse();

        response.setId(address.getId());
        response.setFullName(address.getFullName());
        response.setPhone(address.getPhone());

        response.setAddressLine1(address.getAddressLine1());
        response.setAddressLine2(address.getAddressLine2());
        response.setLandmark(address.getLandmark());

        response.setCity(address.getCity());
        response.setState(address.getState());
        response.setPostalCode(address.getPostalCode());
        response.setCountry(address.getCountry());

        response.setAddressType(address.getAddressType());
        response.setDefaultAddress(address.getDefaultAddress());
        response.setActive(address.getActive());

        response.setCreatedAt(address.getCreatedAt());
        response.setUpdatedAt(address.getUpdatedAt());

        return response;
    }

    private String clean(String value) {
        return value == null ? null : value.trim();
    }

    private String cleanNullable(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }

        return value.trim();
    }
}