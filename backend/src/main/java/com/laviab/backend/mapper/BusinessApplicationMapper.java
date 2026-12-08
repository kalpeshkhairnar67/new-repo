package com.laviab.backend.mapper;

import com.laviab.backend.dto.response.BusinessApplicationResponse;
import com.laviab.backend.dto.response.BusinessApplicationResponse.DocumentInfo;
import com.laviab.backend.entity.BusinessApplication;
import com.laviab.backend.entity.BusinessDocument;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
public class BusinessApplicationMapper {

    public BusinessApplicationResponse toResponse(BusinessApplication a, List<BusinessDocument> docs) {
        BusinessApplicationResponse r = new BusinessApplicationResponse();
        r.setId(a.getId());
        r.setName(a.getName());
        r.setEmail(a.getEmail());
        r.setPhone(a.getPhone());
        r.setBusinessName(a.getBusinessName());
        r.setBusinessType(a.getBusinessType());
        r.setRegistrationNo(a.getRegistrationNo());
        r.setCountry(a.getCountry());
        r.setCity(a.getCity());
        r.setAddress(a.getAddress());
        r.setStatus(a.getStatus().name());
        r.setRejectionReason(a.getRejectionReason());
        r.setReviewedBy(a.getReviewedBy());
        r.setAppliedAt(a.getCreatedAt());
        r.setVerifiedAt(a.getVerifiedAt());
        r.setReviewedAt(a.getReviewedAt());
        r.setDocuments(docs.stream()
                .map(d -> new DocumentInfo(d.getId(), d.getDocType().name(), d.getOriginalName(),
                        d.getContentType(), d.getSizeBytes()))
                .toList());
        return r;
    }
}
