package com.laviab.backend.config;

import com.laviab.backend.entity.Role;
import com.laviab.backend.entity.User;
import com.laviab.backend.enums.UserRole;
import com.laviab.backend.repository.RoleRepository;
import com.laviab.backend.repository.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.util.HashSet;
import java.util.Locale;
import java.util.Set;

@Component
@Profile("superadmin-bootstrap")
public class SuperAdminBootstrapRunner implements ApplicationRunner {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${SUPER_ADMIN_EMAIL}")
    private String superAdminEmail;

    @Value("${SUPER_ADMIN_PASSWORD}")
    private String superAdminPassword;

    public SuperAdminBootstrapRunner(
            UserRepository userRepository,
            RoleRepository roleRepository,
            PasswordEncoder passwordEncoder
    ) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        String email = superAdminEmail.trim().toLowerCase(Locale.ROOT);
        String password = superAdminPassword;

        if (email.isBlank() || password == null || password.isBlank()) {
            throw new IllegalStateException(
                    "SUPER_ADMIN_EMAIL and SUPER_ADMIN_PASSWORD must be configured."
            );
        }

        if (password.length() < 12
                || password.getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new IllegalStateException(
                    "Super Admin password must be at least 12 characters "
                            + "and no more than 72 UTF-8 bytes."
            );
        }

        if (userRepository.existsByEmail(email)) {
            throw new IllegalStateException(
                    "An account with this email already exists. "
                            + "No account was created."
            );
        }

        Role superAdminRole = roleRepository.findByName(UserRole.SUPER_ADMIN.name())
                .orElseThrow(() -> new IllegalStateException(
                        "SUPER_ADMIN role does not exist. "
                                + "Apply the Flyway role migration first."
                ));

        User user = new User();
        user.setName("Laviab Super Admin");
        user.setEmail(email);
        user.setPasswordHash(passwordEncoder.encode(password));
        user.setEnabled(true);
        user.setRoles(new HashSet<>(Set.of(superAdminRole)));

        userRepository.save(user);

        System.out.println(
                "Super Admin account created successfully for: " + email
        );
    }
}