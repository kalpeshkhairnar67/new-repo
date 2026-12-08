package com.laviab.backend.controller.admin;

import com.laviab.backend.dto.request.CompetitionRequest;
import com.laviab.backend.dto.response.CompetitionResponse;
import com.laviab.backend.service.admin.AdminCompetitionService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import com.laviab.backend.service.storage.FileStorageService;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/admin/competitions")
public class AdminCompetitionController {

    private final AdminCompetitionService adminCompetitionService;
    private final FileStorageService fileStorageService;

    public AdminCompetitionController(AdminCompetitionService adminCompetitionService, FileStorageService fileStorageService) {
        this.adminCompetitionService = adminCompetitionService;
        this.fileStorageService = fileStorageService;
    }

    @PostMapping("/images")
    public ResponseEntity<Map<String, String>> uploadImage(@RequestParam("file") MultipartFile file) {
        if (file.isEmpty() || file.getSize() > 5 * 1024 * 1024) {
            return ResponseEntity.badRequest().body(Map.of("message", "Image must be between 1 byte and 5 MB"));
        }
        String contentType = file.getContentType();
        String extension = switch (contentType == null ? "" : contentType) {
            case "image/jpeg" -> "jpg";
            case "image/png" -> "png";
            case "image/webp" -> "webp";
            default -> null;
        };
        if (extension == null) return ResponseEntity.badRequest().body(Map.of("message", "Only JPG, PNG or WEBP images are allowed"));
        try {
            String path = fileStorageService.store(
        "competitions",
        "competition",
        file.getBytes(),
        extension
);
            return ResponseEntity.status(HttpStatus.CREATED).body(Map.of("url", "/uploads/" + path));
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body(Map.of("message", "Could not store competition image"));
        }
    }

    @GetMapping
    public ResponseEntity<List<CompetitionResponse>> getAllCompetitions() {
        return ResponseEntity.ok(adminCompetitionService.getAllAdminCompetitions());
    }

    @GetMapping("/paged")
    public ResponseEntity<org.springframework.data.domain.Page<CompetitionResponse>> getCompetitionsPaged(
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String q,
            org.springframework.data.domain.Pageable pageable
    ) {
        return ResponseEntity.ok(
                adminCompetitionService.getAllAdminCompetitionsPaged(
                        status,
                        q,
                        pageable.getPageNumber(),
                        pageable.getPageSize()
                )
        );
    }

    @PostMapping
    public ResponseEntity<CompetitionResponse> createCompetition(
            @Valid @RequestBody CompetitionRequest request
    ) {
        CompetitionResponse created = adminCompetitionService.createCompetition(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PutMapping("/{id}")
    public ResponseEntity<CompetitionResponse> updateCompetition(
            @PathVariable Long id,
            @Valid @RequestBody CompetitionRequest request
    ) {
        CompetitionResponse updated = adminCompetitionService.updateCompetition(id, request);
        return ResponseEntity.ok(updated);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Map<String, String>> deleteCompetition(@PathVariable Long id) {
        adminCompetitionService.deleteCompetition(id);
        return ResponseEntity.ok(Map.of("message", "Competition deleted successfully"));
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<CompetitionResponse> updateStatus(
            @PathVariable Long id,
            @RequestBody Map<String, String> body
    ) {
        String status = body.getOrDefault("status", "UPCOMING");
        CompetitionResponse updated = adminCompetitionService.updateStatus(id, status);
        return ResponseEntity.ok(updated);
    }
}


