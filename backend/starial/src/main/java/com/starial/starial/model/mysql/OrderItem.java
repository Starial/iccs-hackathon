package com.starial.starial.model.mysql;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.Data;

import java.math.BigDecimal;

/**
 * OrderItem — one line in an order.
 * Table: order_items (auto-created by hibernate.hbm2ddl.auto=update)
 *
 * References:
 *   product_id → product_data.id  (MySQL secondary DB — same DB)
 *   seller_id  → SellerProfile.id (PostgreSQL — stored as Long, no FK constraint)
 */
@Data
@Entity
@Table(name = "order_items")
@JsonIgnoreProperties(ignoreUnknown = true)
public class OrderItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // ── Parent order ──────────────────────────────────────────────────────────
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "order_id", nullable = false)
    @JsonIgnore                         // Prevents circular serialisation with Order
    private Order order;

    // ── Product reference ─────────────────────────────────────────────────────
    @Column(name = "product_id", nullable = false)
    private Long productId;             // References product_data.id

    @Column(name = "product_name")
    private String productName;         // Snapshot at order time — product name may change

    @Column(name = "product_image")
    private String productImage;        // Snapshot of main image URL

    @Column(name = "sku")
    private String sku;                 // Snapshot of SKU at order time

    // ── Seller ────────────────────────────────────────────────────────────────
    @Column(name = "seller_id")
    private Long sellerId;              // References SellerProfile.id

    // ── Pricing snapshot ──────────────────────────────────────────────────────
    // Store price at time of order — product price may change later
    @Column(name = "unit_price", precision = 10, scale = 2, nullable = false)
    private BigDecimal unitPrice;       // Selling price at order time

    @Column(name = "special_price", precision = 10, scale = 2)
    private BigDecimal specialPrice;    // Special/MRP price at order time

    @Column(name = "buying_price", precision = 10, scale = 2)
    private BigDecimal buyingPrice;     // Cost price — for margin reporting

    @Column(name = "tax_percentage")
    private Double taxPercentage;

    @Column(name = "hsn_code")
    private String hsnCode;

    // ── Quantity ──────────────────────────────────────────────────────────────
    @Column(name = "quantity", nullable = false)
    private Integer quantity = 1;

    // ── Subtotal ──────────────────────────────────────────────────────────────
    // unitPrice × quantity — computed and stored for fast reporting
    @Column(name = "subtotal", precision = 10, scale = 2)
    private BigDecimal subtotal;

    // ── Item-level status ─────────────────────────────────────────────────────
    // Mirrors Order.status but per-item (useful for partial fulfilment)
    @Column(name = "item_status")
    private String itemStatus = "PENDING";

    // ── Platform ──────────────────────────────────────────────────────────────
    @Column(name = "platform")
    private String platform = "starial";  // Which platform this item was ordered from

    // ── Variant info ─────────────────────────────────────────────────────────
    @Column(name = "variant_info")
    private String variantInfo;           // JSON: {"color":"Red","size":"M"} — optional
}