
package com.laviab.backend.service.customer;

import com.laviab.backend.dto.request.OrderCheckoutRequest;
import com.laviab.backend.dto.response.OrderPricingResponse;
import com.laviab.backend.dto.response.OrderResponse;
import com.laviab.backend.entity.*;
import com.laviab.backend.enums.UserRole;
import com.laviab.backend.enums.WalletStatus;
import com.laviab.backend.enums.WalletTransactionType;
import com.laviab.backend.repository.*;
import com.laviab.backend.service.admin.StoreSettingsService;
import org.springframework.core.env.Environment;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

@Service
public class OrderCheckoutService {

    private static final BigDecimal ZERO = new BigDecimal("0.00");
    private static final BigDecimal HUNDRED = new BigDecimal("100.00");

    private final UserRepository userRepository;
    private final UserAddressRepository addressRepository;
    private final CartItemRepository cartItemRepository;
    private final ProductRepository productRepository;
    private final ProductVariantRepository variantRepository;
    private final OrderRepository orderRepository;
    private final WalletRepository walletRepository;
    private final WalletTransactionRepository walletTransactionRepository;
    private final PromotionRepository promotionRepository;
    private final BusinessApplicationRepository businessApplicationRepository;
    private final OrderPricingService pricingService;
    private final Environment environment;
    private final OrderQueryService orderQueryService;
    private final InventoryReservationService inventoryReservationService;
    private final PromotionRedemptionService promotionRedemptionService;
    private final WalletOrderReservationService walletOrderReservationService;
    private final PaymentTransactionService paymentTransactionService;
    private final StoreSettingsService storeSettingsService;

    public OrderCheckoutService(
            UserRepository userRepository,
            UserAddressRepository addressRepository,
            CartItemRepository cartItemRepository,
            ProductRepository productRepository,
            ProductVariantRepository variantRepository,
            OrderRepository orderRepository,
            WalletRepository walletRepository,
            WalletTransactionRepository walletTransactionRepository,
            PromotionRepository promotionRepository,
            BusinessApplicationRepository businessApplicationRepository,
            OrderPricingService pricingService,
            Environment environment,
            InventoryReservationService inventoryReservationService,
            OrderQueryService orderQueryService,
            PromotionRedemptionService promotionRedemptionService,
            WalletOrderReservationService walletOrderReservationService,
            PaymentTransactionService paymentTransactionService,
            StoreSettingsService storeSettingsService
    ) {
        this.userRepository = userRepository;
        this.orderQueryService = orderQueryService;
        this.addressRepository = addressRepository;
        this.inventoryReservationService = inventoryReservationService;
        this.cartItemRepository = cartItemRepository;
        this.productRepository = productRepository;
        this.variantRepository = variantRepository;
        this.orderRepository = orderRepository;
        this.promotionRedemptionService = promotionRedemptionService;
        this.walletOrderReservationService = walletOrderReservationService;
        this.paymentTransactionService = paymentTransactionService;
        this.storeSettingsService = storeSettingsService;
        this.walletRepository = walletRepository;
        this.walletTransactionRepository = walletTransactionRepository;
        this.promotionRepository = promotionRepository;
        this.businessApplicationRepository = businessApplicationRepository;
        this.pricingService = pricingService;
        this.environment = environment;
    }

    @Transactional
    public OrderResponse checkout(
            String email,
            OrderCheckoutRequest request
    ) {
        User user = findUser(email);

        if (request == null || request.getAddressId() == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Please select a delivery address"
            );
        }

        String requestedMethod = request.getPaymentMethod();

