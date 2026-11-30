package com.starial.starial.model.mysql;

import com.fasterxml.jackson.annotation.JsonFormat;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

/**
 * Order entity — MySQL (Hostinger secondary DB).
 * Scanned by SecondaryDbConfig via com.starial.starial.model.mysql.
 * Table: orders (auto-created by hibernate.hbm2ddl.auto=update)
 *
 * Columns match the user-specified field list:
 *   user_id, address_id, mobile, total, delivery_charge,
 *   is_delivery_charge_returnable, wallet_balance, promo_code,
 *   promo_discount, discount, total_payable, final_total,
 *   payment_method, is_cod_collected, latitude, longitude,
 *   address, delivery_time, status, delivery_date, date_added,
 *   otp, email, notes, dog_available, ringbell_available,
 *   attachments, is_pos_order, is_shiprocket_order
 *
 * Additional fields added for Starial multi-platform support:
 *   platform, payment_status, seller_id, coupon_code
 */
@Data
@Entity
@Table(name = "orders")
@JsonIgnoreProperties(ignoreUnknown = true)
public class Order {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // ── Customer identity ─────────────────────────────────────────────────────
    // user_id references Customer.id (PostgreSQL primary DB — stored as String UUID)
    @Column(name = "user_id")
    private String userId;          // Customer UUID from PostgreSQL

    @Column(name = "email")
    private String email;

    @Column(name = "mobile")
    private String mobile;

    // ── Delivery address ───────────────────────────────────────────────────────
    @Column(name = "address_id")
    private Long addressId;         // FK to saved address (future AddressBook entity)

    @Column(name = "address", columnDefinition = "TEXT")
    private String address;         // Full address string (denormalised for speed)

    @Column(name = "latitude")
    private Double latitude;

    @Column(name = "longitude")
    private Double longitude;

    // ── Seller ─────────────────────────────────────────────────────────────────
    // seller_id references SellerProfile.id (PostgreSQL primary DB)
    @Column(name = "seller_id")
    private Long sellerId;

    // ── Platform ───────────────────────────────────────────────────────────────
    // Platform the order came through: starial | amazon | flipkart | meesho
    @Column(name = "platform")
    private String platform = "starial";

    // ── Pricing breakdown ──────────────────────────────────────────────────────
    @Column(name = "total", precision = 10, scale = 2)
    private BigDecimal total;               // Sum of all item prices before discounts

    @Column(name = "delivery_charge", precision = 10, scale = 2)
    private BigDecimal deliveryCharge;

    @Column(name = "is_delivery_charge_returnable")
    private Integer isDeliveryChargeReturnable = 0;  // 1=yes, 0=no

    @Column(name = "wallet_balance", precision = 10, scale = 2)
    private BigDecimal walletBalance;       // Wallet amount applied

    @Column(name = "promo_code")
    private String promoCode;

    @Column(name = "promo_discount", precision = 10, scale = 2)
    private BigDecimal promoDiscount;

    @Column(name = "coupon_code")
    private String couponCode;              // Starial platform coupon

    @Column(name = "discount", precision = 10, scale = 2)
    private BigDecimal discount;            // Total discount applied

    @Column(name = "total_payable", precision = 10, scale = 2)
    private BigDecimal totalPayable;        // total + delivery - discounts

    @Column(name = "final_total", precision = 10, scale = 2)
    private BigDecimal finalTotal;          // Amount actually charged

    // ── Payment ────────────────────────────────────────────────────────────────
    // payment_method: COD | ONLINE | WALLET | UPI | CARD | NETBANKING
    @Column(name = "payment_method")
    private String paymentMethod;

    // payment_status: PENDING | PAID | FAILED | REFUNDED
    @Column(name = "payment_status")
    private String paymentStatus = "PENDING";

    @Column(name = "is_cod_collected")
    private Integer isCodCollected = 0;    // 1 = COD amount collected by delivery agent

    // ── Order status ───────────────────────────────────────────────────────────
    // PENDING → CONFIRMED → PROCESSING → SHIPPED → DELIVERED
    //                    ↘ CANCELLED
    //                              ↘ RETURNED → REFUNDED
    @Column(name = "status")
    private String status = "PENDING";

    // ── Delivery scheduling ────────────────────────────────────────────────────
    @Column(name = "delivery_time")
    private String deliveryTime;           // Preferred slot e.g. "10am-12pm"

    @Column(name = "delivery_date")
    @JsonFormat(pattern = "yyyy-MM-dd")
    private java.time.LocalDate deliveryDate;

    // ── Timestamps ────────────────────────────────────────────────────────────
    @Column(name = "date_added")
    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    private LocalDateTime dateAdded;

    @Column(name = "updated_at")
    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    private LocalDateTime updatedAt;

    // ── OTP / security ────────────────────────────────────────────────────────
    @Column(name = "otp")
    private String otp;                    // Delivery confirmation OTP

    // ── Extra delivery instructions ───────────────────────────────────────────
    @Column(name = "notes", columnDefinition = "TEXT")
    private String notes;

    @Column(name = "dog_available")
    private Integer dogAvailable = 0;      // 1 = dog at delivery address

    @Column(name = "ringbell_available")
    private Integer ringbellAvailable = 1; // 1 = ring bell on arrival

    // ── Attachments ───────────────────────────────────────────────────────────
    @Column(name = "attachments", columnDefinition = "TEXT")
    private String attachments;            // JSON array of image URLs

    // ── Order source flags ────────────────────────────────────────────────────
    @Column(name = "is_pos_order")
    private Integer isPosOrder = 0;        // 1 = created via POS terminal

    @Column(name = "is_shiprocket_order")
    private Integer isShiprocketOrder = 0; // 1 = fulfillment via Shiprocket

    // ── Order items (one-to-many) ─────────────────────────────────────────────
    // Stored in order_items table.
    // CascadeType.ALL: saving Order saves its items.
    // orphanRemoval: removing an item from the list deletes its DB row.
    @OneToMany(mappedBy = "order", cascade = CascadeType.ALL,
            orphanRemoval = true, fetch = FetchType.EAGER)
    private List<OrderItem> items = new ArrayList<>();
}