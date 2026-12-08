
package com.laviab.backend.service.auth;

import com.laviab.backend.dto.request.BusinessStartRequest;
import com.laviab.backend.dto.response.BusinessStartResponse;
import com.laviab.backend.dto.response.CodeSentResponse;
import com.laviab.backend.dto.response.BusinessResumeResponse;
import com.laviab.backend.entity.BusinessApplication;
import com.laviab.backend.entity.BusinessDocument;
import com.laviab.backend.enums.BusinessApplicationStatus;
import com.laviab.backend.enums.BusinessDocumentType;
import com.laviab.backend.exception.BusinessException;
import com.laviab.backend.exception.DuplicateResourceException;
import com.laviab.backend.exception.ResourceNotFoundException;
import com.laviab.backend.repository.BusinessApplicationRepository;
import com.laviab.backend.repository.BusinessDocumentRepository;
import com.laviab.backend.repository.UserRepository;
import com.laviab.backend.repository.RoleRepository;
import com.laviab.backend.entity.Role;
import com.laviab.backend.entity.User;
import com.laviab.backend.enums.UserRole;
import com.laviab.backend.service.customer.WalletService;
import com.laviab.backend.service.customer.WalletTopupService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import com.laviab.backend.service.notification.NotificationService;
import com.laviab.backend.service.storage.FileStorageService;

import java.io.IOException;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.List;
import java.util.Locale;

@Service
public class BusinessRegistrationService {

    private static final Logger log =
            LoggerFactory.getLogger(BusinessRegistrationService.class);

    private static final long MAX_FILE_BYTES = 5L * 1024 * 1024;
    private static final int MAX_CODE_ATTEMPTS = 5;
    private static final long RESEND_COOLDOWN_SECONDS = 30;
    private static final SecureRandom RANDOM = new SecureRandom();

    private final BusinessApplicationRepository applicationRepository;
    private final BusinessDocumentRepository documentRepository;
    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final WalletService walletService;
    private final WalletTopupService walletTopupService;
    private final PasswordEncoder passwordEncoder;
    private final FileStorageService storage;
    private final NotificationService notifications;
    private final boolean demoMode;
    private final long codeTtlMinutes;

    public BusinessRegistrationService(
            BusinessApplicationRepository applicationRepository,
            BusinessDocumentRepository documentRepository,
            UserRepository userRepository,
            RoleRepository roleRepository,
            WalletService walletService,
            WalletTopupService walletTopupService,
            PasswordEncoder passwordEncoder,
            FileStorageService storage,
            NotificationService notifications,
            @Value("${app.verification.demo-mode:false}") boolean demoMode,
            @Value("${app.verification.code-ttl-minutes:10}") long codeTtlMinutes
    ) {
        this.applicationRepository = applicationRepository;
        this.documentRepository = documentRepository;
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.walletService = walletService;
        this.walletTopupService = walletTopupService;
        this.passwordEncoder = passwordEncoder;
        this.storage = storage;
        this.notifications = notifications;
        this.demoMode = demoMode;
        this.codeTtlMinutes = codeTtlMinutes;
    }

    // ---------- Step 1: business details ----------

