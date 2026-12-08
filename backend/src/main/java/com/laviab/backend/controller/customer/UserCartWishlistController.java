package com.laviab.backend.controller.customer;

import com.laviab.backend.entity.CartItem;
import com.laviab.backend.entity.Product;
import com.laviab.backend.entity.ProductVariant;
import com.laviab.backend.entity.User;
import com.laviab.backend.entity.WishlistItem;
import com.laviab.backend.repository.CartItemRepository;
import com.laviab.backend.repository.ProductRepository;
import com.laviab.backend.repository.ProductVariantRepository;
import com.laviab.backend.repository.UserRepository;
import com.laviab.backend.repository.WishlistItemRepository;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;

import java.math.BigDecimal;
import java.util.*;

@RestController
@RequestMapping("/api/store")
public class UserCartWishlistController {

    private final CartItemRepository cartItemRepository;
    private final WishlistItemRepository wishlistItemRepository;
    private final UserRepository userRepository;
    private final ProductRepository productRepository;
    private final ProductVariantRepository productVariantRepository;

    public UserCartWishlistController(
        CartItemRepository cartItemRepository,
        WishlistItemRepository wishlistItemRepository,
        UserRepository userRepository,
        ProductRepository productRepository,
        ProductVariantRepository productVariantRepository
    ) {
        this.cartItemRepository = cartItemRepository;
        this.wishlistItemRepository = wishlistItemRepository;
        this.userRepository = userRepository;
        this.productRepository = productRepository;
        this.productVariantRepository = productVariantRepository;
    }

    // ---------------- CART ----------------

    @GetMapping("/cart")
    @Transactional(readOnly = true)
    public ResponseEntity<List<Map<String, Object>>> getCart(
        @AuthenticationPrincipal UserDetails userDetails
    ) {
        User user = getUser(userDetails);

        List<CartItem> items = cartItemRepository.findByUserId(user.getId());
        List<Map<String, Object>> response = new ArrayList<>();

        for (CartItem item : items) {
            Product product = item.getProduct();

            Map<String, Object> map = new LinkedHashMap<>();

            map.put("cartItemId", item.getId());
            map.put("id", product.getId());
            map.put("name", product.getName());
            map.put("variantId", item.getVariantId());
            map.put("size", item.getSizeLabel());
            map.put("q", item.getQuantity());

            // Always return the current backend price.
            map.put("price", resolveCurrentPrice(product, item.getVariantId()));

            response.add(map);
        }

        return ResponseEntity.ok(response);
    }

