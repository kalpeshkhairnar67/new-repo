package com.laviab.backend.dto.response;

import java.time.LocalDateTime;
import java.util.List;

public class BusinessApplicationResponse {

    public static class DocumentInfo {
        private Long id;
        private String type;
        private String fileName;
        private String contentType;
        private long size;

        public DocumentInfo(Long id, String type, String fileName, String contentType, long size) {
            this.id = id;
            this.type = type;
            this.fileName = fileName;
            this.contentType = contentType;
            this.size = size;
        }

        public Long getId() { return id; }
        public String getType() { return type; }
        public String getFileName() { return fileName; }
        public String getContentType() { return contentType; }
        public long getSize() { return size; }
    }

    private Long id;
    private String name;
    private String email;
    private String phone;
    private String businessName;
    private String businessType;
    private String registrationNo;
    private String country;
    private String city;
    private String gstin;
    private String state;
    private String idProofType;
    private String address;
    private String status;
    private String rejectionReason;
    private String reviewedBy;
    private LocalDateTime appliedAt;
    private LocalDateTime verifiedAt;
    private LocalDateTime reviewedAt;
    private List<DocumentInfo> documents;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }
    public String getBusinessName() { return businessName; }
    public void setBusinessName(String businessName) { this.businessName = businessName; }
    public String getBusinessType() { return businessType; }
    public void setBusinessType(String businessType) { this.businessType = businessType; }
    public String getRegistrationNo() { return registrationNo; }
    public void setRegistrationNo(String registrationNo) { this.registrationNo = registrationNo; }
    public String getCountry() { return country; }
    public void setCountry(String country) { this.country = country; }
    public String getCity() { return city; }
    public void setCity(String city) { this.city = city; }
    public String getAddress() { return address; }
    public void setAddress(String address) { this.address = address; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public String getRejectionReason() { return rejectionReason; }
    public void setRejectionReason(String rejectionReason) { this.rejectionReason = rejectionReason; }
    public String getReviewedBy() { return reviewedBy; }
    public void setReviewedBy(String reviewedBy) { this.reviewedBy = reviewedBy; }
    public LocalDateTime getAppliedAt() { return appliedAt; }
    public void setAppliedAt(LocalDateTime appliedAt) { this.appliedAt = appliedAt; }
    public LocalDateTime getVerifiedAt() { return verifiedAt; }
    public void setVerifiedAt(LocalDateTime verifiedAt) { this.verifiedAt = verifiedAt; }
    public LocalDateTime getReviewedAt() { return reviewedAt; }
    public void setReviewedAt(LocalDateTime reviewedAt) { this.reviewedAt = reviewedAt; }
    public List<DocumentInfo> getDocuments() { return documents; }
    public void setDocuments(List<DocumentInfo> documents) { this.documents = documents; }
        public String getGstin() { return gstin; }
    public void setGstin(String gstin) { this.gstin = gstin; }

    public String getState() { return state; }
    public void setState(String state) { this.state = state; }

    public String getIdProofType() { return idProofType; }
    public void setIdProofType(String idProofType) { this.idProofType = idProofType; }
}