    @Transactional
    public BusinessStartResponse start(BusinessStartRequest req) {

        String email = req.getEmail().trim().toLowerCase(Locale.ROOT);

        if (userRepository.existsByEmail(email)) {
            throw new DuplicateResourceException(
                    "An account with this email already exists");
        }

        BusinessApplication app =
                applicationRepository.findByEmail(email).orElse(null);

        if (app != null) {
            switch (app.getStatus()) {

                case EMAIL_VERIFIED,
                     DOCUMENT_REVIEW_PENDING,
                     UNDER_DOCUMENT_REVIEW -> throw new DuplicateResourceException(
                        "An application with this email has already been submitted");

                case APPROVED, ACTIVE -> throw new DuplicateResourceException(
                        "An account with this email already exists");

                case DRAFT,
                     EMAIL_VERIFICATION_PENDING,
                     REJECTED,
                     CORRECTION_REQUIRED -> clearDocuments(app);
            }
        } else {
            app = new BusinessApplication();
            app.setEmail(email);
        }

        app.setName(req.getName().trim());
        app.setPhone(req.getPhone().trim());
        app.setPasswordHash(passwordEncoder.encode(req.getPassword()));
        app.setBusinessName(req.getBusinessName().trim());
        app.setBusinessType(blankToNull(req.getBusinessType()));
        app.setRegistrationNo(req.getRegistrationNo().trim());
        app.setGstin(blankToNull(req.getGstin()));
        app.setCountry(req.getCountry().trim());
        app.setState(req.getState().trim());
        app.setCity(req.getCity().trim());
        app.setIdProofType(req.getIdProofType().trim());
        app.setAddress(req.getAddress().trim());

        app.setStatus(BusinessApplicationStatus.DRAFT);
        app.setDraftToken(newToken());

        app.setVerificationCodeHash(null);
        app.setCodeExpiresAt(null);
        app.setCodeSentAt(null);
        app.setCodeAttempts(0);
        app.setVerifiedAt(null);

        app.setRejectionReason(null);
        app.setReviewedBy(null);
        app.setReviewedAt(null);

        BusinessApplication saved = applicationRepository.save(app);

        return new BusinessStartResponse(saved.getDraftToken());
    }

    // ---------- Step 2: documents ----------

    @Transactional(noRollbackFor = BusinessException.class)
    public CodeSentResponse uploadDocuments(
            String token,
            MultipartFile tradeLicense,
            MultipartFile businessRegistration,
            MultipartFile idProof
    ) {
        BusinessApplication app = draftByToken(token);

        if (isEmpty(tradeLicense)) {
            throw new IllegalArgumentException("Trade license is required");
        }

        if (isEmpty(idProof)) {
            throw new IllegalArgumentException("ID proof is required");
        }

        Checked trade = check(tradeLicense, "Trade license");

        Checked reg = isEmpty(businessRegistration)
                ? null
                : check(businessRegistration, "Business registration");

        Checked id = check(idProof, "ID proof");

        clearDocuments(app);

        save(app, BusinessDocumentType.TRADE_LICENSE, trade);

        if (reg != null) {
            save(app, BusinessDocumentType.BUSINESS_REGISTRATION, reg);
        }

        save(app, BusinessDocumentType.ID_PROOF, id);

        return issueCode(app);
    }

    // ---------- Resend verification code ----------

    @Transactional(noRollbackFor = BusinessException.class)
public CodeSentResponse resendCode(String token) {

    BusinessApplication app = applicationRepository
            .findByDraftToken(token)
            .orElseThrow(() -> new ResourceNotFoundException(
                    "Registration session not found"
            ));

    if (app.getStatus() != BusinessApplicationStatus.EMAIL_VERIFICATION_PENDING) {
        throw new IllegalArgumentException(
                "This application is not waiting for email verification"
        );
    }

    if (app.getCodeSentAt() != null) {
        long seconds = Duration.between(
                app.getCodeSentAt(),
                LocalDateTime.now()
        ).getSeconds();

        if (seconds < RESEND_COOLDOWN_SECONDS) {
            throw new IllegalArgumentException(
                    "Please wait "
                            + (RESEND_COOLDOWN_SECONDS - seconds)
                            + " seconds before requesting a new code"
            );
        }
    }

    return issueCode(app);
}

    // ---------- Step 3: verify email and submit for admin review ----------

