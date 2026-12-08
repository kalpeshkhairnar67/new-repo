package com.laviab.backend.service.admin;

import com.laviab.backend.dto.request.CompetitionRequest;
import com.laviab.backend.dto.response.CompetitionResponse;
import com.laviab.backend.entity.Competition;
import com.laviab.backend.exception.ResourceNotFoundException;
import com.laviab.backend.mapper.CompetitionMapper;
import com.laviab.backend.repository.CompetitionRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
public class AdminCompetitionService {

    private final CompetitionRepository competitionRepository;
    private final CompetitionMapper competitionMapper;

    public AdminCompetitionService(
            CompetitionRepository competitionRepository,
            CompetitionMapper competitionMapper
    ) {
        this.competitionRepository = competitionRepository;
        this.competitionMapper = competitionMapper;
    }

    @Transactional(readOnly = true)
    public List<CompetitionResponse> getAllAdminCompetitions() {
        return competitionRepository.findAllByOrderByIdDesc()
                .stream()
                .map(competitionMapper::toResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public org.springframework.data.domain.Page<CompetitionResponse> getAllAdminCompetitionsPaged(
            String status,
            String q,
            int page,
            int size
    ) {
        String normalizedStatus = (status == null || status.isBlank() || "ALL".equalsIgnoreCase(status.trim()))
                ? null : status.trim().toUpperCase();
        String query = (q == null || q.isBlank()) ? null : q.trim();
        int safePage = Math.max(0, page);
        int safeSize = Math.min(Math.max(1, size), 100);
        return competitionRepository
                .searchAdminCompetitions(
                        normalizedStatus,
                        query,
                        org.springframework.data.domain.PageRequest.of(safePage, safeSize)
                )
                .map(competitionMapper::toResponse);
    }

    @Transactional
    public CompetitionResponse createCompetition(CompetitionRequest request) {
        Competition competition = competitionMapper.toEntity(request);
        Competition saved = competitionRepository.save(competition);
        return competitionMapper.toResponse(saved);
    }

    @Transactional
    public CompetitionResponse updateCompetition(Long id, CompetitionRequest request) {
        Competition competition = competitionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Competition not found with ID: " + id));

        competitionMapper.updateEntityFromRequest(competition, request);
        Competition updated = competitionRepository.save(competition);
        return competitionMapper.toResponse(updated);
    }

    @Transactional
    public void deleteCompetition(Long id) {
        if (!competitionRepository.existsById(id)) {
            throw new ResourceNotFoundException("Competition not found with ID: " + id);
        }
        competitionRepository.deleteById(id);
    }

    @Transactional
    public CompetitionResponse updateStatus(Long id, String status) {
        Competition competition = competitionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Competition not found with ID: " + id));

        competition.setStatus(status.trim().toUpperCase());
        Competition updated = competitionRepository.save(competition);
        return competitionMapper.toResponse(updated);
    }
}

