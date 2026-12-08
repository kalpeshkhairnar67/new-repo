
package com.laviab.backend.controller.admin;

import com.laviab.backend.dto.request.EventRequest;
import com.laviab.backend.dto.response.EventResponse;
import com.laviab.backend.service.admin.AdminEventService;
import com.laviab.backend.service.storage.FileStorageService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping({
        "/api/admin/events",
        "/api/admin/awareness"
})
public class AdminEventController {

    private static final long MAX_IMAGE_SIZE = 5 * 1024 * 1024;
    private static final long MAX_DOCUMENT_SIZE = 10 * 1024 * 1024;

    private final AdminEventService adminEventService;
    private final FileStorageService fileStorageService;

    public AdminEventController(
            AdminEventService adminEventService,
            FileStorageService fileStorageService
    ) {
        this.adminEventService = adminEventService;
        this.fileStorageService = fileStorageService;
    }

    @GetMapping
    public ResponseEntity<List<EventResponse>> getAll(
            HttpServletRequest request
    ) {
        String contentType = getContentTypeFromPath(request);

        return ResponseEntity.ok(
                adminEventService.getAdminEventsByType(contentType)
        );
    }

    @GetMapping("/paged")
    public ResponseEntity<org.springframework.data.domain.Page<EventResponse>> getAllPaged(
            HttpServletRequest request,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String q,
            org.springframework.data.domain.Pageable pageable
    ) {
        String contentType = getContentTypeFromPath(request);

        return ResponseEntity.ok(
                adminEventService.getAdminEventsByTypePaged(
                        contentType,
                        status,
                        q,
                        pageable.getPageNumber(),
                        pageable.getPageSize()
                )
        );
    }

    @GetMapping("/{id}")
    public ResponseEntity<EventResponse> getById(
            @PathVariable Long id,
            HttpServletRequest request
    ) {
        String contentType = getContentTypeFromPath(request);

        // Admin detail retrieval is handled by the admin service.
        return ResponseEntity.ok(
                adminEventService.getAdminEventById(id, contentType)
        );
    }

    @PostMapping
    public ResponseEntity<EventResponse> create(
            @Valid @RequestBody EventRequest request,
            HttpServletRequest httpRequest
    ) {
        String pathType = getContentTypeFromPath(httpRequest);

        if (!pathType.equalsIgnoreCase(request.getContentType())) {
            return ResponseEntity.badRequest().build();
        }

        EventResponse created = adminEventService.createEvent(request);

        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PutMapping("/{id}")
    public ResponseEntity<EventResponse> update(
            @PathVariable Long id,
            @Valid @RequestBody EventRequest request,
            HttpServletRequest httpRequest
    ) {
        String pathType = getContentTypeFromPath(httpRequest);

        if (!pathType.equalsIgnoreCase(request.getContentType())) {
            return ResponseEntity.badRequest().build();
        }

        return ResponseEntity.ok(
                adminEventService.updateEvent(id, request)
        );
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Map<String, String>> delete(
            @PathVariable Long id
    ) {
        adminEventService.deleteEvent(id);

        return ResponseEntity.ok(
                Map.of("message", "Content deleted successfully")
        );
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<EventResponse> updateStatus(
            @PathVariable Long id,
            @RequestBody Map<String, String> body
    ) {
        String status = body.get("status");

        return ResponseEntity.ok(
                adminEventService.updateStatus(id, status)
        );
    }

    @PostMapping("/images")
    public ResponseEntity<Map<String, String>> uploadImage(
            @RequestParam("file") MultipartFile file,
            HttpServletRequest request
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
            String contentType = getContentTypeFromPath(request);
            String folder = contentType.equals("AWARENESS")
                    ? "awareness"
                    : "events";

            String path = fileStorageService.store(
                    folder,
                    contentType.toLowerCase() + "_image",
                    file.getBytes(),
                    extension
            );

            return ResponseEntity.status(HttpStatus.CREATED).body(
                    Map.of("url", "/uploads/" + path)
            );

        } catch (Exception exception) {
            return ResponseEntity.internalServerError().body(
                    Map.of("message", "Could not store image")
            );
        }
    }

    @PostMapping("/documents")
    public ResponseEntity<Map<String, String>> uploadDocument(
            @RequestParam("file") MultipartFile file,
            HttpServletRequest request
    ) {
        if (file == null || file.isEmpty()
                || file.getSize() > MAX_DOCUMENT_SIZE) {
            return ResponseEntity.badRequest().body(
                    Map.of("message", "Document must be between 1 byte and 10 MB")
            );
        }

        String extension = switch (
                file.getContentType() == null ? "" : file.getContentType()
        ) {
            case "application/pdf" -> "pdf";
            default -> null;
        };

        if (extension == null) {
            return ResponseEntity.badRequest().body(
                    Map.of("message", "Only PDF documents are allowed")
            );
        }

        try {
            String contentType = getContentTypeFromPath(request);
            String folder = contentType.equals("AWARENESS")
                    ? "awareness"
                    : "events";

            String path = fileStorageService.store(
                    folder,
                    contentType.toLowerCase() + "_document",
                    file.getBytes(),
                    extension
            );

            return ResponseEntity.status(HttpStatus.CREATED).body(
                    Map.of("url", "/uploads/" + path)
            );

        } catch (Exception exception) {
            return ResponseEntity.internalServerError().body(
                    Map.of("message", "Could not store document")
            );
        }
    }

    private String getContentTypeFromPath(HttpServletRequest request) {
        return request.getRequestURI().contains("/awareness")
                ? "AWARENESS"
                : "EVENT";
    }
}