    @Transactional(noRollbackFor = IllegalArgumentException.class)
    public void verify(String token, String code) {

        BusinessApplication app = draftByToken(token);

        requireDocuments(app);

        if (app.getStatus()
                != BusinessApplicationStatus.EMAIL_VERIFICATION_PENDING) {
            throw new IllegalArgumentException(
                    "This application is not waiting for email verification");
        }

        if (app.getVerificationCodeHash() == null
                || app.getCodeExpiresAt() == null) {
            throw new IllegalArgumentException(
                    "Please request a verification code first");
        }

        if (LocalDateTime.now().isAfter(app.getCodeExpiresAt())) {
            throw new IllegalArgumentException(
                    "This code has expired. Please request a new one");
        }

        if (app.getCodeAttempts() >= MAX_CODE_ATTEMPTS) {
            throw new IllegalArgumentException(
                    "Too many wrong attempts. Please request a new code");
        }

        if (!passwordEncoder.matches(
                code.trim(),
                app.getVerificationCodeHash())) {

            app.setCodeAttempts(app.getCodeAttempts() + 1);
            applicationRepository.save(app);

            logEvent(
                    app,
                    "WRONG_CODE",
                    "Attempt " + app.getCodeAttempts()
                            + " of " + MAX_CODE_ATTEMPTS
            );

            int left = MAX_CODE_ATTEMPTS - app.getCodeAttempts();

            throw new IllegalArgumentException(
                    left > 0
                            ? "Incorrect code. " + left
                                + (left == 1 ? " attempt" : " attempts")
                                + " left"
                            : "Too many wrong attempts. Please request a new code"
            );
        }

        // Email has been verified.
        app.setVerifiedAt(LocalDateTime.now());
        app.setVerificationCodeHash(null);
        app.setCodeExpiresAt(null);

        app.setStatus(BusinessApplicationStatus.EMAIL_VERIFIED);

        logEvent(
                app,
                "EMAIL_VERIFIED",
                "Email verification successful"
        );

        // The application now waits for admin document review.
        app.setStatus(BusinessApplicationStatus.DOCUMENT_REVIEW_PENDING);

        // Email verification creates the account, but only as a normal
        // customer until an administrator approves the business.
        User user = userRepository.findByEmail(app.getEmail()).orElseGet(() -> {
            Role customer = roleRepository.findByName(UserRole.CUSTOMER.name())
                    .orElseThrow(() -> new IllegalStateException("CUSTOMER role is missing from the database"));
            User created = new User();
            created.setName(app.getName());
            created.setEmail(app.getEmail());
            created.setPasswordHash(app.getPasswordHash());
            created.setPhone(app.getPhone());
            created.setEnabled(true);
            created.getRoles().add(customer);
            User saved = userRepository.save(created);
            walletService.createWallet(saved);
            return saved;
        });
        walletService.createWallet(user);
        app.setUserId(user.getId());

        applicationRepository.save(app);

        logEvent(
                app,
                "SUBMITTED_FOR_REVIEW",
                "Email verified. Application is waiting for admin review"
        );
    }

    // ---------- Helpers ----------

    private CodeSentResponse issueCode(BusinessApplication app) {

        String code = String.format(
                "%06d",
                RANDOM.nextInt(1_000_000)
        );

        app.setVerificationCodeHash(passwordEncoder.encode(code));
        app.setCodeSentAt(LocalDateTime.now());
        app.setCodeExpiresAt(
                LocalDateTime.now().plusMinutes(codeTtlMinutes)
        );
        app.setCodeAttempts(0);

        app.setStatus(
                BusinessApplicationStatus.EMAIL_VERIFICATION_PENDING
        );

        applicationRepository.save(app);

        try {
            notifications.sendVerificationCode(app, code);

        } catch (BusinessException e) {

            app.setVerificationCodeHash(null);
            app.setCodeExpiresAt(null);
            app.setCodeSentAt(null);

            applicationRepository.save(app);

            logEvent(app, "CODE_SEND_FAILED", e.getMessage());

            throw e;
        }

        logEvent(
                app,
                "CODE_SENT",
                "Verification code sent to " + app.getEmail()
        );

        return new CodeSentResponse(
                "Verification code sent",
                app.getEmail(),
                app.getPhone(),
                demoMode ? code : null
        );
    }

    private void logEvent(
            BusinessApplication app,
            String event,
            String detail
    ) {
        log.info(
                "[VERIFY] {} {} - {}",
                event,
                app.getEmail(),
                detail
        );
    }

    private BusinessApplication draftByToken(String token) {

        BusinessApplication app =
                applicationRepository.findByDraftToken(token)
                        .orElseThrow(() -> new ResourceNotFoundException(
                                "Registration session not found. Please start again"
                        ));

        if (app.getStatus() != BusinessApplicationStatus.DRAFT
                && app.getStatus()
                    != BusinessApplicationStatus.EMAIL_VERIFICATION_PENDING) {

            throw new IllegalArgumentException(
                    "This application has already been submitted"
            );
        }

        return app;
    }

