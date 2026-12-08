package com.laviab.backend.service.admin;

import com.laviab.backend.dto.response.RegistrationResponse;
import com.laviab.backend.entity.CompetitionRegistration;
import com.laviab.backend.exception.ResourceNotFoundException;
import com.laviab.backend.mapper.RegistrationMapper;
import com.laviab.backend.repository.CompetitionRegistrationRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
public class AdminRegistrationService {

    private final CompetitionRegistrationRepository registrationRepository;
    private final RegistrationMapper registrationMapper;

    public AdminRegistrationService(
            CompetitionRegistrationRepository registrationRepository,
            RegistrationMapper registrationMapper
    ) {
        this.registrationRepository = registrationRepository;
        this.registrationMapper = registrationMapper;
    }

    @Transactional(readOnly = true)
    public List<RegistrationResponse> getAllRegistrations() {
        return registrationRepository.findAllByOrderByRegisteredAtDesc()
                .stream()
                .map(registrationMapper::toResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<RegistrationResponse> getByCompetitionId(Long compId) {
        return registrationRepository.findByCompetitionId(compId)
                .stream()
                .map(registrationMapper::toResponse)
                .collect(Collectors.toList());
    }

    @Transactional
    public RegistrationResponse updateStatus(Long id, String status) {
        CompetitionRegistration reg = registrationRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Registration not found with ID: " + id));

        reg.setStatus(status.trim().toUpperCase());
        CompetitionRegistration updated = registrationRepository.save(reg);
        return registrationMapper.toResponse(updated);
    }
}

