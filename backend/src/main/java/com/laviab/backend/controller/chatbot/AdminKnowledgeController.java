
package com.laviab.backend.controller.chatbot;

import com.laviab.backend.dto.response.KnowledgeSyncResponse;
import com.laviab.backend.service.chatbot.ingestion.KnowledgeSyncWorker;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin/chatbot/knowledge")
@CrossOrigin
@PreAuthorize("hasAnyRole('ADMIN', 'SUPER_ADMIN')")
public class AdminKnowledgeController {

    private final KnowledgeSyncWorker knowledgeSyncWorker;

    public AdminKnowledgeController(
            KnowledgeSyncWorker knowledgeSyncWorker
    ) {
        this.knowledgeSyncWorker = knowledgeSyncWorker;
    }

    /**
     * Starts a full knowledge-base synchronization.
     */
    @PostMapping("/sync")
    public ResponseEntity<KnowledgeSyncResponse> startSync() {

        boolean started = knowledgeSyncWorker.startSync();

        KnowledgeSyncResponse response =
                knowledgeSyncWorker.getStatus();

        if (!started) {
            return ResponseEntity
                    .status(HttpStatus.CONFLICT)
                    .body(response);
        }

        return ResponseEntity
                .accepted()
                .body(response);
    }

    /**
     * Returns the latest synchronization status.
     */
    @GetMapping("/sync/status")
    public ResponseEntity<KnowledgeSyncResponse> getSyncStatus() {

        return ResponseEntity.ok(
                knowledgeSyncWorker.getStatus()
        );
    }
}
