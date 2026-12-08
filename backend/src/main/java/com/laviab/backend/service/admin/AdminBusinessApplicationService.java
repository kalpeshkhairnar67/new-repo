package com.laviab.backend.service.admin;

import com.laviab.backend.dto.response.BusinessApplicationResponse;
import com.laviab.backend.entity.BusinessApplication;
import com.laviab.backend.entity.BusinessDocument;
import com.laviab.backend.entity.User;
import com.laviab.backend.enums.BusinessApplicationStatus;
import com.laviab.backend.exception.ResourceNotFoundException;
import com.laviab.backend.mapper.BusinessApplicationMapper;
import com.laviab.backend.repository.BusinessApplicationRepository;
import com.laviab.backend.repository.BusinessDocumentRepository;
import com.laviab.backend.repository.UserRepository;
import com.laviab.backend.service.customer.WalletTopupService;
import com.laviab.backend.service.notification.NotificationService;
import com.laviab.backend.service.storage.FileStorageService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.file.Path;
import java.time.LocalDateTime;
import java.util.EnumSet;
import java.util.List;

@Service
public class AdminBusinessApplicationService {

    private final BusinessApplicationRepository applicationRepository;
    private final BusinessDocumentRepository documentRepository;
    private final UserRepository userRepository;
    private final BusinessApplicationMapper mapper;
    private final FileStorageService storage;
    private final NotificationService notifications;
    private final WalletTopupService walletTopupService;

    public AdminBusinessApplicationService(
            BusinessApplicationRepository applicationRepository,
            BusinessDocumentRepository documentRepository,
            UserRepository userRepository,
            BusinessApplicationMapper mapper,
            FileStorageService storage,
            NotificationService notifications,
            WalletTopupService walletTopupService
    ) {
        this.applicationRepository = applicationRepository;
        this.documentRepository = documentRepository;
        this.userRepository = userRepository;
        this.mapper = mapper;
        this.storage = storage;
        this.notifications = notifications;
        this.walletTopupService = walletTopupService;
    }

    /** Unverified drafts are never shown to admins. */
    @Transactional(readOnly = true)
    public List<BusinessApplicationResponse> list(String status) {
        EnumSet<BusinessApplicationStatus> wanted = resolveWantedStatuses(status);
        return applicationRepository.findByStatusInOrderByCreatedAtDesc(wanted).stream()
                .map(a -> mapper.toResponse(a, documentRepository.findByApplicationId(a.getId())))
                .toList();
    }

    @Transactional(readOnly = true)
    public org.springframework.data.domain.Page<BusinessApplicationResponse> listPaged(
            String status,
            int page,
            int size
    ) {
        EnumSet<BusinessApplicationStatus> wanted = resolveWantedStatuses(status);
        int safePage = Math.max(0, page);
        int safeSize = Math.min(Math.max(1, size), 100);
        return applicationRepository
                .findByStatusInOrderByCreatedAtDesc(
                        wanted,
                        org.springframework.data.domain.PageRequest.of(safePage, safeSize)
                )
                .map(a -> mapper.toResponse(a, documentRepository.findByApplicationId(a.getId())));
    }

    private EnumSet<BusinessApplicationStatus> resolveWantedStatuses(String status) {
        EnumSet<BusinessApplicationStatus> wanted = EnumSet.of(
                BusinessApplicationStatus.EMAIL_VERIFIED,
                BusinessApplicationStatus.DOCUMENT_REVIEW_PENDING,
                BusinessApplicationStatus.UNDER_DOCUMENT_REVIEW,
                BusinessApplicationStatus.CORRECTION_REQUIRED,
                BusinessApplicationStatus.APPROVED,
                BusinessApplicationStatus.ACTIVE,
                BusinessApplicationStatus.REJECTED);

        if ("PENDING".equalsIgnoreCase(status)) {
            wanted = EnumSet.of(
                    BusinessApplicationStatus.EMAIL_VERIFIED,
                    BusinessApplicationStatus.DOCUMENT_REVIEW_PENDING,
                    BusinessApplicationStatus.UNDER_DOCUMENT_REVIEW);
        } else if (status != null && !status.isBlank() && !"ALL".equalsIgnoreCase(status)) {
            BusinessApplicationStatus s = parse(status);
            if (s == BusinessApplicationStatus.DRAFT) {
                throw new IllegalArgumentException("Invalid status");
            }
            wanted = EnumSet.of(s);
        }
        return wanted;
    }

    @Transactional(readOnly = true)
    public BusinessApplicationResponse get(Long id) {
        BusinessApplication a = find(id);
        return mapper.toResponse(a, documentRepository.findByApplicationId(a.getId()));
    }

    @Transactional(readOnly = true)
    public BusinessDocument getDocument(Long applicationId, Long documentId) {
        find(applicationId);
        return documentRepository.findByIdAndApplicationId(documentId, applicationId)
                .orElseThrow(() -> new ResourceNotFoundException("Document not found"));
    }

    public Path documentPath(BusinessDocument d) {
        return storage.resolve(d.getStoredPath());
    }

    @Transactional
    public BusinessApplicationResponse approve(Long id, String adminEmail) {
        BusinessApplication a = find(id);
        requirePending(a);

        User user = userRepository.findByEmail(a.getEmail())
                .orElseThrow(() -> new IllegalStateException("Verified business account is missing"));

        a.setStatus(BusinessApplicationStatus.APPROVED);
        a.setUserId(user.getId());
        a.setRejectionReason(null);
        a.setReviewedBy(adminEmail);
        a.setReviewedAt(LocalDateTime.now());
        applicationRepository.save(a);

        walletTopupService.activatePendingMerchantIfAlreadyFunded(user);

        notifications.sendApplicationApproved(a);
        return mapper.toResponse(a, documentRepository.findByApplicationId(a.getId()));
    }

    @Transactional
    public BusinessApplicationResponse reject(Long id, String reason, String adminEmail) {
        BusinessApplication a = find(id);
        requirePending(a);

        a.setStatus(BusinessApplicationStatus.REJECTED);
        a.setRejectionReason(reason.trim());
        a.setReviewedBy(adminEmail);
        a.setReviewedAt(LocalDateTime.now());
        applicationRepository.save(a);

        notifications.sendApplicationRejected(a);
        return mapper.toResponse(a, documentRepository.findByApplicationId(a.getId()));
    }

    private BusinessApplication find(Long id) {
        BusinessApplication a = applicationRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Application not found with ID: " + id));
        if (a.getStatus() == BusinessApplicationStatus.DRAFT) {
            throw new ResourceNotFoundException("Application not found with ID: " + id);
        }
        return a;
    }

    private void requirePending(BusinessApplication a) {
        if (a.getStatus() != BusinessApplicationStatus.EMAIL_VERIFIED
                && a.getStatus() != BusinessApplicationStatus.DOCUMENT_REVIEW_PENDING
                && a.getStatus() != BusinessApplicationStatus.UNDER_DOCUMENT_REVIEW) {
            throw new IllegalArgumentException("Only pending applications can be reviewed");
        }
    }

    private BusinessApplicationStatus parse(String s) {
        try {
            return BusinessApplicationStatus.valueOf(s.trim().toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new IllegalArgumentException("Invalid status");
        }
    }
}
