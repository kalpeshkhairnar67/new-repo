package com.laviab.backend.dto.response;

public record PermissionResponse(
    Long id,
    String code,
    String name,
    String description,
    String module
) {
}