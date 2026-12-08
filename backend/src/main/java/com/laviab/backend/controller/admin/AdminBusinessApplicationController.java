package com.laviab.backend.controller.admin;

import com.laviab.backend.dto.request.RejectApplicationRequest;
import com.laviab.backend.dto.response.BusinessApplicationResponse;
import com.laviab.backend.entity.BusinessDocument;
import com.laviab.backend.service.admin.AdminBusinessApplicationService;
import jakarta.validation.Valid;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.nio.charset.StandardCharsets;
import java.util.List;

/** Secured by SecurityConfig: /api/admin/** needs ADMIN or SUPER_ADMIN. */
@RestController
@RequestMapping("/api/admin/business-applications")
public class AdminBusinessApplicationController {

    private final AdminBusinessApplicationService service;

    public AdminBusinessApplicationController(AdminBusinessApplicationService service) {
        this.service = service;
    }

    @GetMapping
    public ResponseEntity<List<BusinessApplicationResponse>> list(
            @RequestParam(required = false) String status
    ) {
        return ResponseEntity.ok(service.list(status));
    }

    @GetMapping("/paged")
    public ResponseEntity<org.springframework.data.domain.Page<BusinessApplicationResponse>> listPaged(
            @RequestParam(required = false) String status,
            org.springframework.data.domain.Pageable pageable
    ) {
        return ResponseEntity.ok(
                service.listPaged(status, pageable.getPageNumber(), pageable.getPageSize())
        );
    }

    @GetMapping("/{id}")
    public ResponseEntity<BusinessApplicationResponse> get(@PathVariable Long id) {
        return ResponseEntity.ok(service.get(id));
    }

    @GetMapping("/{id}/documents/{docId}")
    public ResponseEntity<Resource> document(@PathVariable Long id, @PathVariable Long docId) {
        BusinessDocument d = service.getDocument(id, docId);
        Resource file = new FileSystemResource(service.documentPath(d));
        if (!file.exists()) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(d.getContentType()))
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.inline().filename(d.getOriginalName(), StandardCharsets.UTF_8).build().toString())
                .header("X-Content-Type-Options", "nosniff")
                .body(file);
    }

    @PostMapping("/{id}/approve")
    public ResponseEntity<BusinessApplicationResponse> approve(@PathVariable Long id, Authentication auth) {
        return ResponseEntity.ok(service.approve(id, auth.getName()));
    }

    @PostMapping("/{id}/reject")
    public ResponseEntity<BusinessApplicationResponse> reject(
            @PathVariable Long id,
            @Valid @RequestBody RejectApplicationRequest request,
            Authentication auth
    ) {
        return ResponseEntity.ok(service.reject(id, request.getReason(), auth.getName()));
    }
}
