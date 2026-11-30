package com.starial.starial.controller;

import com.starial.starial.model.Customer;
import com.starial.starial.model.SellerProfile;
import com.starial.starial.model.mysql.Product;
import com.starial.starial.model.mysql.ProductVariant;
import com.starial.starial.repository.primary.CustomerRepository;
import com.starial.starial.repository.primary.SellerProfileRepository;
import com.starial.starial.repository.mysql.ProductRepository;
import com.starial.starial.repository.mysql.ProductVariantRepository;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.*;

/**
 * SellerPosController — offline / in-store Point-of-Sale for sellers.
 *
 * Endpoints:
 * GET  /api/seller/pos/products          → returns seller's APPROVED & ACTIVE products with stock > 0
 * POST /api/seller/pos/sell              → records a POS sale and decrements stock
 * GET  /api/seller/pos/sales             → returns all POS sale history for this seller
 */
@RestController
@RequestMapping("/api/seller/pos")
@RequiredArgsConstructor
@Slf4j
public class SellerPosController {

    private final ProductRepository productRepository;
    private final CustomerRepository customerRepository;
    private final SellerProfileRepository sellerProfileRepository;
    private final ProductVariantRepository productVariantRepository; // Added to fetch pricing

    // ─────────────────────────────────────────────────────────────────────────
    // In-memory POS sale store (replace with a proper @Entity / JPA table in prod)
    // Schema: sellerId → list of PosSale records
    // ─────────────────────────────────────────────────────────────────────────
    private final Map<Long, List<PosSale>> saleStore = new HashMap<>();

    // ─── Helper: resolve current authenticated seller ─────────────────────────
    private Long getCurrentSellerId() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        String email = (auth.getPrincipal() instanceof Customer)
                ? ((Customer) auth.getPrincipal()).getEmail()
                : auth.getName();

