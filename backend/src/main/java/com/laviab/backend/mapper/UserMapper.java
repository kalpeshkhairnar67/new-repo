package com.laviab.backend.mapper;

import com.laviab.backend.dto.request.RegisterRequest;
import com.laviab.backend.dto.response.UserResponse;
import com.laviab.backend.entity.BusinessApplication;
import com.laviab.backend.entity.User;
import com.laviab.backend.repository.BusinessApplicationRepository;
import org.springframework.stereotype.Component;

import java.util.Locale;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;

@Component
public class UserMapper {

    private final BusinessApplicationRepository businessApplicationRepository;

    public UserMapper(BusinessApplicationRepository businessApplicationRepository) {
        this.businessApplicationRepository = businessApplicationRepository;
    }

    public User toEntity(RegisterRequest request, String passwordHash) {
        if (request == null) {
            return null;
        }

        User user = new User();
        user.setName(request.getName().trim());
        user.setEmail(request.getEmail().trim().toLowerCase(Locale.ROOT));
        user.setPasswordHash(passwordHash);
        user.setPhone(trimToNull(request.getPhone()));
        return user;
    }

    public UserResponse toResponse(User user) {
        if (user == null) {
            return null;
        }

        Set<String> roles = user.getRoles()
                .stream()
                .map(role -> role.getName())
                .collect(Collectors.toSet());

        Optional<BusinessApplication> appOpt = user.getId() != null
                ? businessApplicationRepository.findByUserId(user.getId())
                : Optional.empty();

        if (appOpt.isEmpty() && user.getEmail() != null) {
            appOpt = businessApplicationRepository.findByEmail(user.getEmail());
        }

        BusinessApplication app = appOpt.orElse(null);

        String businessName = app != null ? app.getBusinessName() : null;
        String businessType = app != null ? app.getBusinessType() : null;
        String gstin = app != null ? app.getGstin() : null;
        String country = app != null ? app.getCountry() : null;
        String city = app != null ? app.getCity() : null;
        String address = app != null ? app.getAddress() : null;
        String merchantFundingStatus = app != null
                ? (app.getStatus() != null && app.getStatus().name().equals("ACTIVE") ? "PAID"
                    : app.getStatus() != null && app.getStatus().name().equals("APPROVED") ? "PENDING"
                    : "NOT_REQUIRED")
                : "NOT_REQUIRED";

        UserResponse response = new UserResponse(
                user.getId(),
                user.getName(),
                user.getEmail(),
                user.getPhone(),
                businessName,
                businessType,
                roles
        );
        if (user.getCreatedAt() != null) {
            response.setCreatedAt(user.getCreatedAt().toString());
        }
        response.setCountry(country);
        response.setCity(city);
        response.setAddress(address);
        response.setGstin(gstin);
        response.setBusinessAccount(app != null);
        response.setMerchantFundingStatus(merchantFundingStatus);
        response.setPermissions(user.getRoles().stream()
                .flatMap(role -> role.getPermissions().stream())
                .filter(permission -> permission.isActive())
                .map(permission -> permission.getCode())
                .collect(Collectors.toSet()));
        response.setActive(user.isEnabled());
        response.setRole(roles.contains("SUPER_ADMIN") ? "super" : "admin");
        response.setAvatarUrl(trimToNull(user.getAvatarUrl()));
        response.setAvatarInitials(buildInitials(user.getName(), user.getEmail()));
        return response;
    }

    private String buildInitials(String name, String email) {
        String cleanName = trimToNull(name);
        if (cleanName != null) {
            String[] parts = cleanName.split("\\s+");
            if (parts.length >= 2) {
                return ("" + parts[0].charAt(0) + parts[parts.length - 1].charAt(0))
                        .toUpperCase(java.util.Locale.ROOT);
            }
            return cleanName.substring(0, Math.min(2, cleanName.length()))
                    .toUpperCase(java.util.Locale.ROOT);
        }
        String cleanEmail = trimToNull(email);
        if (cleanEmail != null) {
            return String.valueOf(cleanEmail.charAt(0)).toUpperCase(java.util.Locale.ROOT);
        }
        return "U";
    }

    private String trimToNull(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.trim();
    }
}
