
package com.laviab.backend.service.customer;

import com.laviab.backend.dto.request.OrderCheckoutRequest;
import com.laviab.backend.dto.response.OrderPricingResponse;
import com.laviab.backend.entity.BusinessApplication;
import com.laviab.backend.repository.BusinessApplicationRepository;
import com.laviab.backend.entity.CartItem;
import com.laviab.backend.entity.Product;
import com.laviab.backend.entity.ProductOffer;
import com.laviab.backend.entity.ProductVariant;
import com.laviab.backend.entity.Promotion;
import com.laviab.backend.entity.StoreSettings;
import com.laviab.backend.entity.UserAddress;
import com.laviab.backend.entity.Wallet;
import com.laviab.backend.enums.WalletStatus;
import com.laviab.backend.repository.CartItemRepository;
import com.laviab.backend.repository.ProductRepository;
import com.laviab.backend.repository.ProductVariantRepository;
import com.laviab.backend.repository.PromotionRepository;
import com.laviab.backend.repository.UserAddressRepository;
import com.laviab.backend.repository.WalletRepository;
import com.laviab.backend.service.admin.StoreSettingsService;
import com.laviab.backend.service.catalogue.ProductOfferService;
import org.springframework.core.env.Environment;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import com.laviab.backend.entity.User;
import com.laviab.backend.repository.UserRepository;
import com.laviab.backend.enums.UserRole;
import java.util.Locale;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Service
@Transactional(readOnly = true)
public class OrderPricingService {

    private static final BigDecimal ZERO =
            new BigDecimal("0.00");

    private static final BigDecimal ONE_HUNDRED =
            new BigDecimal("100.00");

    private final CartItemRepository cartItemRepository;
    private final ProductVariantRepository productVariantRepository;
    private final ProductOfferService productOfferService;
    private final PromotionRepository promotionRepository;
    private final WalletRepository walletRepository;
    private final UserAddressRepository userAddressRepository;
    private final BusinessApplicationRepository businessApplicationRepository;
    private final Environment environment;
    private final UserRepository userRepository;
    private final PromotionRedemptionService promotionRedemptionService;
    private final StoreSettingsService storeSettingsService;
    private final ProductRepository productRepository;

    public OrderPricingService(
            CartItemRepository cartItemRepository,
            ProductVariantRepository productVariantRepository,
            ProductOfferService productOfferService,
            PromotionRepository promotionRepository,
            WalletRepository walletRepository,
            UserAddressRepository userAddressRepository,
            BusinessApplicationRepository businessApplicationRepository,
            Environment environment,
            UserRepository userRepository,
            PromotionRedemptionService promotionRedemptionService,
            StoreSettingsService storeSettingsService,
            ProductRepository productRepository
    ) {
        this.cartItemRepository = cartItemRepository;
        this.userRepository=userRepository;
        this.promotionRedemptionService = promotionRedemptionService;
        this.storeSettingsService = storeSettingsService;
        this.productRepository = productRepository;
        this.productVariantRepository = productVariantRepository;
        this.productOfferService = productOfferService;
        this.promotionRepository = promotionRepository;
        this.walletRepository = walletRepository;
        this.userAddressRepository = userAddressRepository;
        this.businessApplicationRepository = businessApplicationRepository;
        this.environment = environment;
    }

