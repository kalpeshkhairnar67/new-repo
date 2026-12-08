
package com.laviab.backend.controller.admin;

import com.laviab.backend.dto.request.ServiceRequest;
import com.laviab.backend.dto.response.ServiceResponse;
import com.laviab.backend.service.admin.AdminServiceCatalogueService;
import com.laviab.backend.service.storage.FileStorageService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin/services")
public class AdminServiceController {

    private static final long MAX_IMAGE_SIZE = 5 * 1024 * 1024;

    private final AdminServiceCatalogueService adminService;
    private final FileStorageService fileStorageService;

    public AdminServiceController(
            AdminServiceCatalogueService adminService,
            FileStorageService fileStorageService
    ) {
        this.adminService = adminService;
        this.fileStorageService = fileStorageService;
    }

    @GetMapping
    public ResponseEntity<List<ServiceResponse>> getAll() {
        return ResponseEntity.ok(
                adminService.getAllAdminServices()
        );
    }

    @GetMapping("/{id}")
    public ResponseEntity<ServiceResponse> getById(
            @PathVariable Long id
    ) {
        return ResponseEntity.ok(
                adminService.getAdminServiceById(id)
        );
    }

    @PostMapping
    public ResponseEntity<ServiceResponse> create(
            @Valid @RequestBody ServiceRequest request
    ) {
        ServiceResponse created = adminService.createService(request);

        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PutMapping("/{id}")
    public ResponseEntity<ServiceResponse> update(
            @PathVariable Long id,
            @Valid @RequestBody ServiceRequest request
    ) {
        return ResponseEntity.ok(
                adminService.updateService(id, request)
        );
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Map<String, String>> delete(
            @PathVariable Long id
    ) {
        adminService.deleteService(id);

        return ResponseEntity.ok(
                Map.of("message", "Service deleted successfully")
        );
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<ServiceResponse> updateStatus(
            @PathVariable Long id,
            @RequestBody Map<String, String> body
    ) {
        return ResponseEntity.ok(
                adminService.updateStatus(id, body.get("status"))
        );
    }

    @PostMapping("/images")
    public ResponseEntity<Map<String, String>> uploadImage(
            @RequestParam("file") MultipartFile file
    ) {
        if (file == null || file.isEmpty()
                || file.getSize() > MAX_IMAGE_SIZE) {
            return ResponseEntity.badRequest().body(
                    Map.of("message", "Image must be between 1 byte and 5 MB")
            );
        }

        String extension = switch (
                file.getContentType() == null ? "" : file.getContentType()
        ) {
            case "image/jpeg" -> "jpg";
            case "image/png" -> "png";
            case "image/webp" -> "webp";
            default -> null;
        };

        if (extension == null) {
            return ResponseEntity.badRequest().body(
                    Map.of("message", "Only JPG, PNG or WEBP images are allowed")
            );
        }

        try {
            String path = fileStorageService.store(
                    "services",
                    "service",
                    file.getBytes(),
                    extension
            );

            return ResponseEntity.status(HttpStatus.CREATED).body(
                    Map.of("url", "/uploads/" + path)
            );

        } catch (Exception exception) {
            return ResponseEntity.internalServerError().body(
                    Map.of("message", "Could not store service image")
            );
        }
    }
}