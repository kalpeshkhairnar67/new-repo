
package com.laviab.backend.service.admin;

import com.laviab.backend.dto.request.EventRequest;
import com.laviab.backend.dto.response.EventResponse;
import com.laviab.backend.entity.Event;
import com.laviab.backend.exception.ResourceNotFoundException;
import com.laviab.backend.mapper.EventMapper;
import com.laviab.backend.repository.EventRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Service
public class AdminEventService {

    private static final Set<String> CONTENT_TYPES =
            Set.of("EVENT", "AWARENESS");

    private static final Set<String> STATUSES =
            Set.of(
                    "DRAFT",
                    "UPCOMING",
                    "OPEN",
                    "CLOSED",
                    "COMPLETED",
                    "CANCELLED"
            );

    private static final Set<String> MODES =
            Set.of("OFFLINE", "ONLINE");

    private final EventRepository eventRepository;
    private final EventMapper eventMapper;

    public AdminEventService(
            EventRepository eventRepository,
            EventMapper eventMapper
    ) {
        this.eventRepository = eventRepository;
        this.eventMapper = eventMapper;
    }

    @Transactional(readOnly = true)
    public List<EventResponse> getAllAdminEvents() {
        return eventRepository.findAllByOrderByStartDateAsc()
                .stream()
                .map(eventMapper::toResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<EventResponse> getAdminEventsByType(String contentType) {
        String type = normalize(contentType);

        validateContentType(type);

        return eventRepository
                .findByContentTypeOrderByStartDateAsc(type)
                .stream()
                .map(eventMapper::toResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public org.springframework.data.domain.Page<EventResponse> getAdminEventsByTypePaged(
            String contentType,
            String status,
            String q,
            int page,
            int size
    ) {
        String type = normalize(contentType);
        validateContentType(type);

        String normalizedStatus = (status == null || status.isBlank() || "ALL".equalsIgnoreCase(status.trim()))
                ? null : status.trim().toUpperCase();
        String query = (q == null || q.isBlank()) ? null : q.trim();
        int safePage = Math.max(0, page);
        int safeSize = Math.min(Math.max(1, size), 100);

        return eventRepository
                .searchAdminEvents(
                        type,
                        normalizedStatus,
                        query,
                        org.springframework.data.domain.PageRequest.of(safePage, safeSize)
                )
                .map(eventMapper::toResponse);
    }

    @Transactional
    public EventResponse createEvent(EventRequest request) {
        validateRequest(request);

        Event event = eventMapper.toEntity(request);
        Event saved = eventRepository.save(event);

        return eventMapper.toResponse(saved);
    }

    @Transactional
    public EventResponse updateEvent(Long id, EventRequest request) {
        validateRequest(request);

        Event event = eventRepository.findById(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Event not found with ID: " + id
                        )
                );

        eventMapper.updateEntityFromRequest(event, request);

        Event updated = eventRepository.save(event);

        return eventMapper.toResponse(updated);
    }

    @Transactional
    public void deleteEvent(Long id) {
        if (!eventRepository.existsById(id)) {
            throw new ResourceNotFoundException(
                    "Event not found with ID: " + id
            );
        }

        eventRepository.deleteById(id);
    }

    @Transactional
    public EventResponse updateStatus(Long id, String status) {
        String normalizedStatus = normalize(status);

        if (!STATUSES.contains(normalizedStatus)) {
            throw new IllegalArgumentException(
                    "Invalid event status: " + status
            );
        }

        Event event = eventRepository.findById(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Event not found with ID: " + id
                        )
                );

        event.setStatus(normalizedStatus);

        return eventMapper.toResponse(
                eventRepository.save(event)
        );
    }

    private void validateRequest(EventRequest request) {
        if (request == null) {
            throw new IllegalArgumentException(
                    "Event request cannot be empty"
            );
        }

        String contentType = normalize(request.getContentType());
        String status = normalize(request.getStatus());
        String mode = normalize(request.getMode());

        validateContentType(contentType);

        if (!STATUSES.contains(status)) {
            throw new IllegalArgumentException(
                    "Invalid event status: " + request.getStatus()
            );
        }

        if (!MODES.contains(mode)) {
            throw new IllegalArgumentException(
                    "Event mode must be OFFLINE or ONLINE"
            );
        }

        if (request.getStartDate() == null) {
            throw new IllegalArgumentException(
                    "Start date is required"
            );
        }

        if (request.getEndDate() != null
                && request.getEndDate().isBefore(request.getStartDate())) {
            throw new IllegalArgumentException(
                    "End date cannot be before start date"
            );
        }
    }

    private void validateContentType(String contentType) {
        if (!CONTENT_TYPES.contains(contentType)) {
            throw new IllegalArgumentException(
                    "Content type must be EVENT or AWARENESS"
            );
        }
    }

    private String normalize(String value) {
        return value == null ? "" : value.trim().toUpperCase();
    }

@Transactional(readOnly = true)
public EventResponse getAdminEventById(Long id, String contentType) {
    String type = normalize(contentType);
    validateContentType(type);

    Event event = eventRepository.findById(id)
            .filter(item -> type.equalsIgnoreCase(item.getContentType()))
            .orElseThrow(() ->
                    new ResourceNotFoundException(
                            "Content not found with ID: " + id
                    )
            );

    return eventMapper.toResponse(event);
}
}