    private void requireDocuments(BusinessApplication app) {

        List<BusinessDocument> docs =
                documentRepository.findByApplicationId(app.getId());

        boolean trade = docs.stream().anyMatch(
                d -> d.getDocType() == BusinessDocumentType.TRADE_LICENSE
        );

        boolean id = docs.stream().anyMatch(
                d -> d.getDocType() == BusinessDocumentType.ID_PROOF
        );

        if (!trade || !id) {
            throw new IllegalArgumentException(
                    "Please upload the required documents first"
            );
        }
    }

    private void clearDocuments(BusinessApplication app) {

        if (app.getId() == null) {
            return;
        }

        List<BusinessDocument> old =
                documentRepository.findByApplicationId(app.getId());

        if (!old.isEmpty()) {

            documentRepository.deleteAll(old);
            documentRepository.flush();

            old.forEach(d -> storage.delete(d.getStoredPath()));
        }
    }

    private void save(
            BusinessApplication app,
            BusinessDocumentType type,
            Checked checked
    ) {

        BusinessDocument document = new BusinessDocument();

        document.setApplicationId(app.getId());
        document.setDocType(type);
        document.setOriginalName(checked.name);
        document.setContentType(checked.contentType);
        document.setSizeBytes(checked.bytes.length);

        document.setStoredPath(
                storage.store(
                        app.getId(),
                        type,
                        checked.bytes,
                        checked.extension
                )
        );

        documentRepository.save(document);
    }

    private record Checked(
            byte[] bytes,
            String name,
            String contentType,
            String extension
    ) {
    }

    @Transactional
    public BusinessResumeResponse getMyBusinessStatus(String email) {
        User user = userRepository.findByEmail(email.toLowerCase(Locale.ROOT))
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        walletTopupService.activatePendingMerchantIfAlreadyFunded(user);

        BusinessApplication app = applicationRepository.findByEmail(user.getEmail())
                .or(() -> applicationRepository.findByUserId(user.getId()))
                .orElse(null);

        if (app == null) {
            boolean isMerchant = user.getRoles().stream()
                    .anyMatch(r -> UserRole.MERCHANT.name().equalsIgnoreCase(r.getName()));
            if (isMerchant) {
                return new BusinessResumeResponse(
                        "ACTIVE",
                        user.getEmail(),
                        true,
                        false
                );
            }
            return new BusinessResumeResponse(
                    "NOT_SUBMITTED",
                    user.getEmail(),
                    false,
                    false
            );
        }

        boolean documentsUploaded =
                documentRepository.findByApplicationId(app.getId())
                        .stream()
                        .anyMatch(d -> d.getDocType() == BusinessDocumentType.TRADE_LICENSE)
                &&
                documentRepository.findByApplicationId(app.getId())
                        .stream()
                        .anyMatch(d -> d.getDocType() == BusinessDocumentType.ID_PROOF);

        boolean otpExpired =
                app.getCodeExpiresAt() == null
                        || LocalDateTime.now().isAfter(app.getCodeExpiresAt());

        return new BusinessResumeResponse(
                app.getStatus().name(),
                app.getEmail(),
                documentsUploaded,
                otpExpired
        );
    }

