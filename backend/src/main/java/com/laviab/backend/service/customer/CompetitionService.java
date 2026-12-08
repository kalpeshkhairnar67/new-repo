package com.laviab.backend.service.customer;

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
public class CompetitionService {

    private final CompetitionRepository competitionRepository;
    private final CompetitionMapper competitionMapper;

    public CompetitionService(
            CompetitionRepository competitionRepository,
            CompetitionMapper competitionMapper
    ) {
        this.competitionRepository = competitionRepository;
        this.competitionMapper = competitionMapper;
    }

    @Transactional(readOnly = true)
    public List<CompetitionResponse> getAllCompetitions() {
        return competitionRepository.findAllByOrderByEventDateAsc()
                .stream()
                .map(competitionMapper::toResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<CompetitionResponse> getUpcomingCompetitions() {
        return competitionRepository.findByStatusOrderByEventDateAsc("UPCOMING")
                .stream()
                .map(competitionMapper::toResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public CompetitionResponse getCompetitionById(Long id) {
        Competition competition = competitionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Competition not found with ID: " + id));
        return competitionMapper.toResponse(competition);
    }
}