    public OrderPricingResponse calculatePricing(
            Long userId,
            OrderCheckoutRequest request
    ) {
        if (userId == null || request == null
                || request.getAddressId() == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid checkout pricing request"
            );
        }

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "User not found"
                ));
        boolean merchant = user.getRoles().stream()
                .anyMatch(role -> UserRole.MERCHANT.name()
                        .equalsIgnoreCase(role.getName()));

        UserAddress address = userAddressRepository
                .findByUser_IdAndIdAndActiveTrue(
                        userId,
                        request.getAddressId()
                )
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Please select a valid delivery address"
                ));

        StoreSettings settings = storeSettingsService.getEntity();
        validateConfiguration(settings, address);

        boolean intraState = settings.getTaxSellerState().trim()
                .equalsIgnoreCase(address.getState().trim());

        List<CartItem> cartItems;
        if (request.getItems() != null && !request.getItems().isEmpty()) {
            cartItems = new ArrayList<>();
            long syntheticId = -1L;
            for (OrderCheckoutRequest.BuyNowItem buyItem : request.getItems()) {
                if (buyItem == null || buyItem.productId() == null) continue;
                Product product = productRepository.findById(buyItem.productId())
                        .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Product not found"));
                CartItem synthetic = new CartItem();
                synthetic.setId(syntheticId--);
                synthetic.setUser(user);
                synthetic.setProduct(product);
                Long resolvedVariantId = buyItem.variantId();
                if (resolvedVariantId == null && Boolean.TRUE.equals(product.getHasVariants())) {
                    resolvedVariantId = productVariantRepository.findByProductIdOrderByIdAsc(product.getId())
                            .stream()
                            .filter(v -> Boolean.TRUE.equals(v.getActive()) && Boolean.TRUE.equals(v.getAvailableForSale()))
                            .findFirst()
                            .map(ProductVariant::getId)
                            .orElse(null);
                }
                synthetic.setVariantId(resolvedVariantId);
                synthetic.setQuantity(buyItem.quantity() == null || buyItem.quantity() <= 0 ? 1 : buyItem.quantity());
                cartItems.add(synthetic);
            }
        } else {
            cartItems = cartItemRepository.findByUserIdOrderByIdAsc(userId);
        }

        if (cartItems.isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Your cart is empty"
            );
        }

        List<OrderPricingResponse.ItemPricing> items =
                new ArrayList<>();

        List<BigDecimal> itemTaxRates =
                new ArrayList<>();

        BigDecimal mrpTotal = ZERO;
        BigDecimal productDiscountTotal = ZERO;
        BigDecimal subtotal = ZERO;

        boolean hasChargeableProduct = false;

        for (CartItem cartItem : cartItems) {

            Product product = cartItem.getProduct();

            if (product == null
                    || !Boolean.TRUE.equals(product.getActive())
                    || !Boolean.TRUE.equals(product.getAvailableForSale())) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "A product in your cart is unavailable"
                );
            }

            String buyerGstin = merchant
                    ? businessApplicationRepository.findByUserId(user.getId())
                            .or(() -> businessApplicationRepository.findByEmail(user.getEmail()))
                            .map(BusinessApplication::getGstin)
                            .orElse(null)
                    : null;

            if (merchant
                    && buyerGstin != null
                    && !buyerGstin.isBlank()
                    && (product.getHsnCode() == null
                    || product.getHsnCode().isBlank())) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "A GST invoice requires an HSN code for "
                                + product.getName()
                                + ". Please contact the store before checkout."
                );
            }

            Integer quantity = cartItem.getQuantity();

            if (quantity == null || quantity <= 0) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Invalid product quantity"
                );
            }

            ProductVariant variant = null;
            Long variantId = cartItem.getVariantId();

            if (Boolean.TRUE.equals(product.getHasVariants())) {

                if (variantId == null) {
                    throw new ResponseStatusException(
                            HttpStatus.BAD_REQUEST,
                            "Please select a product variant"
                    );
                }

                variant = productVariantRepository
                        .findById(variantId)
                        .orElseThrow(() -> new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Selected product variant was not found"
                        ));

                if (variant.getProduct() == null
                        || !variant.getProduct().getId()
                        .equals(product.getId())
                        || !Boolean.TRUE.equals(variant.getActive())
                        || !Boolean.TRUE.equals(
                                variant.getAvailableForSale())) {
                    throw new ResponseStatusException(
                            HttpStatus.CONFLICT,
                            "Selected product variant is unavailable"
                    );
                }

                validateStock(
                        variant.getStockQuantity(),
                        quantity
                );

            } else {

                if (variantId != null) {
                    throw new ResponseStatusException(
                            HttpStatus.BAD_REQUEST,
                            "This product does not support variants"
                    );
                }

                validateStock(
                        product.getStockQuantity(),
                        quantity
                );
            }

            validateOrderQuantity(
                    product,
                    variant,
                    quantity,
                    merchant
            );

            if (!Boolean.TRUE.equals(product.getFreeDelivery())) {
                hasChargeableProduct = true;
            }

            BigDecimal sellingPrice = variant != null
                    ? variant.getSellingPrice()
                    : product.getSellingPrice();

            BigDecimal mrp = variant != null
                    ? variant.getMrp()
                    : product.getMrp();

            if (sellingPrice == null
                    || sellingPrice.signum() <= 0) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Product selling price is not configured"
                );
            }

            sellingPrice = money(sellingPrice);

            if (mrp == null || mrp.signum() <= 0) {
                mrp = sellingPrice;
            }

            mrp = money(mrp);

            if (mrp.compareTo(sellingPrice) < 0) {
                mrp = sellingPrice;
            }

            ProductOffer offer = productOfferService
                    .findApplicableOffer(
                            product.getId(),
                            variantId
                    )
                    .orElse(null);

            BigDecimal unitDiscount =
                    productOfferService.calculateDiscount(
                            sellingPrice,
                            offer
                    );

            BigDecimal finalUnitPrice = money(
                    sellingPrice.subtract(unitDiscount)
            );

            BigDecimal lineMrp = money(
                    mrp.multiply(BigDecimal.valueOf(quantity))
            );

            BigDecimal lineSubtotal = money(
                    finalUnitPrice.multiply(
                            BigDecimal.valueOf(quantity)
                    )
            );

            BigDecimal lineProductDiscount = money(
                    lineMrp.subtract(lineSubtotal).max(ZERO)
            );

            OrderPricingResponse.ItemPricing item =
                    new OrderPricingResponse.ItemPricing();

            item.setCartItemId(cartItem.getId());
            item.setProductId(product.getId());
            item.setVariantId(variantId);
            item.setProductName(product.getName());

            item.setVariantName(
                    variant != null
                            ? variant.getVariantName()
                            : null
            );

            item.setQuantity(quantity);
            item.setMrp(mrp);
            item.setUnitPrice(finalUnitPrice);
            item.setProductDiscountAmount(lineProductDiscount);
            item.setCouponDiscountAmount(ZERO);
            item.setLineSubtotal(lineSubtotal);
            item.setLineTotal(lineSubtotal);

            items.add(item);
            itemTaxRates.add(getTaxRate(product));

            mrpTotal = mrpTotal.add(lineMrp);
            productDiscountTotal =
                    productDiscountTotal.add(lineProductDiscount);

            subtotal = subtotal.add(lineSubtotal);
        }

        mrpTotal = money(mrpTotal);
        productDiscountTotal = money(productDiscountTotal);
        subtotal = money(subtotal);

        Promotion promotion = findCoupon(
                request.getCouponCode()
        );

        BigDecimal couponDiscount = ZERO;
        boolean couponFreeShipping = false;
        String appliedCouponCode = null;

        if (promotion != null) {

               validateCoupon(promotion, subtotal);

    promotionRedemptionService.validateAvailability(
            userId,
            promotion
    );

            appliedCouponCode = promotion.getCouponCode();

            if (promotion.getPromotionType()
                    == Promotion.PromotionType.FREE_SHIPPING) {

                couponFreeShipping = true;

            } else {

                couponDiscount = calculateCouponDiscount(
                        promotion,
                        subtotal
                );

                allocateCouponDiscount(
                        items,
                        couponDiscount,
                        subtotal
                );
            }
        }

        BigDecimal merchandiseTotal = money(
                subtotal.subtract(couponDiscount)
        );

        boolean freeShipping = !settings.isShippingEnabled()
                || !hasChargeableProduct
                || couponFreeShipping;

        BigDecimal shippingCharge = ZERO;

        if (settings.isShippingEnabled() && !freeShipping) {
            shippingCharge = money(settings.getStandardShippingCharge());
        }

        TaxBreakdown tax = calculateTax(
                items,
                itemTaxRates,
                shippingCharge,
                intraState,
                settings
        );

        BigDecimal totalAmount = money(
                merchandiseTotal.add(shippingCharge)
        );

        if (!settings.isTaxInclusive()) {
            totalAmount = money(
                    totalAmount.add(tax.taxAmount)
            );
        }

        Wallet wallet = walletRepository
                .findByUser_Id(userId)
                .orElse(null);

        BigDecimal spendableBalance = ZERO;

        if (wallet != null
                && wallet.getStatus() == WalletStatus.ACTIVE) {
            spendableBalance = money(
                    wallet.getSpendableBalance()
            );
        }

        BigDecimal requestedWalletAmount =
                request.getWalletAmountToUse() == null
                        ? ZERO
                        : money(request.getWalletAmountToUse());

        if (requestedWalletAmount.signum() < 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Wallet amount cannot be negative"
            );
        }

        if (requestedWalletAmount.compareTo(spendableBalance) > 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Insufficient spendable wallet balance"
            );
        }

        BigDecimal walletAmountUsed = money(
                requestedWalletAmount.min(totalAmount)
        );

        OrderPricingResponse response =
                new OrderPricingResponse();

        response.setMrpTotal(mrpTotal);
        response.setProductDiscountAmount(
                productDiscountTotal
        );
        response.setSubtotal(subtotal);

        response.setCouponCode(appliedCouponCode);
        response.setCouponDiscountAmount(couponDiscount);

        response.setShippingCharge(shippingCharge);
        response.setFreeShipping(freeShipping);

        response.setTaxInclusive(settings.isTaxInclusive());
        response.setTaxableAmount(tax.taxableAmount);
        response.setCgstAmount(tax.cgstAmount);
        response.setSgstAmount(tax.sgstAmount);
        response.setIgstAmount(tax.igstAmount);
        response.setTaxAmount(tax.taxAmount);

        response.setTotalAmount(totalAmount);

        response.setWalletBalance(spendableBalance);
        response.setWalletAmountUsed(walletAmountUsed);

        response.setRemainingAmount(
                money(totalAmount.subtract(walletAmountUsed))
        );

        response.setPaymentMethod(request.getPaymentMethod());
        response.setItems(items);

        return response;
    }

    private void validateStock(
            Integer availableStock,
            Integer requestedQuantity
    ) {
        int stock = availableStock == null ? 0 : availableStock;

        if (stock < requestedQuantity) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Insufficient stock for one or more cart items"
            );
        }
    }

    private void validateOrderQuantity(
            Product product,
            ProductVariant variant,
            int quantity,
            boolean merchant
    ) {
        Integer minimum = variant == null
                ? (merchant
                        ? product.getMerchantMinOrderQuantity()
                        : product.getCustomerMinOrderQuantity())
                : (merchant
                        ? variant.getMerchantMinOrderQuantity()
                        : variant.getCustomerMinOrderQuantity());

        Integer maximum = variant == null
                ? (merchant
                        ? product.getMerchantMaxOrderQuantity()
                        : product.getCustomerMaxOrderQuantity())
                : (merchant
                        ? variant.getMerchantMaxOrderQuantity()
                        : variant.getCustomerMaxOrderQuantity());

        if (minimum == null) {
            minimum = merchant ? 10 : 1;
        }

        if (quantity < minimum ||
                (maximum != null && quantity > maximum)) {
            String limitMessage = maximum == null
                    ? "at least " + minimum
                    : "between " + minimum + " and " + maximum;
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Order quantity for " + product.getName()
                            + " must be " + limitMessage
            );
        }
    }

    private Promotion findCoupon(String couponCode) {

        if (couponCode == null || couponCode.isBlank()) {
            return null;
        }

        return promotionRepository
                .findByCouponCodeIgnoreCase(couponCode.trim())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Invalid coupon code"
                ));
    }

    private void validateCoupon(
            Promotion promotion,
            BigDecimal subtotal
    ) {
        LocalDateTime now = LocalDateTime.now();

        if (!Boolean.TRUE.equals(promotion.getActive())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "This coupon is inactive"
            );
        }

        if (promotion.getStartAt() != null
                && promotion.getStartAt().isAfter(now)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "This coupon is not active yet"
            );
        }

        if (promotion.getEndAt() != null
                && promotion.getEndAt().isBefore(now)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "This coupon has expired"
            );
        }

        if (promotion.getMinOrderAmount() != null
                && subtotal.compareTo(
                        promotion.getMinOrderAmount()
                ) < 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Minimum order amount for this coupon is not met"
            );
        }

        if (promotion.getPromotionType()
                == Promotion.PromotionType.DISCOUNT) {

            if (promotion.getDiscountType() == null
                    || promotion.getDiscountValue() == null
                    || promotion.getDiscountValue().signum() <= 0) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Coupon discount is not configured correctly"
                );
            }

            if (promotion.getDiscountType()
                    == Promotion.DiscountType.PERCENTAGE
                    && promotion.getDiscountValue()
                    .compareTo(ONE_HUNDRED) > 0) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Coupon percentage cannot exceed 100"
                );
            }

        } else if (promotion.getPromotionType()
                != Promotion.PromotionType.FREE_SHIPPING) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "This promotion cannot be used as a coupon"
            );
        }
    }

    private BigDecimal calculateCouponDiscount(
            Promotion promotion,
            BigDecimal subtotal
    ) {
        BigDecimal discount;

        if (promotion.getDiscountType()
                == Promotion.DiscountType.PERCENTAGE) {

            discount = subtotal
                    .multiply(promotion.getDiscountValue())
                    .divide(
                            ONE_HUNDRED,
                            2,
                            RoundingMode.HALF_UP
                    );

        } else {

            discount = promotion.getDiscountValue();
        }

        return money(
                discount.min(subtotal).max(ZERO)
        );
    }

    private void allocateCouponDiscount(
            List<OrderPricingResponse.ItemPricing> items,
            BigDecimal couponDiscount,
            BigDecimal subtotal
    ) {
        if (couponDiscount.signum() <= 0
                || subtotal.signum() <= 0
                || items.isEmpty()) {
            return;
        }

        BigDecimal allocated = ZERO;

        for (int i = 0; i < items.size(); i++) {

            OrderPricingResponse.ItemPricing item = items.get(i);

            BigDecimal remaining = money(
                    couponDiscount.subtract(allocated)
            );

            BigDecimal itemDiscount;

            if (i == items.size() - 1) {

                itemDiscount = remaining.min(
                        item.getLineSubtotal()
                );

            } else {

                itemDiscount = money(
                        couponDiscount
                                .multiply(item.getLineSubtotal())
                                .divide(
                                        subtotal,
                                        2,
                                        RoundingMode.HALF_UP
                                )
                );

                itemDiscount = itemDiscount
                        .min(remaining)
                        .min(item.getLineSubtotal());

                allocated = allocated.add(itemDiscount);
            }

            item.setCouponDiscountAmount(itemDiscount);

            item.setLineTotal(
                    money(
                            item.getLineSubtotal()
                                    .subtract(itemDiscount)
                    )
            );
        }
    }

    private BigDecimal getTaxRate(Product product) {
        return storeSettingsService.resolveHsnTaxRate(product.getHsnCode());
    }

    private TaxBreakdown calculateTax(
            List<OrderPricingResponse.ItemPricing> items,
            List<BigDecimal> itemTaxRates,
            BigDecimal shippingCharge,
            boolean intraState,
            StoreSettings settings
    ) {
        TaxBreakdown result = new TaxBreakdown();

        for (int i = 0; i < items.size(); i++) {
            OrderPricingResponse.ItemPricing item = items.get(i);

            result.add(
                    extractTax(
                            item.getLineTotal(),
                            itemTaxRates.get(i),
                            intraState,
                            settings.isTaxInclusive()
                    )
            );
        }

        if (shippingCharge.signum() > 0) {
            result.add(
                    extractTax(
                            shippingCharge,
                            settings.getShippingTaxRatePercent(),
                            intraState,
                            settings.isTaxInclusive()
                    )
            );
        }

        result.round();

        return result;
    }

    private TaxBreakdown extractTax(
            BigDecimal grossAmount,
            BigDecimal rate,
            boolean intraState,
            boolean taxInclusive
    ) {
        TaxBreakdown result = new TaxBreakdown();

        BigDecimal taxableAmount;
        BigDecimal taxAmount;

        if (taxInclusive) {

            taxableAmount = grossAmount
                    .multiply(ONE_HUNDRED)
                    .divide(
                            ONE_HUNDRED.add(rate),
                            2,
                            RoundingMode.HALF_UP
                    );

            taxAmount = money(
                    grossAmount.subtract(taxableAmount)
            );

        } else {

            taxableAmount = money(grossAmount);

            taxAmount = money(
                    taxableAmount
                            .multiply(rate)
                            .divide(
                                    ONE_HUNDRED,
                                    2,
                                    RoundingMode.HALF_UP
                            )
            );
        }

        result.taxableAmount = money(taxableAmount);
        result.taxAmount = money(taxAmount);

        if (intraState) {

            result.cgstAmount = money(
                    taxAmount.divide(
                            new BigDecimal("2"),
                            2,
                            RoundingMode.HALF_UP
                    )
            );

            result.sgstAmount = money(
                    taxAmount.subtract(result.cgstAmount)
            );

        } else {

            result.igstAmount = taxAmount;
        }

        return result;
    }

    private void validateConfiguration(StoreSettings settings, UserAddress address) {

        if (settings.getTaxSellerState() == null || settings.getTaxSellerState().isBlank()) {
            throw new IllegalStateException(
                    "Set seller state in Store Settings"
            );
        }

        if (address.getState() == null
                || address.getState().isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Delivery address must contain a state"
            );
        }

        validateTaxRate(
                settings.getDefaultTaxRatePercent(),
                "defaultTaxRatePercent"
        );

        validateTaxRate(
                settings.getShippingTaxRatePercent(),
                "shippingTaxRatePercent"
        );

        if (settings.getStandardShippingCharge() == null
                || settings.getStandardShippingCharge().signum() < 0) {
            throw new IllegalStateException(
                    "Invalid standard shipping charge configuration"
            );
        }

        if (!settings.isTaxInclusive()) {
            throw new IllegalStateException(
                    "Product MRP and selling prices must be GST inclusive"
            );
        }
    }

    private void validateTaxRate(
            BigDecimal rate,
            String propertyName
    ) {
        if (rate == null
                || rate.signum() < 0
                || rate.compareTo(ONE_HUNDRED) > 0) {
            throw new IllegalStateException(
                    "Invalid tax rate configuration: " + propertyName
            );
        }
    }

    private BigDecimal money(BigDecimal amount) {
        if (amount == null) {
            return ZERO;
        }

        return amount.setScale(
                2,
                RoundingMode.HALF_UP
        );
    }

    private static class TaxBreakdown {

        private BigDecimal taxableAmount = ZERO;
        private BigDecimal cgstAmount = ZERO;
        private BigDecimal sgstAmount = ZERO;
        private BigDecimal igstAmount = ZERO;
        private BigDecimal taxAmount = ZERO;

        private void add(TaxBreakdown other) {
            taxableAmount = taxableAmount.add(
                    other.taxableAmount
            );

            cgstAmount = cgstAmount.add(
                    other.cgstAmount
            );

            sgstAmount = sgstAmount.add(
                    other.sgstAmount
            );

            igstAmount = igstAmount.add(
                    other.igstAmount
            );

            taxAmount = taxAmount.add(
                    other.taxAmount
            );
        }

        private void round() {
            taxableAmount = taxableAmount.setScale(
                    2,
                    RoundingMode.HALF_UP
            );

            cgstAmount = cgstAmount.setScale(
                    2,
                    RoundingMode.HALF_UP
            );

            sgstAmount = sgstAmount.setScale(
                    2,
                    RoundingMode.HALF_UP
            );

            igstAmount = igstAmount.setScale(
                    2,
                    RoundingMode.HALF_UP
            );

            taxAmount = taxAmount.setScale(
                    2,
                    RoundingMode.HALF_UP
            );
        }
    }


public OrderPricingResponse previewCheckout(
        String email,
        OrderCheckoutRequest request
) {
    User user = userRepository.findByEmail(
            email.trim().toLowerCase(Locale.ROOT)
    ).orElseThrow(() -> new ResponseStatusException(
            HttpStatus.NOT_FOUND,
            "User not found"
    ));

    return calculatePricing(user.getId(), request);
}

}
