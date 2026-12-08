package com.laviab.backend.service.customer;

import com.laviab.backend.dto.request.CompetitionRegistrationRequest;
import com.laviab.backend.dto.response.RegistrationResponse;
import com.laviab.backend.entity.Competition;
import com.laviab.backend.entity.CompetitionRegistration;
import com.laviab.backend.entity.User;
import com.laviab.backend.exception.ResourceNotFoundException;
import com.laviab.backend.mapper.RegistrationMapper;
import com.laviab.backend.repository.CompetitionRegistrationRepository;
import com.laviab.backend.repository.CompetitionRepository;
import com.laviab.backend.repository.UserRepository;
import com.laviab.backend.service.notification.NotificationStoreService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.UUID;
import java.util.Locale;

@Service
public class CompetitionRegistrationService {

    private final CompetitionRegistrationRepository registrationRepository;
    private final CompetitionRepository competitionRepository;
    private final UserRepository userRepository;
    private final RegistrationMapper registrationMapper;
    private final NotificationStoreService notificationStore;
    private final RegistrationPaymentService paymentService;

    public CompetitionRegistrationService(
            CompetitionRegistrationRepository registrationRepository,
            CompetitionRepository competitionRepository,
            UserRepository userRepository,
            RegistrationMapper registrationMapper,
            NotificationStoreService notificationStore,
            RegistrationPaymentService paymentService
    ) {
        this.registrationRepository = registrationRepository;
        this.competitionRepository = competitionRepository;
        this.userRepository = userRepository;
        this.registrationMapper = registrationMapper;
        this.notificationStore = notificationStore;
        this.paymentService = paymentService;
    }

    @Transactional
    public RegistrationResponse register(CompetitionRegistrationRequest request, String authenticatedEmail) {
        Competition comp = competitionRepository.findById(request.getCompetitionId())
                .orElseThrow(() -> new ResourceNotFoundException("Competition not found with ID: " + request.getCompetitionId()));

        User user = null;
        if (authenticatedEmail != null && !authenticatedEmail.isBlank()) {
            String normalizedEmail = authenticatedEmail.trim().toLowerCase(Locale.ROOT);
            user = userRepository.findByEmail(normalizedEmail)
                    .orElseThrow(() -> new ResourceNotFoundException(
                            "Authenticated account could not be found"
                    ));
            if (registrationRepository.existsByUser_IdAndCompetition_IdAndStatusIn(
                    user.getId(), comp.getId(), List.of("CONFIRMED", "REGISTERED", "APPROVED"))) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "You have already registered for this competition"
                );
            }
        }

        String regNo = "LV-" + UUID.randomUUID().toString().substring(0, 6).toUpperCase();

        CompetitionRegistration reg = registrationMapper.toEntity(
                request,
                comp,
                user,
                regNo,
                comp.getFee()
        );

        CompetitionRegistration saved = registrationRepository.save(reg);
        paymentService.prepare(saved, request.getPaymentMethod(), request.getWalletAmount());
        saved = registrationRepository.save(saved);
        notificationStore.create("REGISTRATION", "New registration",
                request.getApplicantName() + " registered for " + comp.getName(),
                "/admin/registrations", saved.getRegistrationNo());
        RegistrationResponse res = registrationMapper.toResponse(saved);
        res.setRazorpayKeyId(paymentService.getRazorpayKeyId());
        return res;
    }

    @Transactional(readOnly = true)
    public List<RegistrationResponse> getMyRegistrations(String authenticatedEmail) {
        if (authenticatedEmail == null || authenticatedEmail.isBlank()) {
            return List.of();
        }
        String normalizedEmail = authenticatedEmail.trim().toLowerCase(Locale.ROOT);
        User user = userRepository.findByEmail(normalizedEmail).orElse(null);

        List<CompetitionRegistration> list;
        if (user != null) {
            list = registrationRepository.findByUserIdOrderByRegisteredAtDesc(user.getId());
            if (list.isEmpty()) {
                list = registrationRepository.findByEmailOrderByRegisteredAtDesc(normalizedEmail);
            }
        } else {
            list = registrationRepository.findByEmailOrderByRegisteredAtDesc(normalizedEmail);
        }

        return list.stream().map(registrationMapper::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public RegistrationResponse getByRegistrationNo(String regNo) {
        CompetitionRegistration reg = registrationRepository.findByRegistrationNo(regNo)
                .orElseThrow(() -> new ResourceNotFoundException("Registration not found with number: " + regNo));
        return registrationMapper.toResponse(reg);
    }
}

