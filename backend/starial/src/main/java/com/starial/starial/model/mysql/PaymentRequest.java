package com.starial.starial.model.mysql;

import com.fasterxml.jackson.annotation.JsonFormat;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.Data;
import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * PaymentRequest — maps to existing MySQL table: payment_requests
 *
 * Columns (from phpMyAdmin screenshot):
 *   id, user_id, payment_type, payment_address,
 *   amount_requested, remarks, status, date_created
 *
 * Additional columns added by Hibernate (ddl-auto=update):
 *   seller_id, amount_approved, processed_at,
 *   admin_note, transaction_id
 *
 * Scanned by SecondaryDbConfig → com.starial.starial.model.mysql
 */
@Data
@Entity
@Table(name = "payment_requests")
@JsonIgnoreProperties(ignoreUnknown = true)
public class PaymentRequest {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // ── Who requested ──────────────────────────────────────────────────────
    // user_id = Customer.id (String UUID from PostgreSQL — stored as VARCHAR)
    @Column(name = "user_id")
    private String userId;

    // seller_id = SellerProfile.id (Long) — added column for fast seller lookup
    @Column(name = "seller_id")
    private Long sellerId;

    // ── Payment destination ────────────────────────────────────────────────
    // payment_type: BANK | UPI | PAYTM | PAYPAL
    @Column(name = "payment_type")
    private String paymentType;

    // payment_address: bank account / UPI ID / Paytm number
    @Column(name = "payment_address")
    private String paymentAddress;

    // ── Amount ────────────────────────────────────────────────────────────
    @Column(name = "amount_requested", precision = 10, scale = 2)
    private BigDecimal amountRequested;

    // Amount approved by admin (may differ from requested)
    @Column(name = "amount_approved", precision = 10, scale = 2)
    private BigDecimal amountApproved;

    // ── Notes ──────────────────────────────────────────────────────────────
    @Column(name = "remarks", columnDefinition = "TEXT")
    private String remarks;                 // Seller's note when requesting

    @Column(name = "admin_note", columnDefinition = "TEXT")
    private String adminNote;               // Admin's note when processing

    @Column(name = "transaction_id")
    private String transactionId;           // UTR / transaction reference

    // ── Status ────────────────────────────────────────────────────────────
    // PENDING → APPROVED → PAID  (happy path)
    //         → REJECTED         (admin rejects)
    @Column(name = "status")
    private String status = "PENDING";

    // ── Timestamps ────────────────────────────────────────────────────────
    @Column(name = "date_created")
    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    private LocalDateTime dateCreated;

    @Column(name = "processed_at")
    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    private LocalDateTime processedAt;      // When admin approved/rejected/paid
}