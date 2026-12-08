package com.laviab.backend.service.customer;

import com.laviab.backend.dto.request.UpdateProfileRequest;
import com.laviab.backend.dto.response.UserResponse;
import com.laviab.backend.entity.BusinessApplication;
import com.laviab.backend.entity.User;
import com.laviab.backend.enums.UserRole;
import com.laviab.backend.exception.ResourceNotFoundException;
import com.laviab.backend.mapper.UserMapper;
import com.laviab.backend.repository.BusinessApplicationRepository;
import com.laviab.backend.repository.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final BusinessApplicationRepository businessApplicationRepository;
    private final UserMapper userMapper;
    private final Path avatarUploadDir;

    public UserService(
            UserRepository userRepository,
            BusinessApplicationRepository businessApplicationRepository,
            UserMapper userMapper,
            @Value("${app.uploads.dir:uploads}") String uploadsDir
    ) {
        this.userRepository = userRepository;
        this.businessApplicationRepository = businessApplicationRepository;
        this.userMapper = userMapper;
        this.avatarUploadDir = Paths.get(uploadsDir, "avatars").toAbsolutePath().normalize();
    }

    @Transactional(readOnly = true)
    public UserResponse getProfile(String email) {
        User user = userRepository.findByEmail(email.toLowerCase(Locale.ROOT))
                .orElseThrow(() -> new ResourceNotFoundException("User not found with email: " + email));
        return userMapper.toResponse(user);
    }

    @Transactional(readOnly = true)
    public UserResponse getById(Long id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with ID: " + id));
        return userMapper.toResponse(user);
    }

    @Transactional
    public UserResponse updateProfile(
            String email,
            UpdateProfileRequest request
    ) {
        if (request == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Profile details are required"
            );
        }
        User user = userRepository.findByEmail(
                email.toLowerCase(Locale.ROOT)
        ).orElseThrow(() -> new ResourceNotFoundException(
                "User not found with email: " + email
        ));

        user.setName(request.getName().trim());
        user.setPhone(trimToNull(request.getPhone()));

        if (request.getGstin() != null) {
            boolean merchant = user.getRoles().stream()
                    .anyMatch(role -> UserRole.MERCHANT.name()
                            .equalsIgnoreCase(role.getName()));
            String gstin = trimToNull(request.getGstin());

            if (!merchant && gstin != null) {
                throw new ResponseStatusException(
                        HttpStatus.FORBIDDEN,
                        "GSTIN can only be set on a merchant account"
                );
            }

            if (gstin != null) {
                gstin = gstin.toUpperCase(Locale.ROOT);
                if (!gstin.matches(
                        "^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$"
                )) {
                    throw new ResponseStatusException(
                            HttpStatus.BAD_REQUEST,
                            "Enter a valid 15-character GSTIN"
                    );
                }
            }
            BusinessApplication app = businessApplicationRepository.findByUserId(user.getId())
                    .or(() -> businessApplicationRepository.findByEmail(user.getEmail()))
                    .orElse(null);

            if (app != null) {
                app.setGstin(gstin);
                businessApplicationRepository.save(app);
            }
        }

        userRepository.save(user);
        return userMapper.toResponse(user);
    }

    @Transactional
    public UserResponse updateAvatar(String email, MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Image file is required");
        }
        if (file.getSize() > 2L * 1024L * 1024L) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Profile image must be 2 MB or smaller");
        }
        String contentType = file.getContentType() == null
                ? ""
                : file.getContentType().toLowerCase(Locale.ROOT);
        Map<String, String> allowed = Map.of(
                "image/jpeg", ".jpg",
                "image/png", ".png",
                "image/webp", ".webp"
        );
        String ext = allowed.get(contentType);
        if (ext == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Only JPG, PNG, and WEBP images are allowed");
        }

        User user = userRepository.findByEmail(email.toLowerCase(Locale.ROOT))
                .orElseThrow(() -> new ResourceNotFoundException("User not found with email: " + email));

        if (isExternalAvatar(user.getAvatarUrl())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Google account profile photos are synced automatically and cannot be changed here"
            );
        }

        try {
            Files.createDirectories(avatarUploadDir);
            String filename = "user-" + user.getId() + "-" + UUID.randomUUID().toString().substring(0, 8) + ext;
            Path target = avatarUploadDir.resolve(filename).normalize();
            if (!target.startsWith(avatarUploadDir)) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid file path");
            }
            Files.copy(file.getInputStream(), target, StandardCopyOption.REPLACE_EXISTING);
            user.setAvatarUrl("/uploads/avatars/" + filename);
            return userMapper.toResponse(userRepository.save(user));
        } catch (IOException ex) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Could not save profile image");
        }
    }

    @Transactional
    public UserResponse removeAvatar(String email) {
        User user = userRepository.findByEmail(email.toLowerCase(Locale.ROOT))
                .orElseThrow(() -> new ResourceNotFoundException("User not found with email: " + email));
        if (isExternalAvatar(user.getAvatarUrl())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Google account profile photos are synced automatically and cannot be removed here"
            );
        }
        user.setAvatarUrl(null);
        return userMapper.toResponse(userRepository.save(user));
    }

    private boolean isExternalAvatar(String avatarUrl) {
        if (avatarUrl == null) return false;
        String lower = avatarUrl.trim().toLowerCase(Locale.ROOT);
        return lower.startsWith("https://") || lower.startsWith("http://");
    }

    private String trimToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}

