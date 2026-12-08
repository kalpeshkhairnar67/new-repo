package com.laviab.backend.service.auth;

import com.laviab.backend.dto.request.LoginRequest;
import com.laviab.backend.dto.request.RegisterRequest;
import com.laviab.backend.dto.response.AuthResponse;
import com.laviab.backend.entity.Role;
import com.laviab.backend.entity.User;
import com.laviab.backend.enums.UserRole;
import com.laviab.backend.mapper.UserMapper;
import com.laviab.backend.repository.BusinessApplicationRepository;
import com.laviab.backend.exception.ForbiddenException;
import com.laviab.backend.repository.RoleRepository;
import com.laviab.backend.repository.UserRepository;
import com.laviab.backend.security.JwtService;
import com.laviab.backend.exception.DuplicateResourceException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import com.laviab.backend.service.customer.WalletService;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Locale;
import java.util.UUID;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;
    private final UserMapper userMapper;
    private final WalletService walletService;
    private final BusinessApplicationRepository businessApplicationRepository;
    private final ObjectMapper objectMapper;
    private final String googleClientId;

    public AuthService(
            UserRepository userRepository,
            RoleRepository roleRepository,
            PasswordEncoder passwordEncoder,
            AuthenticationManager authenticationManager,
            JwtService jwtService,
            UserMapper userMapper,
            BusinessApplicationRepository businessApplicationRepository,
            WalletService walletService,
            ObjectMapper objectMapper,
            @Value("${app.google.client-id:}") String googleClientId
    ) {
        this.userRepository = userRepository;
        this.walletService = walletService;
        this.roleRepository = roleRepository;
        this.passwordEncoder = passwordEncoder;
        this.authenticationManager = authenticationManager;
        this.jwtService = jwtService;
        this.userMapper = userMapper;
        this.businessApplicationRepository = businessApplicationRepository;
        this.objectMapper = objectMapper;
        this.googleClientId = googleClientId == null ? "" : googleClientId.trim();
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        String email = request.getEmail()
                .trim()
                .toLowerCase(Locale.ROOT);

        if (userRepository.existsByEmail(email)) {
            throw new DuplicateResourceException(
                    "An account with this email already exists"
            );
        }

        String encodedPassword = passwordEncoder.encode(request.getPassword());
        User user = userMapper.toEntity(request, encodedPassword);

        // Public registration must never grant ADMIN.
        Role customerRole = roleRepository.findByName(UserRole.CUSTOMER.name())
        .orElseThrow(() -> new IllegalStateException(
                "CUSTOMER role is missing from the database"
        ));

user.getRoles().add(customerRole);

        User savedUser = userRepository.save(user);
        walletService.createWallet(savedUser);

        String token = jwtService.generateToken(savedUser);

        return new AuthResponse(token, userMapper.toResponse(savedUser));
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest request) {
        String email = request.getEmail()
                .trim()
                .toLowerCase(Locale.ROOT);

        // Business applicants have no user account until an admin approves them.
        // Only tell them the status when the password is right.
        if (!userRepository.existsByEmail(email)) {
            businessApplicationRepository.findByEmail(email).ifPresent(a -> {
                if (!passwordEncoder.matches(request.getPassword(), a.getPasswordHash())) {
                    return;
                }
                switch (a.getStatus()) {
                    case DRAFT -> throw new ForbiddenException(
                            "Your registration is not finished. Please complete it from the Register page");
                    case EMAIL_VERIFICATION_PENDING -> throw new ForbiddenException(
                            "Your application is waiting for admin approval. You can log in once it is approved");
                    case REJECTED -> throw new ForbiddenException(
                            "Your application was rejected"
                                    + (a.getRejectionReason() != null ? ": " + a.getRejectionReason() : "")
                                    + ". You can register again with corrected documents");
                    default -> { }
                }
            });
        }

        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(
                        email,
                        request.getPassword()
                )
        );

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Invalid email or password"
                ));

        String token = jwtService.generateToken(user);

        return new AuthResponse(token, userMapper.toResponse(user));
    }

    @Transactional
    public AuthResponse googleLogin(String idToken) {
        if (idToken == null || idToken.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Google ID token is required");
        }

        JsonNode payload = verifyGoogleToken(idToken.trim());
        String email = payload.path("email").asText("").trim().toLowerCase(Locale.ROOT);
        boolean emailVerified = "true".equalsIgnoreCase(payload.path("email_verified").asText(""))
                || payload.path("email_verified").asBoolean(false);

        if (email.isBlank() || !emailVerified) {
            throw new ForbiddenException("Google account email is missing or not verified");
        }

        if (!googleClientId.isEmpty()) {
            String aud = payload.path("aud").asText("").trim();
            if (!googleClientId.equals(aud)) {
                throw new ForbiddenException("Google token audience mismatch");
            }
        }

        String name = payload.path("name").asText("").trim();
        if (name.isEmpty()) {
            name = email.substring(0, email.indexOf('@'));
        }
        if (name.length() > 100) {
            name = name.substring(0, 100);
        }
        String picture = payload.path("picture").asText("").trim();

        User user = userRepository.findByEmail(email).orElse(null);

        if (user != null) {
            boolean isCustomerOnly = user.getRoles() != null
                    && !user.getRoles().isEmpty()
                    && user.getRoles().stream()
                            .allMatch(r -> UserRole.CUSTOMER.name().equalsIgnoreCase(r.getName()));
            if (!isCustomerOnly) {
                throw new ForbiddenException(
                        "Google sign-in is available for customer accounts only. Please sign in with email and password."
                );
            }
            if (!user.isEnabled()) {
                throw new ForbiddenException("This account has been disabled");
            }
            if (!picture.isEmpty()) {
                user.setAvatarUrl(picture);
                user = userRepository.save(user);
            }
        } else {
            if (businessApplicationRepository.findByEmail(email).isPresent()) {
                throw new ForbiddenException(
                        "Google sign-in is available for customer accounts only. Please sign in with email and password."
                );
            }

            User created = new User();
            created.setName(name);
            created.setEmail(email);
            created.setPasswordHash(passwordEncoder.encode(UUID.randomUUID().toString()));
            if (!picture.isEmpty()) {
                created.setAvatarUrl(picture);
            }

            Role customerRole = roleRepository.findByName(UserRole.CUSTOMER.name())
                    .orElseThrow(() -> new IllegalStateException("CUSTOMER role is missing from the database"));
            created.getRoles().add(customerRole);

            user = userRepository.save(created);
            walletService.createWallet(user);
        }

        String token = jwtService.generateToken(user);
        return new AuthResponse(token, userMapper.toResponse(user));
    }

    private JsonNode verifyGoogleToken(String idToken) {
        try {
            String url = "https://oauth2.googleapis.com/tokeninfo?id_token="
                    + URLEncoder.encode(idToken, StandardCharsets.UTF_8);
            HttpClient client = HttpClient.newBuilder()
                    .connectTimeout(Duration.ofSeconds(10))
                    .build();
            HttpRequest req = HttpRequest.newBuilder(URI.create(url))
                    .timeout(Duration.ofSeconds(10))
                    .GET()
                    .build();
            HttpResponse<String> resp = client.send(req, HttpResponse.BodyHandlers.ofString());
            if (resp.statusCode() != 200 || resp.body() == null || resp.body().isBlank()) {
                throw new ForbiddenException("Invalid or expired Google token");
            }
            return objectMapper.readTree(resp.body());
        } catch (ForbiddenException ex) {
            throw ex;
        } catch (Exception ex) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Could not verify Google sign-in token");
        }
    }
}
