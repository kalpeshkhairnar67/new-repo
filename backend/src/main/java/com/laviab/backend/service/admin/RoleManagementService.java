package com.laviab.backend.service.admin;

import com.laviab.backend.dto.request.CreateEmployeeRequest;
import com.laviab.backend.dto.request.RoleRequest;
import com.laviab.backend.dto.response.*;

import com.laviab.backend.entity.Permission;
import com.laviab.backend.entity.Role;
import com.laviab.backend.entity.User;

import com.laviab.backend.exception.DuplicateResourceException;
import com.laviab.backend.exception.ForbiddenException;
import com.laviab.backend.exception.ResourceNotFoundException;

import com.laviab.backend.repository.PermissionRepository;
import com.laviab.backend.repository.RoleRepository;
import com.laviab.backend.repository.UserRepository;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.util.Base64;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.stream.Collectors;

@Service
public class RoleManagementService {

    private final RoleRepository roleRepository;
    private final PermissionRepository permissionRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    private final SecureRandom secureRandom = new SecureRandom();

    public RoleManagementService(
            RoleRepository roleRepository,
            PermissionRepository permissionRepository,
            UserRepository userRepository,
            PasswordEncoder passwordEncoder
    ) {
        this.roleRepository = roleRepository;
        this.permissionRepository = permissionRepository;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    // ------------------------------------------------
    // PERMISSIONS
    // ------------------------------------------------

    @Transactional(readOnly = true)
    public List<PermissionResponse> getPermissions() {

        return permissionRepository
                .findAllByActiveTrueOrderByModuleAscNameAsc()
                .stream()
                .map(this::toPermissionResponse)
                .toList();
    }

    // ------------------------------------------------
    // ROLES
    // ------------------------------------------------

    @Transactional(readOnly = true)
    public List<RoleResponse> getRoles() {

        return roleRepository.findAllByOrderByNameAsc()
                .stream()
                .map(this::toRoleResponse)
                .toList();
    }

    @Transactional
    public RoleResponse createRole(RoleRequest request) {

        String roleName = normalizeRoleName(request.name());

        if (roleRepository.existsByName(roleName)) {
            throw new DuplicateResourceException(
                    "A role with this name already exists"
            );
        }

        Set<Permission> permissions =
                resolvePermissions(request.permissionIds());

        ensureCanGrant(permissions);

        Role role = new Role();
        role.setName(roleName);
        role.setDescription(trimToNull(request.description()));
        role.setSystem(false);
        role.setPermissions(permissions);

        return toRoleResponse(roleRepository.save(role));
    }

    @Transactional
    public RoleResponse updateRole(Long id, RoleRequest request) {

        Role role = roleRepository.findById(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException("Role not found")
                );

        if (role.isSystem()) {
            throw new ForbiddenException(
                    "System roles cannot be modified"
            );
        }

        String roleName = normalizeRoleName(request.name());

        roleRepository.findByName(roleName).ifPresent(existing -> {
            if (!existing.getId().equals(id)) {
                throw new DuplicateResourceException(
                        "A role with this name already exists"
                );
            }
        });

        Set<Permission> permissions =
                resolvePermissions(request.permissionIds());

        ensureCanGrant(permissions);

        role.setName(roleName);
        role.setDescription(trimToNull(request.description()));
        role.setPermissions(permissions);

        return toRoleResponse(roleRepository.save(role));
    }

    @Transactional
    public void deleteRole(Long id) {

        Role role = roleRepository.findById(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException("Role not found")
                );

        if (role.isSystem()) {
            throw new ForbiddenException(
                    "System roles cannot be deleted"
            );
        }

        if (userRepository.countByRoles_Id(id) > 0) {
            throw new IllegalArgumentException(
                    "This role is assigned to employees. "
                    + "Reassign those employees before deleting it."
            );
        }

        roleRepository.delete(role);
    }

    // ------------------------------------------------
    // EMPLOYEES
    // ------------------------------------------------

    @Transactional
    public EmployeeCreatedResponse createEmployee(
            CreateEmployeeRequest request
    ) {

        String email = request.email()
                .trim()
                .toLowerCase(Locale.ROOT);

        if (userRepository.existsByEmail(email)) {
            throw new DuplicateResourceException(
                    "An account with this email already exists"
            );
        }

        Role role = roleRepository.findById(request.roleId())
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Selected role not found"
                        )
                );

        if (role.isSystem()) {
            throw new IllegalArgumentException(
                    "Choose a custom employee role"
            );
        }

        // Prevent an employee creator from assigning permissions
        // that the creator does not possess.
        ensureCanGrant(role.getPermissions());

        String temporaryPassword = generatePassword();

        User user = new User();
        user.setName(request.name().trim());
        user.setEmail(email);
        user.setPhone(trimToNull(request.phone()));
        user.setPasswordHash(
                passwordEncoder.encode(temporaryPassword)
        );
        user.setEnabled(true);
        user.getRoles().add(role);

        User saved = userRepository.save(user);

