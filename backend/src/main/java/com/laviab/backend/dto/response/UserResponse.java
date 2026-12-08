package com.laviab.backend.dto.response;

import java.util.Set;

public class UserResponse {

    private Long id;
    private String name;
    private String email;
    private String phone;
    private String businessName;
    private String businessType;
    private String gstin;
    private String country;
    private String city;
    private String address;
    private Set<String> roles;
    private Set<String> permissions;
    private String createdAt;
    private boolean active = true;
    private String role;
    private boolean businessAccount;
    private String merchantFundingStatus;
    private String avatarUrl;
    private String avatarInitials;

    public UserResponse() {
    }

    public UserResponse(
            Long id,
            String name,
            String email,
            String phone,
            String businessName,
            String businessType,
            Set<String> roles
    ) {
        this.id = id;
        this.name = name;
        this.email = email;
        this.phone = phone;
        this.businessName = businessName;
        this.businessType = businessType;
        this.roles = roles;
    }

    public Long getId() {
        return id;
    }

    public String getName() {
        return name;
    }

    public String getEmail() {
        return email;
    }

    public String getPhone() {
        return phone;
    }

    public String getBusinessName() {
        return businessName;
    }

    public String getBusinessType() {
        return businessType;
    }

    public String getGstin() { return gstin; }
    public void setGstin(String gstin) { this.gstin = gstin; }

    public String getCountry() { return country; }
    public void setCountry(String country) { this.country = country; }
    public String getCity() { return city; }
    public void setCity(String city) { this.city = city; }
    public String getAddress() { return address; }
    public void setAddress(String address) { this.address = address; }

    public boolean isActive() {
        return active;
    }

    public void setActive(boolean active) {
        this.active = active;
    }

    public String getRole() {
        return role;
    }

    public void setRole(String role) {
        this.role = role;
    }

    public boolean isBusinessAccount() { return businessAccount; }
    public void setBusinessAccount(boolean businessAccount) { this.businessAccount = businessAccount; }

    public String getMerchantFundingStatus() { return merchantFundingStatus; }
    public void setMerchantFundingStatus(String merchantFundingStatus) { this.merchantFundingStatus = merchantFundingStatus; }

    public String getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(String createdAt) {
        this.createdAt = createdAt;
    }

    public Set<String> getRoles() {
        return roles;
    }

    public Set<String> getPermissions() { return permissions; }
    public void setPermissions(Set<String> permissions) { this.permissions = permissions; }

    public void setId(Long id) {
        this.id = id;
    }

    public void setName(String name) {
        this.name = name;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public void setPhone(String phone) {
        this.phone = phone;
    }

    public void setBusinessName(String businessName) {
        this.businessName = businessName;
    }

    public void setBusinessType(String businessType) {
        this.businessType = businessType;
    }

    public void setRoles(Set<String> roles) {
        this.roles = roles;
    }

    public String getAvatarUrl() {
        return avatarUrl;
    }

    public void setAvatarUrl(String avatarUrl) {
        this.avatarUrl = avatarUrl;
    }

    public String getAvatarInitials() {
        return avatarInitials;
    }

    public void setAvatarInitials(String avatarInitials) {
        this.avatarInitials = avatarInitials;
    }
}
