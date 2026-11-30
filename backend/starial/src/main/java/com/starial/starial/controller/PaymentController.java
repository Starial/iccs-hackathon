package com.starial.starial.controller;

import com.starial.starial.model.Customer;
import com.starial.starial.model.mysql.Order;
import com.starial.starial.model.mysql.PaymentRequest;
import com.starial.starial.repository.primary.CustomerRepository;
import com.starial.starial.repository.primary.SellerProfileRepository;
import com.starial.starial.repository.mysql.OrderRepository;
import com.starial.starial.repository.mysql.PaymentRequestRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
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

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
@Slf4j
public class PaymentController {

    private final PaymentRequestRepository paymentRequestRepository;
    private final OrderRepository          orderRepository;
    private final CustomerRepository       customerRepository;
    private final SellerProfileRepository  sellerProfileRepository;

    // ─── HELPER: current customer ─────────────────────────────────────────────
    private Customer getCurrentCustomer() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        String email = auth.getPrincipal() instanceof Customer
                ? ((Customer) auth.getPrincipal()).getEmail()
                : auth.getName();
        return customerRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("Customer not found"));
    }

    // ─── HELPER: current seller ID ────────────────────────────────────────────
    private Long getCurrentSellerId() {
        Customer c = getCurrentCustomer();
        return sellerProfileRepository.findByCustomerId(c.getId())
                .orElseThrow(() -> new RuntimeException("Seller profile not found"))
                .getId();
    }

    // ═══════════════════════════════════════════════════════════════════════════
    // SELLER ENDPOINTS
    // ═══════════════════════════════════════════════════════════════════════════

    // ─── GET SELLER EARNINGS SUMMARY ──────────────────────────────────────────
    // GET /api/seller/payments/summary
    // Returns: totalRevenue, totalPaid, pendingPayout, availableBalance, commission
    @PreAuthorize("hasRole('SELLER')")
    @GetMapping("/seller/payments/summary")
    public ResponseEntity<?> getSellerSummary() {
        try {
            Long sellerId = getCurrentSellerId();

            // Revenue = sum of finalTotal for DELIVERED orders
            List<Order> deliveredOrders = orderRepository.findBySellerIdAndStatus(sellerId, "DELIVERED");
            BigDecimal totalRevenue = deliveredOrders.stream()
                    .map(o -> o.getFinalTotal() != null ? o.getFinalTotal() : BigDecimal.ZERO)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);

            // Already paid out
            BigDecimal totalPaid = paymentRequestRepository
                    .findBySellerIdAndStatus(sellerId, "PAID")
                    .stream()
                    .map(p -> p.getAmountApproved() != null ? p.getAmountApproved() : BigDecimal.ZERO)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);

            // Pending withdrawal requests
            BigDecimal pendingPayout = paymentRequestRepository
                    .findBySellerIdAndStatus(sellerId, "PENDING")
                    .stream()
                    .map(p -> p.getAmountRequested() != null ? p.getAmountRequested() : BigDecimal.ZERO)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);

            // Available = revenue - paid - pending
            BigDecimal available = totalRevenue.subtract(totalPaid).subtract(pendingPayout);
            if (available.compareTo(BigDecimal.ZERO) < 0) available = BigDecimal.ZERO;

            // Order counts
            long totalOrders     = orderRepository.findBySellerId(sellerId).size();
            long deliveredCount  = deliveredOrders.size();
            long pendingOrders   = orderRepository.findBySellerIdAndStatus(sellerId, "PENDING").size();

            Map<String, Object> summary = new LinkedHashMap<>();
            summary.put("totalRevenue",    totalRevenue);
            summary.put("totalPaid",       totalPaid);
            summary.put("pendingPayout",   pendingPayout);
            summary.put("availableBalance", available);
            summary.put("totalOrders",     totalOrders);
            summary.put("deliveredOrders", deliveredCount);
            summary.put("pendingOrders",   pendingOrders);
            return ResponseEntity.ok(summary);

        } catch (Exception e) {
            log.error("Error getting seller payment summary", e);
            return ResponseEntity.status(500).body(Map.of("error", e.getMessage()));
        }
    }

    // ─── GET SELLER PAYMENT REQUESTS ──────────────────────────────────────────
    // GET /api/seller/payments/requests
    @PreAuthorize("hasRole('SELLER')")
    @GetMapping("/seller/payments/requests")
    public ResponseEntity<?> getSellerRequests() {
        Long sellerId = getCurrentSellerId();
        return ResponseEntity.ok(
                paymentRequestRepository.findBySellerIdOrderByDateCreatedDesc(sellerId));
    }

    // ─── REQUEST WITHDRAWAL ───────────────────────────────────────────────────
    // POST /api/seller/payments/request
    // Body: { paymentType, paymentAddress, amountRequested, remarks }
    @PreAuthorize("hasRole('SELLER')")
    @Transactional
    @PostMapping("/seller/payments/request")
    public ResponseEntity<?> requestWithdrawal(@RequestBody Map<String, Object> body) {
        try {
            Customer customer = getCurrentCustomer();
            Long sellerId     = getCurrentSellerId();

            // Block duplicate pending requests
            if (paymentRequestRepository.existsBySellerIdAndStatus(sellerId, "PENDING")) {
                return ResponseEntity.badRequest().body(Map.of(
                        "error", "You already have a pending withdrawal request. Wait for it to be processed."));
            }

            String  paymentType    = strVal(body, "paymentType");
            String  paymentAddress = strVal(body, "paymentAddress");
            BigDecimal amount      = bdVal(body, "amountRequested");
            String  remarks        = strVal(body, "remarks");

            if (paymentType == null || paymentAddress == null || paymentAddress.isBlank()) {
                return ResponseEntity.badRequest().body(Map.of(
                        "error", "paymentType and paymentAddress are required"));
            }
            if (amount == null || amount.compareTo(BigDecimal.ZERO) <= 0) {
                return ResponseEntity.badRequest().body(Map.of(
                        "error", "Amount must be greater than 0"));
            }

            // Check available balance
            List<Order> delivered  = orderRepository.findBySellerIdAndStatus(sellerId, "DELIVERED");
            BigDecimal revenue = delivered.stream()
                    .map(o -> o.getFinalTotal() != null ? o.getFinalTotal() : BigDecimal.ZERO)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);
            BigDecimal alreadyPaid = paymentRequestRepository
                    .findBySellerIdAndStatus(sellerId, "PAID").stream()
                    .map(p -> p.getAmountApproved() != null ? p.getAmountApproved() : BigDecimal.ZERO)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);
            BigDecimal available = revenue.subtract(alreadyPaid);

            if (amount.compareTo(available) > 0) {
                return ResponseEntity.badRequest().body(Map.of(
                        "error", "Requested amount exceeds available balance",
                        "available", available.setScale(2, RoundingMode.HALF_UP)));
            }

            PaymentRequest pr = new PaymentRequest();
            pr.setUserId(customer.getId());
            pr.setSellerId(sellerId);
            pr.setPaymentType(paymentType);
            pr.setPaymentAddress(paymentAddress);
            pr.setAmountRequested(amount.setScale(2, RoundingMode.HALF_UP));
            pr.setRemarks(remarks);
            pr.setStatus("PENDING");
            pr.setDateCreated(LocalDateTime.now());

            PaymentRequest saved = paymentRequestRepository.save(pr);
            log.info("Seller {} requested withdrawal: ₹{}", sellerId, amount);

            return ResponseEntity.ok(Map.of(
                    "message",   "Withdrawal request submitted",
                    "requestId", saved.getId(),
                    "amount",    saved.getAmountRequested(),
                    "status",    "PENDING"
            ));

        } catch (Exception e) {
            log.error("Error requesting withdrawal", e);
            return ResponseEntity.status(500).body(Map.of("error", e.getMessage()));
        }
    }

    // ─── CANCEL PENDING REQUEST (seller) ──────────────────────────────────────
    // DELETE /api/seller/payments/requests/{id}
    @PreAuthorize("hasRole('SELLER')")
    @Transactional
    @DeleteMapping("/seller/payments/requests/{id}")
    public ResponseEntity<?> cancelRequest(@PathVariable Long id) {
        Long sellerId = getCurrentSellerId();
        PaymentRequest pr = paymentRequestRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Request not found"));
        if (!pr.getSellerId().equals(sellerId)) {
            return ResponseEntity.status(403).body(Map.of("error", "Not your request"));
        }
        if (!"PENDING".equals(pr.getStatus())) {
            return ResponseEntity.badRequest().body(Map.of("error", "Only PENDING requests can be cancelled"));
        }
        paymentRequestRepository.deleteById(id);
        return ResponseEntity.ok(Map.of("message", "Request cancelled"));
    }

    // ─── GET SELLER ORDERS (for payment history) ──────────────────────────────
    // GET /api/seller/payments/orders
    @PreAuthorize("hasRole('SELLER')")
    @GetMapping("/seller/payments/orders")
    public ResponseEntity<?> getSellerOrdersForPayment() {
        Long sellerId = getCurrentSellerId();
        List<Order> orders = orderRepository.findBySellerIdOrderByDateAddedDesc(sellerId);
        // Return only fields needed for payment page
        List<Map<String, Object>> result = new ArrayList<>();
        for (Order o : orders) {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("id",          o.getId());
            row.put("status",      o.getStatus());
            row.put("finalTotal",  o.getFinalTotal());
            row.put("platform",    o.getPlatform());
            row.put("dateAdded",   o.getDateAdded());
            row.put("email",       o.getEmail());
            result.add(row);
        }
        return ResponseEntity.ok(result);
    }

    // ═══════════════════════════════════════════════════════════════════════════
    // ADMIN ENDPOINTS
    // ═══════════════════════════════════════════════════════════════════════════

    // ─── GET ALL PAYMENT REQUESTS ─────────────────────────────────────────────
    // GET /api/admin/payments?status=PENDING
    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/admin/payments")
    public ResponseEntity<?> getAllRequests(
            @RequestParam(required = false) String status) {
        List<PaymentRequest> list = status != null
                ? paymentRequestRepository.findByStatusOrderByDateCreatedDesc(status)
                : paymentRequestRepository.findAllByOrderByDateCreatedDesc();
        return ResponseEntity.ok(list);
    }

    // ─── ADMIN PAYMENT STATS ──────────────────────────────────────────────────
    // GET /api/admin/payments/stats
    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/admin/payments/stats")
    public ResponseEntity<?> getAdminStats() {
        Map<String, Object> stats = new LinkedHashMap<>();
        stats.put("pendingCount",   paymentRequestRepository.countByStatus("PENDING"));
        stats.put("approvedCount",  paymentRequestRepository.countByStatus("APPROVED"));
        stats.put("paidCount",      paymentRequestRepository.countByStatus("PAID"));
        stats.put("rejectedCount",  paymentRequestRepository.countByStatus("REJECTED"));
        stats.put("totalPaid",      paymentRequestRepository.totalPaid());
        stats.put("totalPending",   paymentRequestRepository.totalPending());
        return ResponseEntity.ok(stats);
    }

    // ─── APPROVE / REJECT / MARK PAID ─────────────────────────────────────────
    // PUT /api/admin/payments/{id}/process
    // Body: { action: "APPROVE"|"REJECT"|"PAID", adminNote, amountApproved, transactionId }
    @PreAuthorize("hasRole('ADMIN')")
    @Transactional
    @PutMapping("/admin/payments/{id}/process")
    public ResponseEntity<?> processRequest(
            @PathVariable Long id,
            @RequestBody Map<String, Object> body) {

        PaymentRequest pr = paymentRequestRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Payment request not found: " + id));

        String action = strVal(body, "action");
        if (action == null) {
            return ResponseEntity.badRequest().body(Map.of("error", "action is required: APPROVE | REJECT | PAID"));
        }

        switch (action.toUpperCase()) {
            case "APPROVE" -> {
                pr.setStatus("APPROVED");
                BigDecimal approvedAmt = bdVal(body, "amountApproved");
                pr.setAmountApproved(approvedAmt != null ? approvedAmt : pr.getAmountRequested());
                pr.setAdminNote(strVal(body, "adminNote"));
                pr.setProcessedAt(LocalDateTime.now());
                log.info("Admin APPROVED payment request id={}, amount={}",
                        id, pr.getAmountApproved());
            }
            case "REJECT" -> {
                pr.setStatus("REJECTED");
                pr.setAdminNote(strVal(body, "adminNote"));
                pr.setProcessedAt(LocalDateTime.now());
                log.info("Admin REJECTED payment request id={}", id);
            }
            case "PAID" -> {
                if (!"APPROVED".equals(pr.getStatus())) {
                    return ResponseEntity.badRequest().body(Map.of(
                            "error", "Request must be APPROVED before marking as PAID"));
                }
                pr.setStatus("PAID");
                pr.setTransactionId(strVal(body, "transactionId"));
                pr.setAdminNote(strVal(body, "adminNote"));
                pr.setProcessedAt(LocalDateTime.now());
                log.info("Admin marked PAID: request id={}, txn={}", id, pr.getTransactionId());
            }
            default -> {
                return ResponseEntity.badRequest().body(Map.of(
                        "error", "Invalid action. Use: APPROVE | REJECT | PAID"));
            }
        }

        paymentRequestRepository.save(pr);
        return ResponseEntity.ok(Map.of(
                "message",   "Payment request " + pr.getStatus().toLowerCase(),
                "requestId", id,
                "status",    pr.getStatus()
        ));
    }

    // ─── HELPERS ──────────────────────────────────────────────────────────────
    private String strVal(Map<String, Object> m, String key) {
        Object v = m.get(key);
        return v != null ? v.toString() : null;
    }

    private BigDecimal bdVal(Map<String, Object> m, String key) {
        Object v = m.get(key);
        if (v == null) return null;
        try { return new BigDecimal(v.toString()); }
        catch (Exception e) { return null; }
    }
}