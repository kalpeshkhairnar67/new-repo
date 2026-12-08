
package com.laviab.backend.service.chatbot.ingestion;

import com.laviab.backend.dto.response.KnowledgeSyncResponse;
import jakarta.annotation.PreDestroy;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.jdbc.core.JdbcTemplate;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.ObjectMapper;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicReference;

@Component
public class KnowledgeSyncWorker {

    private static final Logger log =
            LoggerFactory.getLogger(KnowledgeSyncWorker.class);

    private final KnowledgeSyncService knowledgeSyncService;
    private final JdbcTemplate jdbcTemplate;
    private final ObjectMapper objectMapper;

    private final ExecutorService executor =
            Executors.newSingleThreadExecutor(task -> {
                Thread thread = new Thread(
                        task,
                        "luviab-knowledge-sync"
                );

                thread.setDaemon(true);
                return thread;
            });

    private final AtomicReference<KnowledgeSyncResponse> currentStatus =
            new AtomicReference<>(
                    new KnowledgeSyncResponse(
                            "IDLE",
                            "Knowledge synchronization has not started.",
                            null,
                            null,
                            0,
                            0,
                            0,
                            0,
                            Map.of(),
                            null
                    )
            );

    public KnowledgeSyncWorker(
            KnowledgeSyncService knowledgeSyncService,
            JdbcTemplate jdbcTemplate,
            ObjectMapper objectMapper
    ) {
        this.knowledgeSyncService = knowledgeSyncService;
        this.jdbcTemplate = jdbcTemplate;
        this.objectMapper = objectMapper;
    }

    /**
     * Starts a full knowledge synchronization.
     *
     * Returns false if another synchronization is already running.
     */
    public synchronized boolean startSync() {

        KnowledgeSyncResponse existingStatus = getStatus();

        if ("RUNNING".equals(existingStatus.status())) {
            log.warn("Knowledge synchronization is already running.");
            return false;
        }

        LocalDateTime startedAt = LocalDateTime.now();

        currentStatus.set(
                new KnowledgeSyncResponse(
                        "RUNNING",
                        "Knowledge synchronization is running.",
                        startedAt,
                        null,
                        0,
                        0,
                        0,
                        0,
                        Map.of(),
                        null
                )
        );

        jdbcTemplate.update(
                "INSERT INTO chatbot_knowledge_sync_jobs " +
                "(status, message, started_at) VALUES (?, ?, ?)",
                "RUNNING", "Knowledge synchronization is running.", startedAt
        );
        Long jobId = jdbcTemplate.queryForObject(
                "SELECT id FROM chatbot_knowledge_sync_jobs ORDER BY id DESC LIMIT 1",
                Long.class
        );

        log.info("Starting LuviaB knowledge synchronization.");

        try {
            executor.submit(() -> executeSync(jobId, startedAt));
            return true;

        } catch (RuntimeException exception) {

            log.error(
                    "Unable to submit knowledge synchronization task.",
                    exception
            );

            String error = getErrorMessage(exception);

            currentStatus.set(
                    new KnowledgeSyncResponse(
                            "FAILED",
                            "Unable to start knowledge synchronization.",
                            startedAt,
                            LocalDateTime.now(),
                            0,
                            0,
                            0,
                            0,
                            Map.of(),
                            error
                    )
            );

            return false;
        }
    }

