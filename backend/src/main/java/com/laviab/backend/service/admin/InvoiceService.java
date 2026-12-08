package com.laviab.backend.service.admin;

import com.laviab.backend.dto.response.OrderInvoiceResponse;
import com.laviab.backend.dto.response.OrderInvoiceResponse.InvoiceItemResponse;
import com.laviab.backend.entity.Order;
import com.laviab.backend.entity.OrderItem;
import com.laviab.backend.entity.WalletTransaction;
import com.laviab.backend.repository.OrderRepository;
import com.laviab.backend.repository.WalletTransactionRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.List;

@Service
@Transactional(readOnly = true)
public class InvoiceService {

    private final OrderRepository orderRepository;
    private final WalletTransactionRepository walletTransactionRepository;
    private final StoreSettingsService storeSettingsService;

    private final BigDecimal gatewayFeeRate;
    private final BigDecimal gatewayTaxRate;

    public InvoiceService(
            OrderRepository orderRepository,
            WalletTransactionRepository walletTransactionRepository,
            StoreSettingsService storeSettingsService,
            @Value("${invoice.gateway.fee-rate:0.02}") BigDecimal gatewayFeeRate,
            @Value("${invoice.gateway.tax-rate:0.18}") BigDecimal gatewayTaxRate
    ) {
        this.orderRepository = orderRepository;
        this.walletTransactionRepository = walletTransactionRepository;
        this.storeSettingsService = storeSettingsService;
        this.gatewayFeeRate = gatewayFeeRate;
        this.gatewayTaxRate = gatewayTaxRate;
    }

    public OrderInvoiceResponse getInvoice(String orderNumber) {
        Order order = orderRepository.findByOrderNumber(orderNumber)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Order not found: " + orderNumber));

        return buildInvoiceResponse(order);
    }

