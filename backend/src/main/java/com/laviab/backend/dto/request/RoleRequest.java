package com.laviab.backend.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.util.Set;

public record RoleRequest(

    @NotBlank
    @Size(min = 2, max = 100)
    String name,

    @Size(max = 255)
    String description,

    Set<Long> permissionIds

) {
}