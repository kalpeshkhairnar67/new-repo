package com.laviab.backend.dto.response;

public record EmployeeCreatedResponse(
    Long id,
    String name,
    String email,
    String phone,
    String roleName,
    String temporaryPassword
) {
}