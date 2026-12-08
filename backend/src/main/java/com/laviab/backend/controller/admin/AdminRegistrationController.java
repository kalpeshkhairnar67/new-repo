package com.laviab.backend.controller.admin;

import com.laviab.backend.dto.response.RegistrationResponse;
import com.laviab.backend.service.admin.AdminRegistrationService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin/competitions/registrations")
public class AdminRegistrationController {

    private final AdminRegistrationService adminRegistrationService;

    public AdminRegistrationController(AdminRegistrationService adminRegistrationService) {
        this.adminRegistrationService = adminRegistrationService;
    }

    @GetMapping
    public ResponseEntity<List<RegistrationResponse>> getAdminRegistrations(
            @RequestParam(required = false) Long competitionId
    ) {
        if (competitionId != null) {
            return ResponseEntity.ok(adminRegistrationService.getByCompetitionId(competitionId));
        }
        return ResponseEntity.ok(adminRegistrationService.getAllRegistrations());
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<RegistrationResponse> updateStatus(
            @PathVariable Long id,
            @RequestBody Map<String, String> body
    ) {
        String status = body.getOrDefault("status", "CONFIRMED");
        return ResponseEntity.ok(adminRegistrationService.updateStatus(id, status));
    }
}