    @PostMapping("/cart/sync")
    @Transactional
    public synchronized ResponseEntity<Void> syncCart(
        @AuthenticationPrincipal UserDetails userDetails,
        @RequestBody(required = false) List<Map<String, Object>> cartList
    ) {
        User user = getUser(userDetails);

        List<CartItem> existingItems =
            cartItemRepository.findByUserId(user.getId());

        Map<String, CartItem> existingMap = new HashMap<>();

        for (CartItem item : existingItems) {
            existingMap.put(
                buildCartKey(
                    item.getProduct().getId(),
                    item.getVariantId(),
                    item.getSizeLabel()
                ),
                item
            );
        }

        Set<String> incomingKeys = new HashSet<>();

        if (cartList != null) {
            for (Map<String, Object> entry : cartList) {

                Long productId = readLong(entry.get("id"), "Product ID");
                Long variantId = readOptionalLong(entry.get("variantId"));

                int quantity = readQuantity(entry.get("q"));

                Product product = productRepository.findById(productId)
                    .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Product not found: " + productId
                    ));

                validateProduct(product);
                if (variantId == null
                    && Boolean.TRUE.equals(product.getHasVariants())) {
                    String requestedSize = entry.get("size") == null
                        ? ""
                        : String.valueOf(entry.get("size")).trim();
                    List<ProductVariant> matchingVariants =
                        productVariantRepository
                            .findByProductIdOrderByIdAsc(productId)
                            .stream()
                            .filter(variant ->
                                variant.getVariantName() != null
                                    && variant.getVariantName()
                                        .trim()
                                        .equals(requestedSize))
                            .toList();

                    if (matchingVariants.size() != 1) {
                        throw new ResponseStatusException(
                            HttpStatus.BAD_REQUEST,
                            "Please reselect the product variant in your cart"
                        );
                    }

                    variantId = matchingVariants.get(0).getId();
                }
                validateVariantSelection(product, variantId);

                String sizeLabel = resolveSizeLabel(
                    entry.get("size"),
                    product,
                    variantId
                );

                BigDecimal currentPrice =
                    resolveCurrentPrice(product, variantId);

                String key = buildCartKey(
                    productId,
                    variantId,
                    sizeLabel
                );

                incomingKeys.add(key);

                CartItem item = existingMap.get(key);

                if (item == null) {
                    item = new CartItem();
                    item.setUser(user);
                    item.setProduct(product);
                    item.setVariantId(variantId);
                    item.setSizeLabel(sizeLabel);
                }

                item.setQuantity(quantity);

                // Never trust the frontend price.
                item.setUnitPrice(currentPrice);

                cartItemRepository.save(item);
            }
        }

        // Remove items that are no longer present in the incoming cart.
        for (Map.Entry<String, CartItem> entry : existingMap.entrySet()) {
            if (!incomingKeys.contains(entry.getKey())) {
                cartItemRepository.delete(entry.getValue());
            }
        }

        return ResponseEntity.ok().build();
    }

    // ---------------- WISHLIST ----------------

    @GetMapping("/wishlist")
    @Transactional(readOnly = true)
    public ResponseEntity<List<Long>> getWishlist(
        @AuthenticationPrincipal UserDetails userDetails
    ) {
        User user = getUser(userDetails);

        List<WishlistItem> items =
            wishlistItemRepository.findByUserId(user.getId());

        return ResponseEntity.ok(
            items.stream()
                .map(item -> item.getProduct().getId())
                .toList()
        );
    }

    @PostMapping("/wishlist/toggle/{productId}")
    @Transactional
    public ResponseEntity<Map<String, Object>> toggleWishlist(
        @AuthenticationPrincipal UserDetails userDetails,
        @PathVariable Long productId
    ) {
        User user = getUser(userDetails);

        Optional<WishlistItem> existing =
            wishlistItemRepository.findByUserIdAndProductId(
                user.getId(),
                productId
            );

        boolean inWishlist;

        if (existing.isPresent()) {
            wishlistItemRepository.delete(existing.get());
            inWishlist = false;
        } else {
            Product product = productRepository.findById(productId)
                .orElseThrow(() -> new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Product not found"
                ));

            WishlistItem item = new WishlistItem();
            item.setUser(user);
            item.setProduct(product);

            wishlistItemRepository.save(item);
            inWishlist = true;
        }

        return ResponseEntity.ok(
            Map.of(
                "productId", productId,
                "inWishlist", inWishlist
            )
        );
    }

    // ---------------- HELPERS ----------------

    private void validateProduct(Product product) {
        if (!Boolean.TRUE.equals(product.getActive())) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Product is inactive: " + product.getName()
            );
        }

        if (!Boolean.TRUE.equals(product.getAvailableForSale())) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Product is not available for sale: " + product.getName()
            );
        }
    }

    private void validateVariantSelection(
        Product product,
        Long variantId
    ) {
        boolean hasVariants = Boolean.TRUE.equals(product.getHasVariants());

        if (hasVariants && variantId == null) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Please select a product variant"
            );
        }

        if (!hasVariants && variantId != null) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "This product does not support variants"
            );
        }

        if (variantId != null) {
            ProductVariant variant = productVariantRepository.findById(variantId)
                .orElseThrow(() -> new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Product variant not found"
                ));

            if (!variant.getProduct().getId().equals(product.getId())) {
                throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Selected variant does not belong to this product"
                );
            }

            if (!Boolean.TRUE.equals(variant.getActive())
                || !Boolean.TRUE.equals(variant.getAvailableForSale())) {
                throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Selected variant is not available for sale"
                );
            }
        }
    }

    private BigDecimal resolveCurrentPrice(
        Product product,
        Long variantId
    ) {
        BigDecimal price;

        if (variantId != null) {
            ProductVariant variant = productVariantRepository.findById(variantId)
                .orElseThrow(() -> new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Product variant not found"
                ));

            if (!variant.getProduct().getId().equals(product.getId())) {
                throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Variant does not belong to this product"
                );
            }

            price = variant.getSellingPrice();
        } else {
            price = product.getSellingPrice();
        }

        if (price == null || price.compareTo(BigDecimal.ZERO) < 0) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Valid selling price is not configured for: " + product.getName()
            );
        }

        return price;
    }

    private String resolveSizeLabel(
        Object submittedSize,
        Product product,
        Long variantId
    ) {
        if (variantId != null) {
            ProductVariant variant = productVariantRepository.findById(variantId)
                .orElseThrow(() -> new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Product variant not found"
                ));

            // Use the database variant name, not a client-supplied label.
            String variantName = variant.getVariantName();

            if (variantName == null || variantName.isBlank()) {
                throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Selected variant has no name"
                );
            }

            return variantName.trim();
        }

        if (submittedSize == null || String.valueOf(submittedSize).isBlank()) {
            return "Default";
        }

        String size = String.valueOf(submittedSize).trim();

        if (size.length() > 50) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Cart size label is too long"
            );
        }

        return size;
    }

    private Long readLong(Object value, String fieldName) {
        if (!(value instanceof Number number)) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                fieldName + " is required"
            );
        }

        long result = number.longValue();

        if (result <= 0) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Invalid " + fieldName
            );
        }

        return result;
    }

    private Long readOptionalLong(Object value) {
        if (value == null || String.valueOf(value).isBlank()) {
            return null;
        }

        return readLong(value, "Variant ID");
    }

    private int readQuantity(Object value) {
        if (value == null) {
            return 1;
        }

        if (!(value instanceof Number number)) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Invalid cart quantity"
            );
        }

        int quantity = number.intValue();

        if (quantity < 1) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Cart quantity must be at least 1"
            );
        }

        return quantity;
    }

    private String buildCartKey(
        Long productId,
        Long variantId,
        String sizeLabel
    ) {
        return productId + "_"
            + (variantId == null ? "simple" : variantId)
            + "_"
            + sizeLabel;
    }

    private User getUser(UserDetails userDetails) {
        if (userDetails == null) {
            throw new ResponseStatusException(
                HttpStatus.UNAUTHORIZED,
                "Authentication required"
            );
        }

        return userRepository.findByEmail(
            userDetails.getUsername().toLowerCase(Locale.ROOT)
        ).orElseThrow(() -> new ResponseStatusException(
            HttpStatus.NOT_FOUND,
            "User not found"
        ));
    }
}