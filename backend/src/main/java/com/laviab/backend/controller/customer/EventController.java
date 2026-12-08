
package com.laviab.backend.controller.customer;

import com.laviab.backend.dto.response.EventResponse;
import com.laviab.backend.service.customer.EventService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping({
        "/api/events",
        "/api/awareness"
})
public class EventController {

    private final EventService eventService;

    public EventController(EventService eventService) {
        this.eventService = eventService;
    }

    @GetMapping
    public ResponseEntity<List<EventResponse>> getAll(
            @RequestParam(required = false) String status,
            HttpServletRequest request
    ) {
        String contentType = getContentTypeFromPath(request);

        if (status != null && !status.isBlank()) {
            return ResponseEntity.ok(
                    eventService.getPublicEventsByStatus(
                            contentType,
                            status
                    )
            );
        }

        return ResponseEntity.ok(
                eventService.getPublicEvents(contentType)
        );
    }

    @GetMapping("/{id}")
    public ResponseEntity<EventResponse> getById(
            @PathVariable Long id,
            HttpServletRequest request
    ) {
        String contentType = getContentTypeFromPath(request);

        return ResponseEntity.ok(
                eventService.getPublicEventById(id, contentType)
        );
    }

    private String getContentTypeFromPath(HttpServletRequest request) {
        return request.getRequestURI().contains("/awareness")
                ? "AWARENESS"
                : "EVENT";
    }
}