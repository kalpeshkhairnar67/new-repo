package com.laviab.backend.dto.response;

import java.math.BigDecimal;

public class AdminDashboardSummaryResponse {

    private BigDecimal totalRevenue;
    private BigDecimal gatewayFees;
    private BigDecimal netRevenue;
    private Long products;
    private Long registrations;
    private Long registrationsToday;
    private Long buyers;
    private Long orders;
    private Long ordersToday;

    public AdminDashboardSummaryResponse() {
    }

    public AdminDashboardSummaryResponse(
            BigDecimal totalRevenue,
            BigDecimal gatewayFees,
            BigDecimal netRevenue,
            Long products,
            Long registrations,
            Long registrationsToday,
            Long buyers,
            Long orders,
            Long ordersToday
    ) {
        this.totalRevenue = totalRevenue;
        this.gatewayFees = gatewayFees;
        this.netRevenue = netRevenue;
        this.products = products;
        this.registrations = registrations;
        this.registrationsToday = registrationsToday;
        this.buyers = buyers;
        this.orders = orders;
        this.ordersToday = ordersToday;
    }

    public BigDecimal getTotalRevenue() {
        return totalRevenue;
    }

    public void setTotalRevenue(BigDecimal totalRevenue) {
        this.totalRevenue = totalRevenue;
    }

    public BigDecimal getGatewayFees() {
        return gatewayFees;
    }

    public void setGatewayFees(BigDecimal gatewayFees) {
        this.gatewayFees = gatewayFees;
    }

    public BigDecimal getNetRevenue() {
        return netRevenue;
    }

    public void setNetRevenue(BigDecimal netRevenue) {
        this.netRevenue = netRevenue;
    }

    public Long getProducts() {
        return products;
    }

    public void setProducts(Long products) {
        this.products = products;
    }

    public Long getRegistrations() {
        return registrations;
    }

    public void setRegistrations(Long registrations) {
        this.registrations = registrations;
    }

    public Long getRegistrationsToday() {
        return registrationsToday;
    }

    public void setRegistrationsToday(Long registrationsToday) {
        this.registrationsToday = registrationsToday;
    }

    public Long getBuyers() {
        return buyers;
    }

    public void setBuyers(Long buyers) {
        this.buyers = buyers;
    }

    public Long getOrders() {
        return orders;
    }

    public void setOrders(Long orders) {
        this.orders = orders;
    }

    public Long getOrdersToday() {
        return ordersToday;
    }

    public void setOrdersToday(Long ordersToday) {
        this.ordersToday = ordersToday;
    }
}
