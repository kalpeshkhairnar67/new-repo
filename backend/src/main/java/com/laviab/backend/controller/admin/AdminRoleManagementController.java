package com.laviab.backend.controller.admin;

import com.laviab.backend.dto.request.CreateEmployeeRequest;
import com.laviab.backend.dto.request.RoleRequest;
import com.laviab.backend.dto.response.*;

import com.laviab.backend.service.admin.RoleManagementService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import org.springframework.security.access.prepost.PreAuthorize;

import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin/role-management")
public class AdminRoleManagementController {

    private final RoleManagementService service;

    public AdminRoleManagementController(
            RoleManagementService service
    ) {
        this.service = service;
    }

    // ------------------------------------------------
    // PERMISSIONS
    // ------------------------------------------------

    @GetMapping("/permissions")
    @PreAuthorize(
        "hasAnyRole('ADMIN', 'SUPER_ADMIN') "
        + "or hasAuthority('roles.view')"
    )
    public ResponseEntity<List<PermissionResponse>> getPermissions() {

        return ResponseEntity.ok(service.getPermissions());
    }

    // ------------------------------------------------
    // ROLES
    // ------------------------------------------------

    @GetMapping("/roles")
    @PreAuthorize(
        "hasAnyRole('ADMIN', 'SUPER_ADMIN') "
        + "or hasAuthority('roles.view')"
    )
    public ResponseEntity<List<RoleResponse>> getRoles() {

        return ResponseEntity.ok(service.getRoles());
    }

    @PostMapping("/roles")
    @PreAuthorize(
        "hasAnyRole('ADMIN', 'SUPER_ADMIN') "
        + "or hasAuthority('roles.create')"
    )
    public ResponseEntity<RoleResponse> createRole(
            @Valid @RequestBody RoleRequest request
    ) {

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(service.createRole(request));
    }

    @PutMapping("/roles/{id}")
    @PreAuthorize(
        "hasAnyRole('ADMIN', 'SUPER_ADMIN') "
        + "or hasAuthority('roles.manage')"
    )
    public ResponseEntity<RoleResponse> updateRole(
            @PathVariable Long id,
            @Valid @RequestBody RoleRequest request
    ) {

        return ResponseEntity.ok(
                service.updateRole(id, request)
        );
    }

    @DeleteMapping("/roles/{id}")
    @PreAuthorize(
        "hasAnyRole('ADMIN', 'SUPER_ADMIN') "
        + "or hasAuthority('roles.manage')"
    )
    public ResponseEntity<Void> deleteRole(
            @PathVariable Long id
    ) {

        service.deleteRole(id);
        return ResponseEntity.noContent().build();
    }

    // ------------------------------------------------
    // EMPLOYEES
    // ------------------------------------------------

    @PostMapping("/employees")
    @PreAuthorize(
        "hasAnyRole('ADMIN', 'SUPER_ADMIN') "
        + "or hasAuthority('employees.create')"
    )
    public ResponseEntity<EmployeeCreatedResponse> createEmployee(
            @Valid @RequestBody CreateEmployeeRequest request
    ) {

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(service.createEmployee(request));
    }

    @PutMapping("/employees/{id}")
    @PreAuthorize(
        "hasAnyRole('ADMIN', 'SUPER_ADMIN') "
        + "or hasAuthority('employees.manage')"
    )
    public ResponseEntity<java.util.Map<String, Object>> updateEmployee(
            @PathVariable Long id,
            @Valid @RequestBody UpdateEmployeeRequest request
    ) {
        return ResponseEntity.ok(
                service.updateEmployee(
                        id,
                        request.name(),
                        request.phone(),
                        request.roleId(),
                        request.active()
                )
        );
    }

    @DeleteMapping("/employees/{id}")
    @PreAuthorize(
        "hasAnyRole('ADMIN', 'SUPER_ADMIN') "
        + "or hasAuthority('employees.manage')"
    )
    public ResponseEntity<Void> deleteEmployee(
            @PathVariable Long id
    ) {
        service.deleteEmployee(id);
        return ResponseEntity.noContent().build();
    }

    public record UpdateEmployeeRequest(
            String name,
            String phone,
            Long roleId,
            Boolean active
    ) {
    }
}
