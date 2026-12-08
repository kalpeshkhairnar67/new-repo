package com.laviab.backend.service.superadmin;

import com.laviab.backend.dto.response.UserResponse;
import com.laviab.backend.entity.Role;
import com.laviab.backend.entity.User;
import com.laviab.backend.enums.UserRole;
import com.laviab.backend.exception.ResourceNotFoundException;
import com.laviab.backend.mapper.UserMapper;
import com.laviab.backend.repository.RoleRepository;
import com.laviab.backend.repository.UserRepository;
import com.laviab.backend.service.notification.NotificationService;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Locale;
import java.util.stream.Collectors;

@Service
public class SuperAdminService {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final UserMapper userMapper;
    private final PasswordEncoder passwordEncoder;
    private final NotificationService notificationService;

    public SuperAdminService(
            UserRepository userRepository,
            RoleRepository roleRepository,
            UserMapper userMapper,
            PasswordEncoder passwordEncoder,
            NotificationService notificationService
    ) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.userMapper = userMapper;
        this.passwordEncoder = passwordEncoder;
        this.notificationService = notificationService;
    }

    @Transactional(readOnly = true)
    public List<UserResponse> getAllAdmins() {
        return userRepository.findAll().stream()
                .filter(u -> u.getRoles().stream().anyMatch(r ->
                        r.getName() == UserRole.ADMIN.name() || r.getName() == UserRole.SUPER_ADMIN.name()))
                .map(userMapper::toResponse)
                .collect(Collectors.toList());
    }

    @Transactional
    public UserResponse createAdmin(String name, String email, String password, String phone) {
        String normalizedEmail = email.trim().toLowerCase(Locale.ROOT);

        if (normalizedEmail.isBlank() || password == null || password.isBlank() || name == null || name.isBlank()) {
            throw new IllegalArgumentException("Name, email, and password are required");
        }

        if (userRepository.existsByEmail(normalizedEmail)) {
            throw new IllegalArgumentException("User with this email already exists");
        }

        User user = new User();
        user.setName(name.trim());
        user.setEmail(normalizedEmail);
        user.setPasswordHash(passwordEncoder.encode(password));
        user.setPhone(phone != null && !phone.isBlank() ? phone.trim() : null);

        Role adminRole = roleRepository.findByName(UserRole.ADMIN.name())
                .orElseThrow(() -> new IllegalStateException("ADMIN role not configured in database"));
        user.getRoles().add(adminRole);

        User saved = userRepository.save(user);
        // The password is stored only as a BCrypt hash; the plain password is used once, for this email.
        notificationService.sendAdminCreated(saved.getName(), saved.getEmail(), password);
        return userMapper.toResponse(saved);
    }

    @Transactional
    public UserResponse toggleAdminStatus(Long id, Boolean active) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Admin not found with ID: " + id));

        requireAdminRole(user);

        if (active != null) {
            user.setEnabled(active);
        }
        User saved = userRepository.save(user);
        return userMapper.toResponse(saved);
    }

    @Transactional
    public UserResponse updateAdmin(Long id, String name, String phone, String password) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Admin not found with ID: " + id));
        requireAdminRole(user);

        if (name == null || name.isBlank()) {
            throw new IllegalArgumentException("Name is required");
        }
        user.setName(name.trim());
        user.setPhone(phone != null && !phone.isBlank() ? phone.trim() : null);

        if (password != null && !password.isBlank()) {
            if (password.length() < 8) {
                throw new IllegalArgumentException("Password must be at least 8 characters");
            }
            user.setPasswordHash(passwordEncoder.encode(password));
        }
        return userMapper.toResponse(userRepository.save(user));
    }

    @Transactional
    public void deleteAdmin(Long id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Admin not found with ID: " + id));
        requireAdminRole(user);
        try {
            userRepository.delete(user);
            userRepository.flush();
        } catch (org.springframework.dao.DataIntegrityViolationException ex) {
            throw new IllegalArgumentException("This admin has linked records. Disable the account instead.");
        }
    }

    private void requireAdminRole(User user) {
        boolean isSuper = user.getRoles().stream().anyMatch(r -> r.getName() == UserRole.SUPER_ADMIN.name());
        if (isSuper) {
            throw new IllegalArgumentException("A super admin account cannot be changed here");
        }
    }
}