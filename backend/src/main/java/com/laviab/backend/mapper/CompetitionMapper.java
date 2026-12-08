package com.laviab.backend.mapper;

import com.laviab.backend.dto.request.CompetitionRequest;
import com.laviab.backend.dto.response.CompetitionResponse;
import com.laviab.backend.entity.Competition;
import org.springframework.stereotype.Component;

import java.time.format.DateTimeFormatter;
import java.util.Locale;

@Component
public class CompetitionMapper {

    private static final DateTimeFormatter DATE_FORMATTER = DateTimeFormatter.ofPattern("d MMM yyyy", Locale.ENGLISH);

    public CompetitionResponse toResponse(Competition comp) {
        if (comp == null) {
            return null;
        }

        CompetitionResponse res = new CompetitionResponse();
        res.setId(comp.getId());
        res.setName(comp.getName());
        res.setType(comp.getType());
        res.setTag(comp.getTag());
        res.setIcon(comp.getIcon() != null && !comp.getIcon().isBlank() ? comp.getIcon() : "crown");
        res.setImageUrl(comp.getImageUrl());
        res.setDescription(comp.getDescription());
        res.setEventDate(comp.getEventDate());
        res.setEventTime(comp.getEventTime());
        res.setVenue(comp.getVenue());
        res.setFee(comp.getFee());
        res.setStatus(comp.getStatus());
        res.setMaxParticipants(comp.getMaxParticipants());
        res.setCreatedAt(comp.getCreatedAt());
        res.setUpdatedAt(comp.getUpdatedAt());

        if (comp.getEventDate() != null) {
            res.setFormattedDate(comp.getEventDate().format(DATE_FORMATTER));
        }

        return res;
    }

    public Competition toEntity(CompetitionRequest req) {
        if (req == null) {
            return null;
        }
        Competition comp = new Competition();
        updateEntityFromRequest(comp, req);
        return comp;
    }

    public void updateEntityFromRequest(Competition comp, CompetitionRequest req) {
        comp.setName(req.getName().trim());
        comp.setType(req.getType() != null && !req.getType().isBlank() ? req.getType().trim() : "Fashion Show");
        comp.setTag(req.getTag() != null && !req.getTag().isBlank() ? req.getTag().trim() : "Fashion");
        comp.setIcon(req.getIcon() != null && !req.getIcon().isBlank() ? req.getIcon().trim() : "crown");
        comp.setImageUrl(req.getImageUrl() != null && !req.getImageUrl().isBlank() ? req.getImageUrl().trim() : null);
        comp.setDescription(req.getDescription() != null && !req.getDescription().isBlank() ? req.getDescription().trim() : null);
        comp.setEventDate(req.getEventDate());
        comp.setEventTime(req.getEventTime() != null && !req.getEventTime().isBlank() ? req.getEventTime().trim() : null);
        comp.setVenue(req.getVenue().trim());
        comp.setFee(req.getFee());
        if (req.getStatus() != null && !req.getStatus().isBlank()) {
            comp.setStatus(req.getStatus().trim().toUpperCase());
        }
        comp.setMaxParticipants(req.getMaxParticipants());
    }
}
