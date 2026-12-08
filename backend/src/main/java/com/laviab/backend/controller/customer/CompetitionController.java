package com.laviab.backend.controller.customer;

import com.laviab.backend.dto.response.CompetitionResponse;
import com.laviab.backend.service.customer.CompetitionService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/competitions")
public class CompetitionController {

    private final CompetitionService competitionService;

    public CompetitionController(CompetitionService competitionService) {
        this.competitionService = competitionService;
    }

    @GetMapping
    public ResponseEntity<List<CompetitionResponse>> getCompetitions(
            @RequestParam(required = false) String status
    ) {
        if ("UPCOMING".equalsIgnoreCase(status)) {
            return ResponseEntity.ok(competitionService.getUpcomingCompetitions());
        }
        return ResponseEntity.ok(competitionService.getAllCompetitions());
    }

    @GetMapping("/{id}")
    public ResponseEntity<CompetitionResponse> getCompetitionById(@PathVariable Long id) {
        return ResponseEntity.ok(competitionService.getCompetitionById(id));
    }
}


