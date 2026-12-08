package com.laviab.backend.dto.response;

import java.util.List;

public record RoleResponse(
    Long id,
    String name,
    String description,
    boolean system,
    List<PermissionResponse> permissions
) {
}