        if (requestedMethod == null ||
                !List.of("RAZORPAY", "WALLET", "COD")
                        .contains(requestedMethod.toUpperCase(Locale.ROOT))) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Select a valid payment method"
            );
        }

        requestedMethod = requestedMethod.toUpperCase(Locale.ROOT);

        UserAddress address = addressRepository
                .findByUser_IdAndIdAndActiveTrue(
                        user.getId(),
                        request.getAddressId()
                )
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Selected delivery address is invalid"
                ));

        if ("WALLET".equals(requestedMethod)) {
            request.setWalletAmountToUse(
                    pricingService.calculatePricing(user.getId(), request)
                            .getTotalAmount()
            );
        }

        OrderPricingResponse pricing =
                pricingService.calculatePricing(user.getId(), request);

        BigDecimal total = money(pricing.getTotalAmount());
        BigDecimal walletAmount = money(pricing.getWalletAmountUsed());
        BigDecimal remaining = money(total.subtract(walletAmount));

        if (total.signum() <= 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid order total"
            );
        }

        if ("WALLET".equals(requestedMethod) &&
                remaining.signum() > 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Your wallet balance is insufficient to pay the full order"
            );
        }

        if ("COD".equals(requestedMethod)) {
            validateCodAvailability(user.getId());
        }

        String collectionMethod;

        if (remaining.signum() == 0) {
            collectionMethod = "WALLET";
        } else {
            collectionMethod = requestedMethod;
        }

        if ("COD".equals(collectionMethod) &&
                walletAmount.signum() > 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Partial payment with Wallet and Cash on Delivery (COD) is not allowed"
            );
        }

        if ("WALLET".equals(collectionMethod) &&
                walletAmount.compareTo(total) != 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Wallet must cover the complete order"
            );
        }

        Order order = new Order();
        order.setOrderNumber(generateOrderNumber());
        order.setUser(user);
        order.setAddress(address);
        if (user.getRoles().stream()
                .anyMatch(role -> UserRole.MERCHANT.name()
                        .equalsIgnoreCase(role.getName()))) {
            businessApplicationRepository.findByUserId(user.getId())
                    .or(() -> businessApplicationRepository.findByEmail(user.getEmail()))
                    .ifPresent(app -> order.setBuyerGstin(app.getGstin()));
        }

        order.setOrderStatus("PLACED");
        order.setPaymentMethod(collectionMethod);
        order.setPaymentStatus(
                "WALLET".equals(collectionMethod) ? "PAID" : "PENDING"
        );
        order.setPaymentInstrument(request.getPaymentInstrument());
        order.setCurrency("INR");

        order.setMrpTotal(money(pricing.getMrpTotal()));
        order.setProductDiscountAmount(
                money(pricing.getProductDiscountAmount())
        );
        order.setSubtotal(money(pricing.getSubtotal()));

        if (pricing.getCouponCode() != null) {
            promotionRepository
                    .findByCouponCodeIgnoreCase(pricing.getCouponCode())
                    .ifPresent(order::setPromotion);
        }

        order.setCouponCode(pricing.getCouponCode());
        order.setCouponDiscountAmount(
                money(pricing.getCouponDiscountAmount())
        );

        order.setShippingCharge(money(pricing.getShippingCharge()));
        order.setFreeShipping(Boolean.TRUE.equals(pricing.getFreeShipping()));

        order.setTaxInclusive(Boolean.TRUE.equals(pricing.getTaxInclusive()));
        order.setTaxableAmount(money(pricing.getTaxableAmount()));
        order.setCgstAmount(money(pricing.getCgstAmount()));
        order.setSgstAmount(money(pricing.getSgstAmount()));
        order.setIgstAmount(money(pricing.getIgstAmount()));
        order.setTaxAmount(money(pricing.getTaxAmount()));

        order.setTotalAmount(total);
        order.setWalletAmountUsed(walletAmount);

        order.setRazorpayAmount(
                "RAZORPAY".equals(collectionMethod) ? remaining : ZERO
        );
        order.setCodAmount(
                "COD".equals(collectionMethod) ? remaining : ZERO
        );

        copyAddressSnapshot(order, address, user);
        order.setCustomerNote(request.getCustomerNote());

        boolean isBuyNow = request.getItems() != null && !request.getItems().isEmpty();
        List<CartItem> cartItems;
        if (isBuyNow) {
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
                synthetic.setVariantId(buyItem.variantId());
                synthetic.setQuantity(buyItem.quantity() == null || buyItem.quantity() <= 0 ? 1 : buyItem.quantity());
                cartItems.add(synthetic);
            }
        } else {
            cartItems = cartItemRepository.findByUserIdOrderByIdAscForUpdate(user.getId());
        }
        Map<Long, OrderPricingResponse.ItemPricing> pricingByCartItemId =
                new HashMap<>();

        for (OrderPricingResponse.ItemPricing pricedItem : pricing.getItems()) {
            if (pricedItem.getCartItemId() == null ||
                    pricingByCartItemId.putIfAbsent(
                            pricedItem.getCartItemId(),
                            pricedItem
                    ) != null) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Your cart changed. Please review checkout again"
                );
            }
        }

        if (cartItems.size() != pricingByCartItemId.size()) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Your cart changed. Please review checkout again"
            );
        }

        Order savedOrder = orderRepository.save(order);

        for (CartItem cartItem : cartItems) {
            OrderPricingResponse.ItemPricing pricedItem =
                    pricingByCartItemId.remove(cartItem.getId());

            if (pricedItem == null ||
                    !cartItem.getProduct().getId()
                            .equals(pricedItem.getProductId()) ||
                    !java.util.Objects.equals(
                            cartItem.getVariantId(),
                            pricedItem.getVariantId()
                    ) ||
                    !java.util.Objects.equals(
                            cartItem.getQuantity(),
                            pricedItem.getQuantity()
                    )) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Your cart changed. Please review checkout again"
                );
            }

            savedOrder.addItem(
                    createOrderItem(cartItem, pricedItem, address)
            );
        }

        if (!pricingByCartItemId.isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Your cart changed. Please review checkout again"
            );
        }

        savedOrder = orderRepository.saveAndFlush(savedOrder);

        inventoryReservationService.reserveOrderInventory(
                savedOrder.getId(),
                "RAZORPAY".equals(collectionMethod)
        );
        promotionRedemptionService.reserveForOrder(
                savedOrder,
                "RAZORPAY".equals(collectionMethod)
        );

        if ("RAZORPAY".equals(collectionMethod) &&
                walletAmount.signum() > 0) {
            walletOrderReservationService.reserveForOrder(savedOrder);
        }

        if (walletAmount.signum() > 0 &&
                !"RAZORPAY".equals(collectionMethod)) {
            debitWallet(user, savedOrder, walletAmount);
        }

        if ("WALLET".equals(collectionMethod)) {
            savedOrder.setPaidAt(LocalDateTime.now());
            orderRepository.save(savedOrder);
            paymentTransactionService.recordCreated(
                    "ORDER",
                    savedOrder.getId(),
                    savedOrder.getOrderNumber(),
                    user,
                    "WALLET",
                    "WALLET",
                    null,
                    savedOrder.getTotalAmount(),
                    savedOrder.getWalletAmountUsed(),
                    ZERO,
                    "PAID"
            );
        } else if ("COD".equals(collectionMethod)) {
            paymentTransactionService.recordCreated(
                    "ORDER",
                    savedOrder.getId(),
                    savedOrder.getOrderNumber(),
                    user,
                    walletAmount.signum() > 0 ? "WALLET_COD" : "COD",
                    "NONE",
                    null,
                    savedOrder.getTotalAmount(),
                    savedOrder.getWalletAmountUsed(),
                    savedOrder.getRazorpayAmount(),
                    "PENDING"
            );
        }

        if (!"RAZORPAY".equals(collectionMethod)) {
            if (!isBuyNow) {
            cartItemRepository.deleteAll(cartItems);
        }
        }

        return orderResponse(savedOrder);
    }

    private OrderItem createOrderItem(
            CartItem cartItem,
            OrderPricingResponse.ItemPricing pricing,
            UserAddress address
    ) {
        Product product = cartItem.getProduct();

        if (product == null ||
                !cartItem.getId().equals(pricing.getCartItemId()) ||
                !product.getId().equals(pricing.getProductId())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Cart contents changed. Please try again"
            );
        }

        OrderItem item = new OrderItem();
        item.setProduct(product);
        item.setVariantId(cartItem.getVariantId());
        item.setSourceCartItemId(cartItem.getId());

        item.setPriceSource(
                cartItem.getVariantId() == null
                        ? OrderItem.PriceSource.GLOBAL_PRODUCT
                        : OrderItem.PriceSource.VARIANT
        );

        item.setProductName(product.getName());
        item.setProductSku(product.getSku());
        item.setHsnCode(product.getHsnCode());

        item.setQuantity(cartItem.getQuantity());
        item.setMrp(money(pricing.getMrp()));
        item.setUnitPrice(money(pricing.getUnitPrice()));
        item.setProductDiscountAmount(
                money(pricing.getProductDiscountAmount())
        );
        item.setCouponDiscountAmount(
                money(pricing.getCouponDiscountAmount())
        );
        item.setLineSubtotal(money(pricing.getLineSubtotal()));
        item.setLineTotal(money(pricing.getLineTotal()));

        item.setReturnable(Boolean.TRUE.equals(product.getReturnable()));
        item.setReturnWindowDays(
                product.getReturnWindowDays() == null
                        ? 0
                        : product.getReturnWindowDays()
        );

        if (cartItem.getVariantId() != null) {
            ProductVariant variant = variantRepository
                    .findById(cartItem.getVariantId())
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.CONFLICT,
                            "Selected variant is no longer available"
                    ));

            if (variant.getProduct() == null ||
                    !variant.getProduct().getId().equals(product.getId())) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Selected variant does not belong to this product"
                );
            }

            item.setVariantName(variant.getVariantName());
            item.setVariantSku(variant.getSku());
        }

        item.setSizeLabel(cartItem.getSizeLabel());

        applyItemTax(item, product, address);

        return item;
    }

    private void applyItemTax(
            OrderItem item,
            Product product,
            UserAddress address
    ) {
        String hsn = product.getHsnCode();
        BigDecimal rate = storeSettingsService.resolveHsnTaxRate(hsn);

        if (rate == null || rate.signum() < 0 ||
                rate.compareTo(HUNDRED) > 0) {
            throw new IllegalStateException(
                    "Invalid tax configuration for order item"
            );
        }

        BigDecimal gross = money(item.getLineTotal());
        BigDecimal taxable = gross.multiply(HUNDRED)
                .divide(HUNDRED.add(rate), 2, RoundingMode.HALF_UP);
        BigDecimal tax = money(gross.subtract(taxable));

        item.setTaxableAmount(taxable);
        item.setTaxAmount(tax);

        String sellerState = storeSettingsService.getEntity().getTaxSellerState();
        if (sellerState == null) {
            sellerState = "";
        }

        if (sellerState.equalsIgnoreCase(address.getState())) {
            BigDecimal cgst = money(
                    tax.divide(new BigDecimal("2"), 2, RoundingMode.HALF_UP)
            );

            item.setCgstAmount(cgst);
            item.setSgstAmount(money(tax.subtract(cgst)));
            item.setIgstAmount(ZERO);
        } else {
            item.setCgstAmount(ZERO);
            item.setSgstAmount(ZERO);
            item.setIgstAmount(tax);
        }
    }

    private void validateCodAvailability(Long userId) {
        List<CartItem> cartItems = cartItemRepository.findByUserId(userId);

        for (CartItem cartItem : cartItems) {
            Product product = cartItem.getProduct();

            if (product == null ||
                    !Boolean.TRUE.equals(product.getCodAvailable())) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Cash on delivery is not available for every product in your cart"
                );
            }
        }
    }

    private void copyAddressSnapshot(
            Order order,
            UserAddress address,
            User user
    ) {
        order.setShippingName(address.getFullName());
        order.setShippingPhone(address.getPhone());
        order.setShippingEmail(user.getEmail());
        order.setShippingAddressLine1(address.getAddressLine1());
        order.setShippingAddressLine2(address.getAddressLine2());
        order.setShippingLandmark(address.getLandmark());
        order.setShippingCity(address.getCity());
        order.setShippingState(address.getState());
        order.setShippingPostalCode(address.getPostalCode());
        order.setShippingCountry(address.getCountry());
    }

    private void debitWallet(
            User user,
            Order order,
            BigDecimal amount
    ) {
        Wallet wallet = walletRepository.findByUser_Id(user.getId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Wallet not found"
                ));

        wallet = walletRepository.findByIdForUpdate(wallet.getId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Wallet is unavailable"
                ));

        if (wallet.getStatus() != WalletStatus.ACTIVE ||
                wallet.getSpendableBalance().compareTo(amount) < 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Insufficient spendable wallet balance"
            );
        }

        String idempotencyKey = "ORDER:" + order.getOrderNumber() + ":WALLET";

        if (walletTransactionRepository
                .findByIdempotencyKey(idempotencyKey).isPresent()) {
            return;
        }

        BigDecimal before = wallet.getBalance();
        BigDecimal after = money(before.subtract(amount));

        wallet.setBalance(after);
        walletRepository.save(wallet);

        WalletTransaction transaction = new WalletTransaction();
        transaction.setWallet(wallet);
        transaction.setTransactionType(WalletTransactionType.PURCHASE);
        transaction.setAmount(amount);
        transaction.setBalanceBefore(before);
        transaction.setBalanceAfter(after);
        transaction.setReferenceType("ORDER");
        transaction.setReferenceId(order.getOrderNumber());
        transaction.setIdempotencyKey(idempotencyKey);
        transaction.setDescription("Wallet contribution for order " +
                order.getOrderNumber());

        walletTransactionRepository.save(transaction);
    }

    private User findUser(String email) {
        return userRepository.findByEmail(
                email.trim().toLowerCase(Locale.ROOT)
        ).orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND,
                "User not found"
        ));
    }

    private String generateOrderNumber() {
        return "ORD-" + System.currentTimeMillis() + "-"
                + UUID.randomUUID().toString()
                .substring(0, 6).toUpperCase(Locale.ROOT);
    }

    private BigDecimal money(BigDecimal value) {
        return value == null
                ? ZERO
                : value.setScale(2, RoundingMode.HALF_UP);
    }

   private OrderResponse orderResponse(Order order) {
    return orderQueryService.toResponse(order);
}
}