    /**
     * Executes the synchronization in the background.
     */
    private void executeSync(long jobId, LocalDateTime startedAt) {

        try {

            log.info("==========================================");
            log.info("LUVIAB KNOWLEDGE SYNCHRONIZATION STARTED");
            log.info("==========================================");

            KnowledgeSyncService.SyncResult result =
                    knowledgeSyncService.syncAllKnowledge();

            log.info("==========================================");
            log.info("KNOWLEDGE SYNCHRONIZATION COMPLETED");
            log.info("Total documents: {}", result.totalDocuments());
            log.info("Active documents: {}", result.activeDocuments());
            log.info("Inactive documents: {}", result.inactiveDocuments());
            log.info("Vectors upserted: {}", result.vectorsUpserted());
            log.info("Documents by type: {}", result.documentsByType());
            log.info("==========================================");

            currentStatus.set(
                    new KnowledgeSyncResponse(
                            "COMPLETED",
                            "Knowledge synchronization completed successfully.",
                            startedAt,
                            LocalDateTime.now(),
                            result.totalDocuments(),
                            result.activeDocuments(),
                            result.inactiveDocuments(),
                            result.vectorsUpserted(),
                            result.documentsByType(),
                            null
                    )
            );
            updateJob(jobId, "COMPLETED", "Knowledge synchronization completed successfully.", null,
                    result, LocalDateTime.now());

        } catch (Exception exception) {

            String error = getErrorMessage(exception);

            // Print complete exception and stack trace in Spring Boot console.
            log.error(
                    "==========================================\n" +
                    "LUVIAB KNOWLEDGE SYNCHRONIZATION FAILED\n" +
                    "Error: {}\n" +
                    "==========================================",
                    error,
                    exception
            );

            // Preserve the actual error for the admin dashboard.
            currentStatus.set(
                    new KnowledgeSyncResponse(
                            "FAILED",
                            "Knowledge synchronization failed: " + error,
                            startedAt,
                            LocalDateTime.now(),
                            0,
                            0,
                            0,
                            0,
                            Map.of(),
                            error
                    )
            );
            updateJob(jobId, "FAILED", "Knowledge synchronization failed: " + error, error,
                    null, LocalDateTime.now());
        }
    }

    private String getErrorMessage(Exception exception) {

        String message = exception.getMessage();

        if (message == null || message.isBlank()) {
            return exception.getClass().getSimpleName();
        }

        return exception.getClass().getSimpleName() + ": " + message;
    }

    public KnowledgeSyncResponse getStatus() {
        try {
            return jdbcTemplate.query("SELECT status, message, started_at, completed_at, total_documents, active_documents, inactive_documents, vectors_upserted, documents_by_type, error FROM chatbot_knowledge_sync_jobs ORDER BY id DESC LIMIT 1", rs -> {
                if (!rs.next()) return currentStatus.get();
                Map<String, Integer> byType = Map.of();
                String json = rs.getString("documents_by_type");
                if (json != null && !json.isBlank()) {
                    try {
                        byType = objectMapper.readValue(json, objectMapper.getTypeFactory()
                                .constructMapType(Map.class, String.class, Integer.class));
                    } catch (JacksonException ignored) {
                        log.warn("Invalid sync document type JSON in database");
                    }
                }
                return new KnowledgeSyncResponse(rs.getString("status"), rs.getString("message"),
                        rs.getTimestamp("started_at") == null ? null : rs.getTimestamp("started_at").toLocalDateTime(),
                        rs.getTimestamp("completed_at") == null ? null : rs.getTimestamp("completed_at").toLocalDateTime(),
                        rs.getInt("total_documents"), rs.getInt("active_documents"), rs.getInt("inactive_documents"),
                        rs.getInt("vectors_upserted"), byType, rs.getString("error"));
            });
        } catch (RuntimeException ex) {
            return currentStatus.get();
        }
    }

    private void updateJob(long jobId, String status, String message, String error,
                           KnowledgeSyncService.SyncResult result, LocalDateTime completedAt) {
        try {
            String byType = result == null ? null : objectMapper.writeValueAsString(result.documentsByType());
            jdbcTemplate.update("UPDATE chatbot_knowledge_sync_jobs SET status=?, message=?, error=?, completed_at=?, total_documents=?, active_documents=?, inactive_documents=?, vectors_upserted=?, documents_by_type=? WHERE id=?",
                    status, message, error, completedAt,
                    result == null ? 0 : result.totalDocuments(), result == null ? 0 : result.activeDocuments(),
                    result == null ? 0 : result.inactiveDocuments(), result == null ? 0 : result.vectorsUpserted(), byType, jobId);
        } catch (RuntimeException ex) { log.error("Could not save knowledge sync statistics", ex); }
    }

    @PreDestroy
    public void shutdown() {

        log.info("Shutting down knowledge synchronization worker.");

        executor.shutdown();
    }
}
