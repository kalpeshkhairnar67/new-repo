
package com.laviab.backend.mapper;

import com.laviab.backend.dto.request.EventRequest;
import com.laviab.backend.dto.response.EventResponse;
import com.laviab.backend.entity.Event;
import org.springframework.stereotype.Component;

@Component
public class EventMapper {

    public EventResponse toResponse(Event event) {
        if (event == null) {
            return null;
        }

        EventResponse response = new EventResponse();

        response.setId(event.getId());
        response.setContentType(event.getContentType());
        response.setTitle(event.getTitle());
        response.setCategory(event.getCategory());
        response.setTag(event.getTag());
        response.setShortDescription(event.getShortDescription());
        response.setDescription(event.getDescription());
        response.setObjectives(event.getObjectives());
        response.setHighlights(event.getHighlights());
        response.setStartDate(event.getStartDate());
        response.setEndDate(event.getEndDate());
        response.setStartTime(event.getStartTime());
        response.setEndTime(event.getEndTime());
        response.setVenue(event.getVenue());
        response.setAddress(event.getAddress());
        response.setCity(event.getCity());
        response.setMode(event.getMode());
        response.setFee(event.getFee());
        response.setMaxParticipants(event.getMaxParticipants());
        response.setEligibility(event.getEligibility());
        response.setBenefits(event.getBenefits());
        response.setOrganizerName(event.getOrganizerName());
        response.setOrganizerEmail(event.getOrganizerEmail());
        response.setOrganizerPhone(event.getOrganizerPhone());
        response.setVolunteerRequirements(event.getVolunteerRequirements());
        response.setTargetAudience(event.getTargetAudience());
        response.setImageUrl(event.getImageUrl());
        response.setBrochureUrl(event.getBrochureUrl());
        response.setStatus(event.getStatus());
        response.setCreatedAt(event.getCreatedAt());
        response.setUpdatedAt(event.getUpdatedAt());

        return response;
    }

    public Event toEntity(EventRequest request) {
        if (request == null) {
            return null;
        }

        Event event = new Event();
        updateEntityFromRequest(event, request);
        return event;
    }

    public void updateEntityFromRequest(Event event, EventRequest request) {
        event.setContentType(normalize(request.getContentType()));
        event.setTitle(trim(request.getTitle()));
        event.setCategory(trim(request.getCategory()));
        event.setTag(trim(request.getTag()));
        event.setShortDescription(trim(request.getShortDescription()));

        event.setDescription(trimToNull(request.getDescription()));
        event.setObjectives(trimToNull(request.getObjectives()));
        event.setHighlights(trimToNull(request.getHighlights()));

        event.setStartDate(request.getStartDate());
        event.setEndDate(request.getEndDate());
        event.setStartTime(trimToNull(request.getStartTime()));
        event.setEndTime(trimToNull(request.getEndTime()));

        event.setVenue(trimToNull(request.getVenue()));
        event.setAddress(trimToNull(request.getAddress()));
        event.setCity(trimToNull(request.getCity()));

        event.setMode(normalize(request.getMode()));
        event.setFee(request.getFee());
        event.setMaxParticipants(request.getMaxParticipants());

        event.setEligibility(trimToNull(request.getEligibility()));
        event.setBenefits(trimToNull(request.getBenefits()));

        event.setOrganizerName(trimToNull(request.getOrganizerName()));
        event.setOrganizerEmail(trimToNull(request.getOrganizerEmail()));
        event.setOrganizerPhone(trimToNull(request.getOrganizerPhone()));

        event.setVolunteerRequirements(
                trimToNull(request.getVolunteerRequirements())
        );
        event.setTargetAudience(trimToNull(request.getTargetAudience()));

        event.setImageUrl(trimToNull(request.getImageUrl()));
        event.setBrochureUrl(trimToNull(request.getBrochureUrl()));

        event.setStatus(normalize(request.getStatus()));
    }

    private String trim(String value) {
        return value == null ? null : value.trim();
    }

    private String trimToNull(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.trim();
    }

    private String normalize(String value) {
        return value == null ? null : value.trim().toUpperCase();
    }
}