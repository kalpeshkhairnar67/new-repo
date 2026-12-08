
package com.laviab.backend.controller.admin;

import com.laviab.backend.service.support.AttachmentService;
import com.laviab.backend.service.support.ConversationService;
import com.laviab.backend.service.support.SupportStorageService;

import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.Map;

@RestController
@RequestMapping("/api/admin/support")
@PreAuthorize("hasAnyRole('ADMIN', 'SUPER_ADMIN', 'SUPPORT_AGENT')")
public class AdminAttachmentController {

    private final ConversationService conversationService;
    private final AttachmentService attachmentService;
    private final SupportStorageService storageService;

    public AdminAttachmentController(
            ConversationService conversationService,
            AttachmentService attachmentService,
            SupportStorageService storageService) {

        this.conversationService = conversationService;
        this.attachmentService = attachmentService;
        this.storageService = storageService;
    }

    @PostMapping(
            value = "/conversations/{conversationId}/attachments",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE
    )
    public Map<String, Object> upload(
            Authentication authentication,
            @PathVariable long conversationId,
            @RequestPart("file") MultipartFile file) {

        long agentId = conversationService.userId(authentication.getName());

        SupportStorageService.StoredFile stored =
                storageService.store(file, attachmentService.folder(conversationId));

        try {
            return attachmentService.register(
                    conversationId,
                    agentId,
                    true,
                    file.getOriginalFilename(),
                    stored.key(),
                    stored.contentType(),
                    stored.size()
            );

        } catch (RuntimeException ex) {
            storageService.delete(stored.key());
            throw ex;
        }
    }

    @GetMapping("/attachments/{attachmentId}")
    public ResponseEntity<Resource> download(
            @PathVariable long attachmentId) {

        Map<String, Object> attachment =
                attachmentService.get(attachmentId);

        String storageKey =
                String.valueOf(attachment.get("storage_key"));

        String contentType =
                String.valueOf(attachment.get("content_type"));

        String filename =
                String.valueOf(attachment.get("original_filename"))
                        .replaceAll("[\\r\\n\"]", "_");

        Resource resource = storageService.load(storageKey);

        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(contentType))
                .header(
                        HttpHeaders.CONTENT_DISPOSITION,
                        "attachment; filename=\"" + filename + "\""
                )
                .header("X-Content-Type-Options", "nosniff")
                .body(resource);
    }
}
