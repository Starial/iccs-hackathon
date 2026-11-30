package com.starial.starial.controller;

import com.starial.starial.model.Customer;
import com.starial.starial.model.mysql.Order;
import com.starial.starial.model.mysql.OrderItem;
import com.starial.starial.model.mysql.Product;
import com.starial.starial.model.mysql.ProductVariant;
import com.starial.starial.repository.primary.CustomerRepository;
import com.starial.starial.repository.primary.SellerProfileRepository;
import com.starial.starial.repository.mysql.OrderRepository;
import com.starial.starial.repository.mysql.OrderItemRepository;
import com.starial.starial.repository.mysql.ProductRepository;
import com.starial.starial.repository.mysql.ProductVariantRepository;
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
import java.time.LocalDateTime;
import java.util.*;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
@Slf4j
public class OrderController {

    private final OrderRepository        orderRepository;
    private final OrderItemRepository    orderItemRepository;
    private final ProductRepository      productRepository;
    private final ProductVariantRepository productVariantRepository; // FIXED: Added to fetch pricing
    private final CustomerRepository     customerRepository;
    private final SellerProfileRepository sellerProfileRepository;

    // ─── HELPER: resolve authenticated customer ────────────────────────────────
    private Customer getCurrentCustomer() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        String email = auth.getPrincipal() instanceof Customer
                ? ((Customer) auth.getPrincipal()).getEmail()
                : auth.getName();
        return customerRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("Customer not found: " + email));
    }

    // ─── HELPER: resolve current seller ID ────────────────────────────────────
    private Long getCurrentSellerId() {
        Customer c = getCurrentCustomer();
        return sellerProfileRepository.findByCustomerId(c.getId())
                .orElseThrow(() -> new RuntimeException("Seller profile not found"))
                .getId();
    }

    // ═══════════════════════════════════════════════════════════════════════════
    // CUSTOMER ENDPOINTS
    // ═══════════════════════════════════════════════════════════════════════════

    // ─── PLACE ORDER (customer) ────────────────────────────────────────────────
    @PreAuthorize("isAuthenticated()")
    @Transactional
    @PostMapping("/orders")
    public ResponseEntity<?> placeOrder(@RequestBody Map<String, Object> body) {
        try {
            Customer customer = getCurrentCustomer();

            @SuppressWarnings("unchecked")
            List<Map<String, Object>> itemsReq =
                    (List<Map<String, Object>>) body.get("items");

            if (itemsReq == null || itemsReq.isEmpty()) {
                return ResponseEntity.badRequest()
                        .body(Map.of("error", "Order must have at least one item"));
            }

            Order order = new Order();
            // Safely convert customer ID to String for order storage
            order.setUserId(String.valueOf(customer.getId()));
            order.setEmail(customer.getEmail());
            order.setMobile(strVal(body, "mobile"));
            order.setAddress(strVal(body, "address"));
            order.setAddressId(longVal(body, "addressId"));
            order.setLatitude(dblVal(body, "latitude"));
            order.setLongitude(dblVal(body, "longitude"));
            order.setDeliveryTime(strVal(body, "deliveryTime"));
            order.setNotes(strVal(body, "notes"));
            order.setPaymentMethod(strVal(body, "paymentMethod", "COD"));
            order.setPaymentStatus("PENDING");
            order.setPlatform(strVal(body, "platform", "starial"));
            order.setCouponCode(strVal(body, "couponCode"));
            order.setPromoCode(strVal(body, "promoCode"));
            order.setDogAvailable(intVal(body, "dogAvailable", 0));
            order.setRingbellAvailable(intVal(body, "ringbellAvailable", 1));
            order.setIsPosOrder(intVal(body, "isPosOrder", 0));
            order.setIsShiprocketOrder(0);
            order.setStatus("PENDING");
            order.setDateAdded(LocalDateTime.now());
            order.setUpdatedAt(LocalDateTime.now());
            order.setOtp(generateOtp());

            // ── Build order items + calculate totals ───────────────────────
            List<OrderItem> items = new ArrayList<>();
            BigDecimal total = BigDecimal.ZERO;

            for (Map<String, Object> ir : itemsReq) {
                Long productId = longVal(ir, "productId");
                int qty = intVal(ir, "quantity", 1);

                Product product = productRepository.findById(productId)
                        .orElseThrow(() -> new RuntimeException(
                                "Product not found: " + productId));

                // Check stock
                if (product.getStock() != null && product.getStock() < qty) {
                    return ResponseEntity.badRequest().body(Map.of(
                            "error", "Insufficient stock for: " + product.getName(),
                            "available", product.getStock()
                    ));
                }

                // FIXED: Fetch price from ProductVariant, not Product
                List<ProductVariant> variants = productVariantRepository.findByProductId(productId);
                if (variants == null || variants.isEmpty()) {
                    return ResponseEntity.badRequest().body(Map.of(
                            "error", "No pricing found for product: " + product.getName()
                    ));
                }
                ProductVariant variant = variants.get(0);

                // ProductVariant.price and specialPrice are Double in DB — convert safely to BigDecimal
                BigDecimal unitPrice;
                if (variant.getSpecialPrice() != null && variant.getSpecialPrice() > 0) {
                    unitPrice = BigDecimal.valueOf(variant.getSpecialPrice());
                } else if (variant.getPrice() != null) {
                    unitPrice = BigDecimal.valueOf(variant.getPrice());
                } else {
                    unitPrice = BigDecimal.ZERO;
                }

                BigDecimal subtotal = unitPrice.multiply(BigDecimal.valueOf(qty));
                total = total.add(subtotal);

                OrderItem item = new OrderItem();
                item.setOrder(order);
                item.setProductId(productId);
                item.setProductName(product.getName());
                item.setProductImage(product.getImage());
                item.setSku(product.getSku());
                item.setSellerId(product.getSellerId());

                // Set prices from variant
                item.setUnitPrice(unitPrice);
                // specialPrice on OrderItem is BigDecimal — convert from Double safely
                item.setSpecialPrice(variant.getSpecialPrice() != null && variant.getSpecialPrice() > 0
                        ? BigDecimal.valueOf(variant.getSpecialPrice()) : null);

                // Fields that don't exist on live product/variant tables default to 0
                item.setBuyingPrice(BigDecimal.ZERO);
                item.setTaxPercentage(product.getTax() != null ? Double.valueOf(product.getTax()) : 0.0);

                item.setHsnCode(product.getHsnCode());
                item.setQuantity(qty);
                item.setSubtotal(subtotal);
                item.setItemStatus("PENDING");
                item.setPlatform(order.getPlatform());
                items.add(item);

                // Deduct stock
                if (product.getStock() != null) {
                    product.setStock(product.getStock() - qty);
                    productRepository.save(product);
                }

                // Deduct variant stock too if tracking it independently
                if(variant.getStock() != null) {
                    variant.setStock(variant.getStock() - qty);
                    productVariantRepository.save(variant);
                }
            }

            // Set seller from first item (single-seller order)
            if (!items.isEmpty()) order.setSellerId(items.get(0).getSellerId());

            // ── Apply discounts ───────────────────────────────────────────
            BigDecimal promoDiscount  = bdVal(body, "promoDiscount",  BigDecimal.ZERO);
            BigDecimal discount       = bdVal(body, "discount",       BigDecimal.ZERO);
            BigDecimal deliveryCharge = bdVal(body, "deliveryCharge", BigDecimal.ZERO);
            BigDecimal walletBalance  = bdVal(body, "walletBalance",  BigDecimal.ZERO);

            BigDecimal totalPayable = total
                    .add(deliveryCharge)
                    .subtract(promoDiscount)
                    .subtract(discount)
                    .subtract(walletBalance);
            if (totalPayable.compareTo(BigDecimal.ZERO) < 0) totalPayable = BigDecimal.ZERO;

            order.setTotal(total);
            order.setDeliveryCharge(deliveryCharge);
            order.setPromoDiscount(promoDiscount);
            order.setDiscount(discount);
            order.setWalletBalance(walletBalance);
            order.setTotalPayable(totalPayable);
            order.setFinalTotal(totalPayable);
            order.setItems(items);

            Order saved = orderRepository.save(order);
            log.info("Order placed: id={}, customer={}, items={}, total={}",
                    saved.getId(), customer.getEmail(), items.size(), totalPayable);

            return ResponseEntity.ok(Map.of(
                    "message",  "Order placed successfully",
                    "orderId",  saved.getId(),
                    "status",   saved.getStatus(),
                    "otp",      saved.getOtp(),
                    "total",    saved.getFinalTotal()
            ));

        } catch (Exception e) {
            log.error("Error placing order", e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", e.getMessage()));
        }
    }

    // ─── MY ORDERS (customer) ─────────────────────────────────────────────────
    @PreAuthorize("isAuthenticated()")
    @GetMapping("/orders/my")
    public ResponseEntity<?> getMyOrders() {
        Customer c = getCurrentCustomer();
        return ResponseEntity.ok(
                orderRepository.findByUserIdOrderByDateAddedDesc(String.valueOf(c.getId())));
    }

    // ─── GET SINGLE ORDER (customer) ──────────────────────────────────────────
    @PreAuthorize("isAuthenticated()")
    @GetMapping("/orders/{id}")
    public ResponseEntity<?> getOrder(@PathVariable Long id) {
        Customer c = getCurrentCustomer();
        String customerIdStr = String.valueOf(c.getId());

        return orderRepository.findById(id)
                .filter(o -> customerIdStr.equals(o.getUserId())
                        || c.getRole().equals("ADMIN")
                        || c.getRole().equals("SELLER"))
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    // ─── CANCEL ORDER (customer) ──────────────────────────────────────────────
    @PreAuthorize("isAuthenticated()")
    @Transactional
    @PostMapping("/orders/{id}/cancel")
    public ResponseEntity<?> cancelOrder(@PathVariable Long id) {
        Customer c = getCurrentCustomer();
        String customerIdStr = String.valueOf(c.getId());

        Order order = orderRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Order not found: " + id));

        if (!customerIdStr.equals(order.getUserId()) && !c.getRole().equals("ADMIN")) {
            return ResponseEntity.status(403).body(Map.of("error", "Not your order"));
        }

        Set<String> cancellable = Set.of("PENDING", "CONFIRMED", "PROCESSING");
        if (!cancellable.contains(order.getStatus())) {
            return ResponseEntity.badRequest().body(Map.of(
                    "error", "Cannot cancel an order with status: " + order.getStatus()));
        }

        // Restore stock
        for (OrderItem item : order.getItems()) {
            productRepository.findById(item.getProductId()).ifPresent(p -> {
                if (p.getStock() != null) p.setStock(p.getStock() + item.getQuantity());
                productRepository.save(p);
            });
            // Restore variant stock
            List<ProductVariant> variants = productVariantRepository.findByProductId(item.getProductId());
            if(variants != null && !variants.isEmpty()) {
                ProductVariant variant = variants.get(0);
                if(variant.getStock() != null) variant.setStock(variant.getStock() + item.getQuantity());
                productVariantRepository.save(variant);
            }
        }

        order.setStatus("CANCELLED");
        order.setUpdatedAt(LocalDateTime.now());
        order.getItems().forEach(i -> i.setItemStatus("CANCELLED"));
        orderRepository.save(order);

        log.info("Order cancelled: id={}, by={}", id, c.getEmail());
        return ResponseEntity.ok(Map.of("message", "Order cancelled", "orderId", id));
    }

    // ═══════════════════════════════════════════════════════════════════════════
    // SELLER ENDPOINTS
    // ═══════════════════════════════════════════════════════════════════════════

    // ─── MY SELLER ORDERS ─────────────────────────────────────────────────────
    @PreAuthorize("hasRole('SELLER')")
    @GetMapping("/seller/orders")
    public ResponseEntity<?> getSellerOrders() {
        return ResponseEntity.ok(
                orderRepository.findBySellerIdOrderByDateAddedDesc(getCurrentSellerId()));
    }

    // ─── SELLER UPDATE ORDER STATUS ───────────────────────────────────────────
    @PreAuthorize("hasRole('SELLER')")
    @Transactional
    @PutMapping("/seller/orders/{id}/status")
    public ResponseEntity<?> sellerUpdateStatus(
            @PathVariable Long id,
            @RequestBody Map<String, String> body) {

        Long sellerId = getCurrentSellerId();
        Order order = orderRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Order not found: " + id));

        if (!order.getSellerId().equals(sellerId)) {
            return ResponseEntity.status(403).body(Map.of("error", "Not your order"));
        }

        String newStatus = body.get("status");
        if (newStatus == null || !VALID_STATUSES.contains(newStatus)) {
            return ResponseEntity.badRequest()
                    .body(Map.of("error", "Invalid status: " + newStatus,
                            "valid", VALID_STATUSES));
        }

        order.setStatus(newStatus);
        order.setUpdatedAt(LocalDateTime.now());
        order.getItems().forEach(i -> i.setItemStatus(newStatus));

        // Mark COD as collected when delivered
        if ("DELIVERED".equals(newStatus) && "COD".equals(order.getPaymentMethod())) {
            order.setIsCodCollected(1);
            order.setPaymentStatus("PAID");
        }

        orderRepository.save(order);
        log.info("Seller {} updated order {} status → {}", sellerId, id, newStatus);
        return ResponseEntity.ok(Map.of("message", "Status updated",
                "orderId", id, "status", newStatus));
    }

    // ═══════════════════════════════════════════════════════════════════════════
    // ADMIN ENDPOINTS
    // ═══════════════════════════════════════════════════════════════════════════

    // ─── GET ALL ORDERS ───────────────────────────────────────────────────────
    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/admin/orders")
    public ResponseEntity<?> getAllOrders(
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String platform,
            @RequestParam(required = false) String paymentStatus) {

        List<Order> orders;
        if (status != null)        orders = orderRepository.findByStatusOrderByDateAddedDesc(status);
        else if (platform != null) orders = orderRepository.findByPlatform(platform);
        else if (paymentStatus != null) orders = orderRepository.findByPaymentStatus(paymentStatus);
        else                       orders = orderRepository.findAll();

        return ResponseEntity.ok(orders);
    }

    // ─── SEARCH ORDERS ────────────────────────────────────────────────────────
    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/admin/orders/search")
    public ResponseEntity<?> searchOrders(@RequestParam String q) {
        return ResponseEntity.ok(orderRepository.search(q));
    }

    // ─── ADMIN UPDATE ORDER STATUS ────────────────────────────────────────────
    @PreAuthorize("hasRole('ADMIN')")
    @Transactional
    @PutMapping("/admin/orders/{id}/status")
    public ResponseEntity<?> adminUpdateStatus(
            @PathVariable Long id,
            @RequestBody Map<String, String> body) {

        Order order = orderRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Order not found: " + id));

        if (body.containsKey("status")) {
            String s = body.get("status");
            if (!VALID_STATUSES.contains(s)) {
                return ResponseEntity.badRequest()
                        .body(Map.of("error", "Invalid status: " + s));
            }
            order.setStatus(s);
            order.getItems().forEach(i -> i.setItemStatus(s));
        }
        if (body.containsKey("paymentStatus")) {
            order.setPaymentStatus(body.get("paymentStatus"));
        }
        order.setUpdatedAt(LocalDateTime.now());
        orderRepository.save(order);

        log.info("Admin updated order {} → status={}, paymentStatus={}",
                id, order.getStatus(), order.getPaymentStatus());
        return ResponseEntity.ok(Map.of("message", "Order updated", "orderId", id));
    }

    // ─── ADMIN CREATE ORDER (manual) ─────────────────────────────────────────
    @PreAuthorize("hasRole('ADMIN')")
    @Transactional
    @PostMapping("/admin/orders")
    public ResponseEntity<?> adminCreateOrder(@RequestBody Map<String, Object> body) {
        try {
            Order order = new Order();
            order.setUserId(strVal(body, "userId"));
            order.setEmail(strVal(body, "email"));
            order.setMobile(strVal(body, "mobile"));
            order.setAddress(strVal(body, "address"));
            order.setPaymentMethod(strVal(body, "paymentMethod", "COD"));
            order.setPaymentStatus(strVal(body, "paymentStatus", "PENDING"));
            order.setPlatform(strVal(body, "platform", "starial"));
            order.setStatus(strVal(body, "status", "CONFIRMED")); // Admin creates as CONFIRMED
            order.setNotes(strVal(body, "notes"));
            order.setCouponCode(strVal(body, "couponCode"));
            order.setPromoCode(strVal(body, "promoCode"));
            order.setIsPosOrder(intVal(body, "isPosOrder", 0));
            order.setIsShiprocketOrder(intVal(body, "isShiprocketOrder", 0));
            order.setFinalTotal(bdVal(body, "finalTotal", BigDecimal.ZERO));
            order.setTotal(bdVal(body, "total", BigDecimal.ZERO));
            order.setDeliveryCharge(bdVal(body, "deliveryCharge", BigDecimal.ZERO));
            order.setDiscount(bdVal(body, "discount", BigDecimal.ZERO));
            order.setTotalPayable(bdVal(body, "totalPayable", order.getFinalTotal()));
            order.setSellerId(longVal(body, "sellerId"));
            order.setDateAdded(LocalDateTime.now());
            order.setUpdatedAt(LocalDateTime.now());
            order.setOtp(generateOtp());

            Order saved = orderRepository.save(order);
            log.info("Admin created order id={}", saved.getId());
            return ResponseEntity.ok(Map.of("message", "Order created", "orderId", saved.getId()));

        } catch (Exception e) {
            log.error("Admin create order failed", e);
            return ResponseEntity.status(500).body(Map.of("error", e.getMessage()));
        }
    }

    // ─── ORDER STATS (admin dashboard) ───────────────────────────────────────
    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/admin/orders/stats")
    public ResponseEntity<?> getOrderStats() {
        LocalDateTime startOfDay = LocalDateTime.now().withHour(0).withMinute(0).withSecond(0);
        LocalDateTime startOfMonth = LocalDateTime.now().withDayOfMonth(1)
                .withHour(0).withMinute(0).withSecond(0);

        Map<String, Object> stats = new LinkedHashMap<>();
        stats.put("totalOrders",      orderRepository.count());
        stats.put("pendingOrders",     orderRepository.countByStatus("PENDING"));
        stats.put("confirmedOrders",   orderRepository.countByStatus("CONFIRMED"));
        stats.put("processingOrders",  orderRepository.countByStatus("PROCESSING"));
        stats.put("shippedOrders",     orderRepository.countByStatus("SHIPPED"));
        stats.put("deliveredOrders",   orderRepository.countByStatus("DELIVERED"));
        stats.put("cancelledOrders",   orderRepository.countByStatus("CANCELLED"));
        stats.put("returnedOrders",    orderRepository.countByStatus("RETURNED"));
        stats.put("refundedOrders",    orderRepository.countByStatus("REFUNDED"));
        stats.put("todayOrders",       orderRepository.countOrdersSince(startOfDay));
        stats.put("monthOrders",       orderRepository.countOrdersSince(startOfMonth));
        stats.put("revenueDelivered",  orderRepository.sumFinalTotalByStatus("DELIVERED"));
        stats.put("revenueMonthly",    orderRepository.sumRevenueBetween(startOfMonth, LocalDateTime.now()));
        stats.put("pendingPayments",   orderRepository.countByPaymentStatus("PENDING"));
        return ResponseEntity.ok(stats);
    }

    // ─── DELETE ORDER (admin only) ────────────────────────────────────────────
    @PreAuthorize("hasRole('ADMIN')")
    @Transactional
    @DeleteMapping("/admin/orders/{id}")
    public ResponseEntity<?> deleteOrder(@PathVariable Long id) {
        if (!orderRepository.existsById(id)) return ResponseEntity.notFound().build();
        orderRepository.deleteById(id);
        log.info("Admin deleted order id={}", id);
        return ResponseEntity.ok(Map.of("message", "Order deleted", "orderId", id));
    }

    // ═══════════════════════════════════════════════════════════════════════════
    // HELPERS
    // ═══════════════════════════════════════════════════════════════════════════

    private static final Set<String> VALID_STATUSES = Set.of(
            "PENDING", "CONFIRMED", "PROCESSING",
            "SHIPPED", "DELIVERED", "CANCELLED", "RETURNED", "REFUNDED");

    private String generateOtp() {
        return String.valueOf(100000 + new Random().nextInt(900000));
    }

    private String strVal(Map<String, Object> m, String key) {
        return strVal(m, key, null);
    }
    private String strVal(Map<String, Object> m, String key, String def) {
        Object v = m.get(key);
        return v != null ? v.toString() : def;
    }
    private Long longVal(Map<String, Object> m, String key) {
        Object v = m.get(key);
        if (v == null) return null;
        try { return Long.parseLong(v.toString()); } catch (Exception e) { return null; }
    }
    private int intVal(Map<String, Object> m, String key, int def) {
        Object v = m.get(key);
        if (v == null) return def;
        if (v instanceof Boolean) return (Boolean) v ? 1 : 0;
        try { return Integer.parseInt(v.toString()); } catch (Exception e) { return def; }
    }
    private Double dblVal(Map<String, Object> m, String key) {
        Object v = m.get(key);
        if (v == null) return null;
        try { return Double.parseDouble(v.toString()); } catch (Exception e) { return null; }
    }
    private BigDecimal bdVal(Map<String, Object> m, String key, BigDecimal def) {
        Object v = m.get(key);
        if (v == null) return def;
        try { return new BigDecimal(v.toString()); } catch (Exception e) { return def; }
    }
}