    public OrderInvoiceResponse getCustomerInvoice(String orderNumber) {
        Order order = orderRepository.findByOrderNumber(orderNumber)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Order not found: " + orderNumber));

        String orderStatus = order.getOrderStatus() == null ? "" : order.getOrderStatus().toUpperCase();
        String paymentStatus = order.getPaymentStatus() == null ? "" : order.getPaymentStatus().toUpperCase();
        String paymentMethod = order.getPaymentMethod() == null ? "" : order.getPaymentMethod().toUpperCase();
        boolean isRazorpayPending = ("RAZORPAY".equals(paymentMethod)
                || (order.getRazorpayAmount() != null && order.getRazorpayAmount().signum() > 0))
                && "PENDING".equals(paymentStatus);

        if ("CANCELLED".equals(orderStatus)
                || "FAILED".equals(orderStatus)
                || "FAILED".equals(paymentStatus)
                || isRazorpayPending) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Invoice is not available for cancelled, failed, or unpaid orders"
            );
        }

        return buildInvoiceResponse(order);
    }

    public OrderInvoiceResponse buildInvoiceResponse(Order order) {
        OrderInvoiceResponse inv = new OrderInvoiceResponse();
        var settings = storeSettingsService.getEntity();

        // Configurable Seller details
        inv.setSellerLegalName(settings.getSellerLegalName());
        inv.setSellerTradeName(settings.getSellerTradeName());
        inv.setSellerAddress(settings.getSellerAddress());
        inv.setSellerGstin(settings.getSellerGstin());
        inv.setSellerPan(settings.getSellerPan());
        inv.setSellerEmail(settings.getSellerEmail());
        inv.setSellerPhone(settings.getSellerPhone());
        inv.setSellerState(settings.getSellerState());
        inv.setSellerStateCode(settings.getSellerStateCode());

        // Buyer details (from order snapshot)
        inv.setBuyerId(order.getUser() != null ? order.getUser().getId() : null);
        inv.setBuyerName(order.getShippingName());
        inv.setBuyerPhone(order.getShippingPhone());
        inv.setBuyerEmail(order.getShippingEmail() != null ? order.getShippingEmail() : (order.getUser() != null ? order.getUser().getEmail() : ""));
        inv.setBuyerGstin(order.getBuyerGstin());
        inv.setShippingAddressLine1(order.getShippingAddressLine1());
        inv.setShippingAddressLine2(order.getShippingAddressLine2());
        inv.setShippingLandmark(order.getShippingLandmark());
        inv.setShippingCity(order.getShippingCity());
        inv.setShippingState(order.getShippingState());
        inv.setShippingPostalCode(order.getShippingPostalCode());
        inv.setShippingCountry(order.getShippingCountry());

        // Metadata
        inv.setOrderId(order.getId());
        inv.setOrderNumber(order.getOrderNumber());
        inv.setInvoiceNumber("INV-" + order.getOrderNumber());
        inv.setInvoiceDate(order.getPaidAt() != null ? order.getPaidAt() : (order.getPlacedAt() != null ? order.getPlacedAt() : order.getCreatedAt()));
        inv.setOrderPlacedAt(order.getPlacedAt());
        inv.setOrderStatus(order.getOrderStatus());

        // Payment Info
        String paymentMethod = order.getPaymentMethod();
        if (paymentMethod == null || paymentMethod.isBlank()) {
            paymentMethod = order.getWalletAmountUsed() != null && order.getWalletAmountUsed().compareTo(BigDecimal.ZERO) > 0
                    && (order.getRazorpayAmount() == null || order.getRazorpayAmount().compareTo(BigDecimal.ZERO) == 0)
                    ? "WALLET" : "ONLINE";
        }
        inv.setPaymentMethod(paymentMethod);
        inv.setPaymentStatus(order.getPaymentStatus());
        inv.setPaymentInstrument(order.getPaymentInstrument());
        String payRef = order.getRazorpayPaymentId() != null
                ? order.getRazorpayPaymentId()
                : (order.getRazorpayOrderId() != null ? order.getRazorpayOrderId() : "-");
        inv.setPaymentReference(payRef);

        if (order.getWalletAmountUsed() != null && order.getWalletAmountUsed().compareTo(BigDecimal.ZERO) > 0) {
            String walletTxRef = walletTransactionRepository
                    .findFirstByReferenceTypeAndReferenceIdOrderByCreatedAtDesc("ORDER", order.getOrderNumber())
                    .map(WalletTransaction::getReferenceNumber)
                    .orElse(null);
            inv.setWalletTransactionReference(walletTxRef);
        }
        inv.setRazorpayAmount(order.getRazorpayAmount() != null ? order.getRazorpayAmount() : BigDecimal.ZERO);
        inv.setWalletAmountUsed(order.getWalletAmountUsed() != null ? order.getWalletAmountUsed() : BigDecimal.ZERO);
        inv.setCodAmount(order.getCodAmount() != null ? order.getCodAmount() : BigDecimal.ZERO);

        // Razorpay Gateway Fee Calculation (Configurable)
        BigDecimal onlineAmount = inv.getRazorpayAmount();
        BigDecimal gwFee = onlineAmount.multiply(gatewayFeeRate).setScale(2, RoundingMode.HALF_UP);
        BigDecimal gwTax = gwFee.multiply(gatewayTaxRate).setScale(2, RoundingMode.HALF_UP);
        BigDecimal totalDeduction = gwFee.add(gwTax);

        inv.setPaymentGatewayFeeRate(gatewayFeeRate);
        inv.setPaymentGatewayTaxRate(gatewayTaxRate);
        inv.setPaymentGatewayFee(gwFee);
        inv.setPaymentGatewayTax(gwTax);

        BigDecimal total = order.getTotalAmount() != null ? order.getTotalAmount() : BigDecimal.ZERO;
        inv.setNetSettlementAmount(total.subtract(totalDeduction).max(BigDecimal.ZERO));

        // Pricing breakdown
        inv.setMrpTotal(order.getMrpTotal() != null ? order.getMrpTotal() : BigDecimal.ZERO);
        inv.setProductDiscountAmount(order.getProductDiscountAmount() != null ? order.getProductDiscountAmount() : BigDecimal.ZERO);
        inv.setSubtotal(order.getSubtotal() != null ? order.getSubtotal() : BigDecimal.ZERO);
        inv.setCouponCode(order.getCouponCode());
        inv.setCouponDiscountAmount(order.getCouponDiscountAmount() != null ? order.getCouponDiscountAmount() : BigDecimal.ZERO);
        inv.setShippingCharge(order.getShippingCharge() != null ? order.getShippingCharge() : BigDecimal.ZERO);
        inv.setFreeShipping(order.getFreeShipping() != null && order.getFreeShipping());

        inv.setTaxInclusive(order.getTaxInclusive() != null ? order.getTaxInclusive() : true);
        inv.setTaxableAmount(order.getTaxableAmount() != null ? order.getTaxableAmount() : BigDecimal.ZERO);
        inv.setCgstAmount(order.getCgstAmount() != null ? order.getCgstAmount() : BigDecimal.ZERO);
        inv.setSgstAmount(order.getSgstAmount() != null ? order.getSgstAmount() : BigDecimal.ZERO);
        inv.setIgstAmount(order.getIgstAmount() != null ? order.getIgstAmount() : BigDecimal.ZERO);
        inv.setTaxAmount(order.getTaxAmount() != null ? order.getTaxAmount() : BigDecimal.ZERO);
        inv.setTotalAmount(total);
        inv.setTotalAmountInWords(numberToWords(total.longValue()));

        // Items
        List<InvoiceItemResponse> items = new ArrayList<>();
        if (order.getItems() != null) {
            for (OrderItem oi : order.getItems()) {
                InvoiceItemResponse item = new InvoiceItemResponse();
                item.setItemId(oi.getId());
                item.setProductId(oi.getProduct() != null ? oi.getProduct().getId() : null);
                item.setVariantId(oi.getVariantId());
                item.setProductName(oi.getProductName());
                item.setVariantName(oi.getVariantName());
                item.setSizeLabel(oi.getSizeLabel());
                item.setSku(oi.getVariantSku() != null ? oi.getVariantSku() : oi.getProductSku());
                item.setHsnCode(oi.getHsnCode() != null ? oi.getHsnCode() : settings.getDefaultHsn());
                item.setQuantity(oi.getQuantity());
                item.setMrp(oi.getMrp());
                item.setUnitPrice(oi.getUnitPrice());
                item.setProductDiscountAmount(oi.getProductDiscountAmount());
                item.setCouponDiscountAmount(oi.getCouponDiscountAmount());
                item.setTaxableAmount(oi.getTaxableAmount());
                item.setCgstAmount(oi.getCgstAmount());
                item.setSgstAmount(oi.getSgstAmount());
                item.setIgstAmount(oi.getIgstAmount());
                item.setTaxAmount(oi.getTaxAmount());
                item.setLineTotal(oi.getLineTotal());
                items.add(item);
            }
        }
        inv.setItems(items);

        return inv;
    }

    private String numberToWords(long n) {
        if (n == 0) return "Zero Rupees Only";
        return convertNumberToWords(n).trim() + " Rupees Only";
    }

    private static final String[] units = {
            "", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine",
            "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen",
            "Seventeen", "Eighteen", "Nineteen"
    };

    private static final String[] tens = {
            "", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"
    };

    private String convertNumberToWords(long n) {
        if (n < 20) return units[(int) n];
        if (n < 100) return tens[(int) (n / 10)] + ((n % 10 != 0) ? " " + units[(int) (n % 10)] : "");
        if (n < 1000) return units[(int) (n / 100)] + " Hundred" + ((n % 100 != 0) ? " " + convertNumberToWords(n % 100) : "");
        if (n < 100000) return convertNumberToWords(n / 1000) + " Thousand" + ((n % 1000 != 0) ? " " + convertNumberToWords(n % 1000) : "");
        if (n < 10000000) return convertNumberToWords(n / 100000) + " Lakh" + ((n % 100000 != 0) ? " " + convertNumberToWords(n % 100000) : "");
        return convertNumberToWords(n / 10000000) + " Crore" + ((n % 10000000 != 0) ? " " + convertNumberToWords(n % 10000000) : "");
    }
}