        return new EmployeeCreatedResponse(
                saved.getId(),
                saved.getName(),
                saved.getEmail(),
                saved.getPhone(),
                role.getName(),
                temporaryPassword
        );
    }

    @Transactional
    public java.util.Map<String, Object> updateEmployee(
            Long id,
            String name,
            String phone,
            Long roleId,
            Boolean active
    ) {
        User user = userRepository.findById(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException("Employee not found")
                );

        boolean isAdminAccount = user.getRoles().stream()
                .anyMatch(r -> "ADMIN".equalsIgnoreCase(r.getName())
                        || "SUPER_ADMIN".equalsIgnoreCase(r.getName()));
        if (isAdminAccount) {
            throw new ForbiddenException(
                    "Admin accounts cannot be modified here"
            );
        }

        if (name != null && !name.isBlank()) {
            user.setName(name.trim());
        }
        if (phone != null) {
            user.setPhone(trimToNull(phone));
        }
        if (active != null) {
            user.setEnabled(active);
        }
        if (roleId != null) {
            Role role = roleRepository.findById(roleId)
                    .orElseThrow(() ->
                            new ResourceNotFoundException("Selected role not found")
                    );
            if (role.isSystem()) {
                throw new IllegalArgumentException(
                        "Choose a custom employee role"
                );
            }
            ensureCanGrant(role.getPermissions());
            user.getRoles().clear();
            user.getRoles().add(role);
        }

        User saved = userRepository.save(user);
        return java.util.Map.of(
                "id", saved.getId(),
                "name", saved.getName(),
                "email", saved.getEmail(),
                "phone", saved.getPhone() == null ? "" : saved.getPhone(),
                "active", saved.isEnabled(),
                "roles", saved.getRoles().stream().map(Role::getName).toList()
        );
    }

    @Transactional
    public void deleteEmployee(Long id) {
        User user = userRepository.findById(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException("Employee not found")
                );

        boolean isAdminAccount = user.getRoles().stream()
                .anyMatch(r -> "ADMIN".equalsIgnoreCase(r.getName())
                        || "SUPER_ADMIN".equalsIgnoreCase(r.getName()));
        if (isAdminAccount) {
            throw new ForbiddenException(
                    "Admin accounts cannot be deleted here"
            );
        }

        userRepository.delete(user);
    }

    // ------------------------------------------------
    // HELPERS
    // ------------------------------------------------

    private Set<Permission> resolvePermissions(
            Set<Long> permissionIds
    ) {

        if (permissionIds == null || permissionIds.isEmpty()) {
            return new HashSet<>();
        }

        List<Permission> found =
                permissionRepository.findAllByIdInAndActiveTrue(
                        permissionIds
                );

        if (found.size() != permissionIds.size()) {
            throw new IllegalArgumentException(
                    "One or more selected permissions are invalid or inactive"
            );
        }

        return new HashSet<>(found);
    }

    private void ensureCanGrant(Set<Permission> permissions) {

        Authentication authentication =
                SecurityContextHolder.getContext().getAuthentication();

        if (authentication == null) {
            throw new ForbiddenException("Authentication required");
        }

        boolean superAdmin = authentication.getAuthorities()
                .stream()
                .anyMatch(a ->
                        a.getAuthority().equals("ROLE_SUPER_ADMIN")
                                || a.getAuthority().equals("ROLE_ADMIN")
                );

        if (superAdmin) {
            return;
        }

        Set<String> grantedCodes = authentication.getAuthorities()
                .stream()
                .map(GrantedAuthority::getAuthority)
                .collect(Collectors.toSet());

        for (Permission permission : permissions) {

            if (!grantedCodes.contains(permission.getCode())) {
                throw new ForbiddenException(
                        "You cannot grant a permission you do not have: "
                        + permission.getCode()
                );
            }
        }
    }

    private String generatePassword() {

        byte[] bytes = new byte[24];
        secureRandom.nextBytes(bytes);

        return Base64.getUrlEncoder()
                .withoutPadding()
                .encodeToString(bytes);
    }

    private String normalizeRoleName(String value) {

        if (value == null || value.isBlank()) {
            throw new IllegalArgumentException(
                    "Role name is required"
            );
        }

        String normalized = value.trim()
                .toUpperCase(Locale.ROOT)
                .replaceAll("\\s+", "_");

        if (!normalized.matches("[A-Z][A-Z0-9_]{1,99}")) {
            throw new IllegalArgumentException(
                    "Role name must start with a letter and contain "
                    + "only letters, numbers, and underscores"
            );
        }

        return normalized;
    }

    private String trimToNull(String value) {
        return value == null || value.isBlank()
                ? null
                : value.trim();
    }

    private PermissionResponse toPermissionResponse(
            Permission permission
    ) {
        return new PermissionResponse(
                permission.getId(),
                permission.getCode(),
                permission.getName(),
                permission.getDescription(),
                permission.getModule()
        );
    }

    private RoleResponse toRoleResponse(Role role) {

        List<PermissionResponse> permissions =
                role.getPermissions()
                        .stream()
                        .map(this::toPermissionResponse)
                        .toList();

        return new RoleResponse(
                role.getId(),
                role.getName(),
                role.getDescription(),
                role.isSystem(),
                permissions
        );
    }
}
