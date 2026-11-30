package com.starial.starial.repository.mysql;

import com.starial.starial.model.mysql.PaymentRequest;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.util.List;

@Repository
public interface PaymentRequestRepository extends JpaRepository<PaymentRequest, Long> {

    // ── Seller queries ────────────────────────────────────────────────────
    List<PaymentRequest> findBySellerIdOrderByDateCreatedDesc(Long sellerId);
    List<PaymentRequest> findBySellerIdAndStatus(Long sellerId, String status);
    List<PaymentRequest> findByUserId(String userId);

    // ── Admin queries ─────────────────────────────────────────────────────
    List<PaymentRequest> findByStatusOrderByDateCreatedDesc(String status);
    List<PaymentRequest> findAllByOrderByDateCreatedDesc();

    // ── Stats ─────────────────────────────────────────────────────────────
    long countByStatus(String status);

    @Query("SELECT COALESCE(SUM(p.amountApproved), 0) FROM PaymentRequest p WHERE p.status = 'PAID'")
    BigDecimal totalPaid();

    @Query("SELECT COALESCE(SUM(p.amountRequested), 0) FROM PaymentRequest p WHERE p.status = 'PENDING'")
    BigDecimal totalPending();

    // ── Check for duplicate pending request from same seller ──────────────
    boolean existsBySellerIdAndStatus(Long sellerId, String status);
}