
package com.laviab.backend.service.customer;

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
public class EventService {

    private static final Set<String> PUBLIC_STATUSES =
            Set.of(
                    "UPCOMING",
                    "OPEN",
                    "CLOSED",
                    "COMPLETED"
            );

    private final EventRepository eventRepository;
    private final EventMapper eventMapper;

    public EventService(
            EventRepository eventRepository,
            EventMapper eventMapper
    ) {
        this.eventRepository = eventRepository;
        this.eventMapper = eventMapper;
    }

    @Transactional(readOnly = true)
    public List<EventResponse> getPublicEvents(String contentType) {
        String type = normalizeContentType(contentType);

        return eventRepository
                .findByContentTypeAndStatusInOrderByStartDateAsc(
                        type,
                        List.copyOf(PUBLIC_STATUSES)
                )
                .stream()
                .map(eventMapper::toResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<EventResponse> getPublicEventsByStatus(
            String contentType,
            String status
    ) {
        String type = normalizeContentType(contentType);
        String normalizedStatus = status.trim().toUpperCase();

        if (!PUBLIC_STATUSES.contains(normalizedStatus)) {
            throw new IllegalArgumentException(
                    "Invalid public event status"
            );
        }

        return eventRepository
                .findByContentTypeAndStatusOrderByStartDateAsc(
                        type,
                        normalizedStatus
                )
                .stream()
                .map(eventMapper::toResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public EventResponse getPublicEventById(
            Long id,
            String contentType
    ) {
        String type = normalizeContentType(contentType);

        Event event = eventRepository.findById(id)
                .filter(item ->
                        item.getContentType().equalsIgnoreCase(type)
                )
                .filter(item ->
                        PUBLIC_STATUSES.contains(
                                item.getStatus().toUpperCase()
                        )
                )
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Published content not found with ID: " + id
                        )
                );

        return eventMapper.toResponse(event);
    }

    private String normalizeContentType(String contentType) {
        String type = contentType == null
                ? "EVENT"
                : contentType.trim().toUpperCase();

        if (!type.equals("EVENT") && !type.equals("AWARENESS")) {
            throw new IllegalArgumentException(
                    "Content type must be EVENT or AWARENESS"
            );
        }

        return type;
    }
}