        Customer customer = customerRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("Seller account not found: " + email));

        SellerProfile profile = sellerProfileRepository.findByCustomerId(customer.getId())
                .orElseThrow(() -> new RuntimeException(
                        "Seller profile not found. Please complete vendor registration first."));
        return profile.getId();
    }

    // ─── GET: products available for POS (ACTIVE + stock > 0) ──────────────
    @PreAuthorize("hasRole('SELLER')")
    @Transactional(readOnly = true)
    @GetMapping("/products")
    public ResponseEntity<?> getPosProducts() {
        try {
            Long sellerId = getCurrentSellerId();
            // Products in this table are already approved. We check if they are active (status == 1).
            List<Product> products = productRepository.findBySellerId(sellerId)
                    .stream()
                    .filter(p -> p.getStatus() != null
                            && p.getStatus() == 1
                            && p.getStock() != null
                            && p.getStock() > 0)
                    .toList();
            return ResponseEntity.ok(products);
        } catch (Exception e) {
            log.error("POS products fetch failed", e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", e.getMessage()));
        }
    }

    // ─── POST: record a POS sale & update inventory ───────────────────────────
    @PreAuthorize("hasRole('SELLER')")
    @Transactional
    @PostMapping("/sell")
    public ResponseEntity<?> recordSale(@RequestBody PosSaleRequest request) {
        try {
            Long sellerId = getCurrentSellerId();

            if (request.getItems() == null || request.getItems().isEmpty()) {
                return ResponseEntity.badRequest().body(Map.of("error", "Cart is empty"));
            }

            String saleId = "POS-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
            BigDecimal grandTotal = BigDecimal.ZERO;
            List<Map<String, Object>> soldItems = new ArrayList<>();

            for (PosSaleItem item : request.getItems()) {
                Product product = productRepository.findById(item.getProductId())
                        .orElseThrow(() -> new RuntimeException("Product not found: " + item.getProductId()));

                // Security: ensure product belongs to this seller
                if (!product.getSellerId().equals(sellerId)) {
                    return ResponseEntity.status(HttpStatus.FORBIDDEN)
                            .body(Map.of("error", "Product " + item.getProductId() + " does not belong to you"));
                }

                // Stock check
                int currentStock = product.getStock() == null ? 0 : product.getStock();
                if (currentStock < item.getQuantity()) {
                    return ResponseEntity.badRequest().body(Map.of(
                            "error", "Insufficient stock for: " + product.getName(),
                            "available", currentStock,
                            "requested", item.getQuantity()
                    ));
                }

                // Fetch variants for this product to get the true price
                List<ProductVariant> variants = productVariantRepository.findByProductId(product.getId());
                if (variants == null || variants.isEmpty()) {
                    return ResponseEntity.badRequest().body(Map.of(
                            "error", "No pricing/variant found for product: " + product.getName()
                    ));
                }

                // For a simple POS, we assume the first variant holds the base pricing
                ProductVariant defaultVariant = variants.get(0);

                // ProductVariant.price and specialPrice are Double in DB — convert safely to BigDecimal
                // Determine effective unit price (special price if set and greater than 0)
                BigDecimal unitPrice;
                if (defaultVariant.getSpecialPrice() != null && defaultVariant.getSpecialPrice() > 0) {
                    unitPrice = BigDecimal.valueOf(defaultVariant.getSpecialPrice());
                } else if (defaultVariant.getPrice() != null) {
                    unitPrice = BigDecimal.valueOf(defaultVariant.getPrice());
                } else {
                    unitPrice = BigDecimal.ZERO;
                }

                BigDecimal lineTotal = unitPrice.multiply(
                        BigDecimal.valueOf(item.getQuantity())).setScale(2, RoundingMode.HALF_UP);

                grandTotal = grandTotal.add(lineTotal);

                // Decrement stock
                product.setStock(currentStock - item.getQuantity());
                productRepository.save(product);
                log.info("POS stock update: productId={}, sold={}, newStock={}",
                        product.getId(), item.getQuantity(), product.getStock());

                soldItems.add(Map.of(
                        "productId",   product.getId(),
                        "productName", product.getName(),
                        "sku",         product.getSku() != null ? product.getSku() : "",
                        "quantity",    item.getQuantity(),
                        "unitPrice",   unitPrice,
                        "lineTotal",   lineTotal
                ));
            }

            // Calculate discount if any
            BigDecimal discount = request.getDiscountAmount() != null
                    ? request.getDiscountAmount().setScale(2, RoundingMode.HALF_UP)
                    : BigDecimal.ZERO;

            BigDecimal finalTotal = grandTotal.subtract(discount).max(BigDecimal.ZERO);

            // Build sale record
            PosSale sale = new PosSale();
            sale.setSaleId(saleId);
            sale.setSellerId(sellerId);
            sale.setItems(soldItems);
            sale.setSubTotal(grandTotal);
            sale.setDiscountAmount(discount);
            sale.setFinalTotal(finalTotal);
            sale.setPaymentMethod(request.getPaymentMethod() != null ? request.getPaymentMethod() : "CASH");
            sale.setCustomerNote(request.getCustomerNote());
            sale.setCreatedAt(LocalDateTime.now());

            // Persist in-memory (swap this with JPA repo for production)
            saleStore.computeIfAbsent(sellerId, k -> new ArrayList<>()).add(sale);

            log.info("POS sale recorded: saleId={}, sellerId={}, total={}, method={}",
                    saleId, sellerId, finalTotal, sale.getPaymentMethod());

            return ResponseEntity.ok(Map.of(
                    "message",       "Sale recorded successfully",
                    "saleId",        saleId,
                    "itemsSold",     soldItems.size(),
                    "subTotal",      grandTotal,
                    "discount",      discount,
                    "finalTotal",    finalTotal,
                    "paymentMethod", sale.getPaymentMethod(),
                    "createdAt",     sale.getCreatedAt().toString()
            ));

        } catch (Exception e) {
            log.error("POS sale failed", e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", e.getMessage()));
        }
    }

    // ─── GET: sale history for this seller ───────────────────────────────────
    @PreAuthorize("hasRole('SELLER')")
    @GetMapping("/sales")
    public ResponseEntity<?> getSalesHistory() {
        try {
            Long sellerId = getCurrentSellerId();
            List<PosSale> sales = saleStore.getOrDefault(sellerId, List.of());
            // Latest first
            List<PosSale> sorted = new ArrayList<>(sales);
            sorted.sort((a, b) -> b.getCreatedAt().compareTo(a.getCreatedAt()));
            return ResponseEntity.ok(sorted);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", e.getMessage()));
        }
    }

    // ═══════════════════════════════════════════════════════════════════════════
    // DTOs
    // ═══════════════════════════════════════════════════════════════════════════

    @Data
    public static class PosSaleRequest {
        private List<PosSaleItem> items;
        private String paymentMethod;     // "CASH" | "UPI" | "CARD"
        private BigDecimal discountAmount;
        private String customerNote;
    }

    @Data
    public static class PosSaleItem {
        private Long productId;
        private int quantity;
    }

    @Data
    public static class PosSale {
        private String saleId;
        private Long sellerId;
        private List<Map<String, Object>> items;
        private BigDecimal subTotal;
        private BigDecimal discountAmount;
        private BigDecimal finalTotal;
        private String paymentMethod;
        private String customerNote;
        private LocalDateTime createdAt;
    }
}