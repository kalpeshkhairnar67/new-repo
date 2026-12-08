package com.laviab.backend.dto.response;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public class OrderInvoiceResponse {

    // Seller Information
    private String sellerLegalName;
    private String sellerTradeName;
    private String sellerAddress;
    private String sellerGstin;
    private String sellerPan;
    private String sellerEmail;
    private String sellerPhone;
    private String sellerState;
    private String sellerStateCode;

    // Buyer Information
    private Long buyerId;
    private String buyerName;
    private String buyerPhone;
    private String buyerEmail;
    private String buyerGstin;
    private String shippingAddressLine1;
    private String shippingAddressLine2;
    private String shippingLandmark;
    private String shippingCity;
    private String shippingState;
    private String shippingPostalCode;
    private String shippingCountry;

    // Invoice & Order Metadata
    private Long orderId;
    private String orderNumber;
    private String invoiceNumber;
    private LocalDateTime invoiceDate;
    private LocalDateTime orderPlacedAt;
    private String orderStatus;

    // Payment Information
    private String paymentMethod;
    private String paymentStatus;
    private String paymentInstrument;
    private String paymentReference;
    private String walletTransactionReference;
    private BigDecimal razorpayAmount;
    private BigDecimal walletAmountUsed;
    private BigDecimal codAmount;

    // Fee breakdown (Razorpay 2% + 18% GST on fee)
    private BigDecimal paymentGatewayFeeRate; // e.g. 0.02 (2%)
    private BigDecimal paymentGatewayTaxRate; // e.g. 0.18 (18% GST)
    private BigDecimal paymentGatewayFee;     // 2% of online collected
    private BigDecimal paymentGatewayTax;     // 18% of fee
    private BigDecimal netSettlementAmount;   // totalAmount - totalFeeAndTax

    // Price and Tax totals
    private BigDecimal mrpTotal;
    private BigDecimal productDiscountAmount;
    private BigDecimal subtotal;
    private String couponCode;
    private BigDecimal couponDiscountAmount;
    private BigDecimal shippingCharge;
    private Boolean freeShipping;

    private Boolean taxInclusive;
    private BigDecimal taxableAmount;
    private BigDecimal cgstAmount;
    private BigDecimal sgstAmount;
    private BigDecimal igstAmount;
    private BigDecimal taxAmount;
    private BigDecimal totalAmount;

    private String totalAmountInWords;

    // Line items
    private List<InvoiceItemResponse> items;

    public static class InvoiceItemResponse {
        private Long itemId;
        private Long productId;
        private Long variantId;
        private String productName;
        private String variantName;
        private String sizeLabel;
        private String sku;
        private String hsnCode;
        private Integer quantity;
        private BigDecimal mrp;
        private BigDecimal unitPrice;
        private BigDecimal productDiscountAmount;
        private BigDecimal couponDiscountAmount;
        private BigDecimal taxableAmount;
        private BigDecimal cgstAmount;
        private BigDecimal sgstAmount;
        private BigDecimal igstAmount;
        private BigDecimal taxAmount;
        private BigDecimal lineTotal;

        public Long getItemId() { return itemId; }
        public void setItemId(Long itemId) { this.itemId = itemId; }
        public Long getProductId() { return productId; }
        public void setProductId(Long productId) { this.productId = productId; }
        public Long getVariantId() { return variantId; }
        public void setVariantId(Long variantId) { this.variantId = variantId; }
        public String getProductName() { return productName; }
        public void setProductName(String productName) { this.productName = productName; }
        public String getVariantName() { return variantName; }
        public void setVariantName(String variantName) { this.variantName = variantName; }
        public String getSizeLabel() { return sizeLabel; }
        public void setSizeLabel(String sizeLabel) { this.sizeLabel = sizeLabel; }
        public String getSku() { return sku; }
        public void setSku(String sku) { this.sku = sku; }
        public String getHsnCode() { return hsnCode; }
        public void setHsnCode(String hsnCode) { this.hsnCode = hsnCode; }
        public Integer getQuantity() { return quantity; }
        public void setQuantity(Integer quantity) { this.quantity = quantity; }
        public BigDecimal getMrp() { return mrp; }
        public void setMrp(BigDecimal mrp) { this.mrp = mrp; }
        public BigDecimal getUnitPrice() { return unitPrice; }
        public void setUnitPrice(BigDecimal unitPrice) { this.unitPrice = unitPrice; }
        public BigDecimal getProductDiscountAmount() { return productDiscountAmount; }
        public void setProductDiscountAmount(BigDecimal productDiscountAmount) { this.productDiscountAmount = productDiscountAmount; }
        public BigDecimal getCouponDiscountAmount() { return couponDiscountAmount; }
        public void setCouponDiscountAmount(BigDecimal couponDiscountAmount) { this.couponDiscountAmount = couponDiscountAmount; }
        public BigDecimal getTaxableAmount() { return taxableAmount; }
        public void setTaxableAmount(BigDecimal taxableAmount) { this.taxableAmount = taxableAmount; }
        public BigDecimal getCgstAmount() { return cgstAmount; }
        public void setCgstAmount(BigDecimal cgstAmount) { this.cgstAmount = cgstAmount; }
        public BigDecimal getSgstAmount() { return sgstAmount; }
        public void setSgstAmount(BigDecimal sgstAmount) { this.sgstAmount = sgstAmount; }
        public BigDecimal getIgstAmount() { return igstAmount; }
        public void setIgstAmount(BigDecimal igstAmount) { this.igstAmount = igstAmount; }
        public BigDecimal getTaxAmount() { return taxAmount; }
        public void setTaxAmount(BigDecimal taxAmount) { this.taxAmount = taxAmount; }
        public BigDecimal getLineTotal() { return lineTotal; }
        public void setLineTotal(BigDecimal lineTotal) { this.lineTotal = lineTotal; }
    }

    // Getters and Setters
    public String getSellerLegalName() { return sellerLegalName; }
    public void setSellerLegalName(String sellerLegalName) { this.sellerLegalName = sellerLegalName; }
    public String getSellerTradeName() { return sellerTradeName; }
    public void setSellerTradeName(String sellerTradeName) { this.sellerTradeName = sellerTradeName; }
    public String getSellerAddress() { return sellerAddress; }
    public void setSellerAddress(String sellerAddress) { this.sellerAddress = sellerAddress; }
    public String getSellerGstin() { return sellerGstin; }
    public void setSellerGstin(String sellerGstin) { this.sellerGstin = sellerGstin; }
    public String getSellerPan() { return sellerPan; }
    public void setSellerPan(String sellerPan) { this.sellerPan = sellerPan; }
    public String getSellerEmail() { return sellerEmail; }
    public void setSellerEmail(String sellerEmail) { this.sellerEmail = sellerEmail; }
    public String getSellerPhone() { return sellerPhone; }
    public void setSellerPhone(String sellerPhone) { this.sellerPhone = sellerPhone; }
    public String getSellerState() { return sellerState; }
    public void setSellerState(String sellerState) { this.sellerState = sellerState; }
    public String getSellerStateCode() { return sellerStateCode; }
    public void setSellerStateCode(String sellerStateCode) { this.sellerStateCode = sellerStateCode; }

    public Long getBuyerId() { return buyerId; }
    public void setBuyerId(Long buyerId) { this.buyerId = buyerId; }
    public String getBuyerName() { return buyerName; }
    public void setBuyerName(String buyerName) { this.buyerName = buyerName; }
    public String getBuyerPhone() { return buyerPhone; }
    public void setBuyerPhone(String buyerPhone) { this.buyerPhone = buyerPhone; }
    public String getBuyerEmail() { return buyerEmail; }
    public void setBuyerEmail(String buyerEmail) { this.buyerEmail = buyerEmail; }
    public String getBuyerGstin() { return buyerGstin; }
    public void setBuyerGstin(String buyerGstin) { this.buyerGstin = buyerGstin; }
    public String getShippingAddressLine1() { return shippingAddressLine1; }
    public void setShippingAddressLine1(String shippingAddressLine1) { this.shippingAddressLine1 = shippingAddressLine1; }
    public String getShippingAddressLine2() { return shippingAddressLine2; }
    public void setShippingAddressLine2(String shippingAddressLine2) { this.shippingAddressLine2 = shippingAddressLine2; }
    public String getShippingLandmark() { return shippingLandmark; }
    public void setShippingLandmark(String shippingLandmark) { this.shippingLandmark = shippingLandmark; }
    public String getShippingCity() { return shippingCity; }
    public void setShippingCity(String shippingCity) { this.shippingCity = shippingCity; }
    public String getShippingState() { return shippingState; }
    public void setShippingState(String shippingState) { this.shippingState = shippingState; }
    public String getShippingPostalCode() { return shippingPostalCode; }
    public void setShippingPostalCode(String shippingPostalCode) { this.shippingPostalCode = shippingPostalCode; }
    public String getShippingCountry() { return shippingCountry; }
    public void setShippingCountry(String shippingCountry) { this.shippingCountry = shippingCountry; }

    public Long getOrderId() { return orderId; }
    public void setOrderId(Long orderId) { this.orderId = orderId; }
    public String getOrderNumber() { return orderNumber; }
    public void setOrderNumber(String orderNumber) { this.orderNumber = orderNumber; }
    public String getInvoiceNumber() { return invoiceNumber; }
    public void setInvoiceNumber(String invoiceNumber) { this.invoiceNumber = invoiceNumber; }
    public LocalDateTime getInvoiceDate() { return invoiceDate; }
    public void setInvoiceDate(LocalDateTime invoiceDate) { this.invoiceDate = invoiceDate; }
    public LocalDateTime getOrderPlacedAt() { return orderPlacedAt; }
    public void setOrderPlacedAt(LocalDateTime orderPlacedAt) { this.orderPlacedAt = orderPlacedAt; }
    public String getOrderStatus() { return orderStatus; }
    public void setOrderStatus(String orderStatus) { this.orderStatus = orderStatus; }

    public String getPaymentMethod() { return paymentMethod; }
    public void setPaymentMethod(String paymentMethod) { this.paymentMethod = paymentMethod; }
    public String getPaymentStatus() { return paymentStatus; }
    public void setPaymentStatus(String paymentStatus) { this.paymentStatus = paymentStatus; }
    public String getPaymentInstrument() { return paymentInstrument; }
    public void setPaymentInstrument(String paymentInstrument) { this.paymentInstrument = paymentInstrument; }
    public String getPaymentReference() { return paymentReference; }
    public void setPaymentReference(String paymentReference) { this.paymentReference = paymentReference; }
    public String getWalletTransactionReference() { return walletTransactionReference; }
    public void setWalletTransactionReference(String walletTransactionReference) { this.walletTransactionReference = walletTransactionReference; }
    public BigDecimal getRazorpayAmount() { return razorpayAmount; }
    public void setRazorpayAmount(BigDecimal razorpayAmount) { this.razorpayAmount = razorpayAmount; }
    public BigDecimal getWalletAmountUsed() { return walletAmountUsed; }
    public void setWalletAmountUsed(BigDecimal walletAmountUsed) { this.walletAmountUsed = walletAmountUsed; }
    public BigDecimal getCodAmount() { return codAmount; }
    public void setCodAmount(BigDecimal codAmount) { this.codAmount = codAmount; }

    public BigDecimal getPaymentGatewayFeeRate() { return paymentGatewayFeeRate; }
    public void setPaymentGatewayFeeRate(BigDecimal paymentGatewayFeeRate) { this.paymentGatewayFeeRate = paymentGatewayFeeRate; }
    public BigDecimal getPaymentGatewayTaxRate() { return paymentGatewayTaxRate; }
    public void setPaymentGatewayTaxRate(BigDecimal paymentGatewayTaxRate) { this.paymentGatewayTaxRate = paymentGatewayTaxRate; }
    public BigDecimal getPaymentGatewayFee() { return paymentGatewayFee; }
    public void setPaymentGatewayFee(BigDecimal paymentGatewayFee) { this.paymentGatewayFee = paymentGatewayFee; }
    public BigDecimal getPaymentGatewayTax() { return paymentGatewayTax; }
    public void setPaymentGatewayTax(BigDecimal paymentGatewayTax) { this.paymentGatewayTax = paymentGatewayTax; }
    public BigDecimal getNetSettlementAmount() { return netSettlementAmount; }
    public void setNetSettlementAmount(BigDecimal netSettlementAmount) { this.netSettlementAmount = netSettlementAmount; }

    public BigDecimal getMrpTotal() { return mrpTotal; }
    public void setMrpTotal(BigDecimal mrpTotal) { this.mrpTotal = mrpTotal; }
    public BigDecimal getProductDiscountAmount() { return productDiscountAmount; }
    public void setProductDiscountAmount(BigDecimal productDiscountAmount) { this.productDiscountAmount = productDiscountAmount; }
    public BigDecimal getSubtotal() { return subtotal; }
    public void setSubtotal(BigDecimal subtotal) { this.subtotal = subtotal; }
    public String getCouponCode() { return couponCode; }
    public void setCouponCode(String couponCode) { this.couponCode = couponCode; }
    public BigDecimal getCouponDiscountAmount() { return couponDiscountAmount; }
    public void setCouponDiscountAmount(BigDecimal couponDiscountAmount) { this.couponDiscountAmount = couponDiscountAmount; }
    public BigDecimal getShippingCharge() { return shippingCharge; }
    public void setShippingCharge(BigDecimal shippingCharge) { this.shippingCharge = shippingCharge; }
    public Boolean getFreeShipping() { return freeShipping; }
    public void setFreeShipping(Boolean freeShipping) { this.freeShipping = freeShipping; }

    public Boolean getTaxInclusive() { return taxInclusive; }
    public void setTaxInclusive(Boolean taxInclusive) { this.taxInclusive = taxInclusive; }
    public BigDecimal getTaxableAmount() { return taxableAmount; }
    public void setTaxableAmount(BigDecimal taxableAmount) { this.taxableAmount = taxableAmount; }
    public BigDecimal getCgstAmount() { return cgstAmount; }
    public void setCgstAmount(BigDecimal cgstAmount) { this.cgstAmount = cgstAmount; }
    public BigDecimal getSgstAmount() { return sgstAmount; }
    public void setSgstAmount(BigDecimal sgstAmount) { this.sgstAmount = sgstAmount; }
    public BigDecimal getIgstAmount() { return igstAmount; }
    public void setIgstAmount(BigDecimal igstAmount) { this.igstAmount = igstAmount; }
    public BigDecimal getTaxAmount() { return taxAmount; }
    public void setTaxAmount(BigDecimal taxAmount) { this.taxAmount = taxAmount; }
    public BigDecimal getTotalAmount() { return totalAmount; }
    public void setTotalAmount(BigDecimal totalAmount) { this.totalAmount = totalAmount; }

    public String getTotalAmountInWords() { return totalAmountInWords; }
    public void setTotalAmountInWords(String totalAmountInWords) { this.totalAmountInWords = totalAmountInWords; }

    public List<InvoiceItemResponse> getItems() { return items; }
    public void setItems(List<InvoiceItemResponse> items) { this.items = items; }
}