    @Transactional(readOnly = true)
public BusinessResumeResponse resume(String token) {

    BusinessApplication app = applicationRepository
            .findByDraftToken(token)
            .orElseThrow(() -> new ResourceNotFoundException(
                    "Registration session not found"
            ));

    boolean documentsUploaded =
            documentRepository.findByApplicationId(app.getId())
                    .stream()
                    .anyMatch(d -> d.getDocType() == BusinessDocumentType.TRADE_LICENSE)
            &&
            documentRepository.findByApplicationId(app.getId())
                    .stream()
                    .anyMatch(d -> d.getDocType() == BusinessDocumentType.ID_PROOF);

    boolean otpExpired =
            app.getCodeExpiresAt() == null
                    || LocalDateTime.now().isAfter(app.getCodeExpiresAt());

    return new BusinessResumeResponse(
            app.getStatus().name(),
            app.getEmail(),
            documentsUploaded,
            otpExpired
    );
}
    private Checked check(MultipartFile file, String label) {

        if (file.getSize() > MAX_FILE_BYTES) {
            throw new IllegalArgumentException(
                    label + " must be under 5 MB"
            );
        }

        String original = cleanName(file.getOriginalFilename());

        if (!original.toLowerCase(Locale.ROOT)
                .matches(".*\\.(pdf|jpe?g|png)$")) {

            throw new IllegalArgumentException(
                    label + ": only PDF, JPG or PNG files are allowed"
            );
        }

        byte[] bytes;

        try {
            bytes = file.getBytes();

        } catch (IOException e) {
            throw new IllegalArgumentException(
                    label + " could not be read"
            );
        }

        if (hasPdfHeader(bytes)) {
            return new Checked(
                    bytes,
                    original,
                    "application/pdf",
                    "pdf"
            );
        }

        // Standard JPEG/JFIF/EXIF magic bytes (starts with 0xFF, 0xD8)
        if (startsWith(bytes, 0xFF, 0xD8)) {
            return new Checked(
                    bytes,
                    original,
                    "image/jpeg",
                    "jpg"
            );
        }

        if (startsWith(
                bytes,
                0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A
        )) {
            return new Checked(
                    bytes,
                    original,
                    "image/png",
                    "png"
            );
        }

        // Fallback to Content-Type and filename extension if headers are obscured
        String contentType = file.getContentType() != null ? file.getContentType().toLowerCase(Locale.ROOT) : "";
        if (contentType.equals("image/jpeg") || contentType.equals("image/jpg") || original.toLowerCase(Locale.ROOT).matches(".*\\.jpe?g$")) {
            return new Checked(
                    bytes,
                    original,
                    "image/jpeg",
                    "jpg"
            );
        }

        if (contentType.equals("image/png") || original.toLowerCase(Locale.ROOT).endsWith(".png")) {
            return new Checked(
                    bytes,
                    original,
                    "image/png",
                    "png"
            );
        }

        if (contentType.equals("application/pdf") || original.toLowerCase(Locale.ROOT).endsWith(".pdf")) {
            return new Checked(
                    bytes,
                    original,
                    "application/pdf",
                    "pdf"
            );
        }

        throw new IllegalArgumentException(
                label + ": the file is not a valid PDF, JPG or PNG"
        );
    }

    static boolean hasPdfHeader(byte[] bytes) {
        byte[] signature = {'%', 'P', 'D', 'F', '-'};
        int lastOffset = Math.min(bytes.length - signature.length, 1023);

        for (int offset = 0; offset <= lastOffset; offset++) {
            boolean matches = true;

            for (int index = 0; index < signature.length; index++) {
                if (bytes[offset + index] != signature[index]) {
                    matches = false;
                    break;
                }
            }

            if (matches) {
                return true;
            }
        }

        return false;
    }

    private static boolean startsWith(byte[] bytes, int... signature) {

        if (bytes.length < signature.length) {
            return false;
        }

        for (int i = 0; i < signature.length; i++) {

            if ((bytes[i] & 0xFF) != signature[i]) {
                return false;
            }
        }

        return true;
    }

    private static String cleanName(String name) {

        String cleaned = name == null ? "file" : name;

        cleaned = cleaned.replace('\\', '/');

        cleaned = cleaned.substring(
                cleaned.lastIndexOf('/') + 1
        ).replaceAll("[\\p{Cntrl}]", "").trim();

        if (cleaned.isEmpty()) {
            cleaned = "file";
        }

        return cleaned.length() > 200
                ? cleaned.substring(cleaned.length() - 200)
                : cleaned;
    }

    private static boolean isEmpty(MultipartFile file) {
        return file == null || file.isEmpty();
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank()
                ? null
                : value.trim();
    }

    private static String newToken() {

        byte[] bytes = new byte[32];

        RANDOM.nextBytes(bytes);

        return Base64.getUrlEncoder()
                .withoutPadding()
                .encodeToString(bytes);
    }
}
