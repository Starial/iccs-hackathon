package com.starial.starial.model.mysql;

import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDateTime;

/**
 * Maps to the MySQL "venders" table (your real Hostinger DB).
 *
 * KEY FIX: natural_identity_card → national_identity_card
 *   The DB column is `national_identity_card` but the old code mapped it
 *   to `natural_identity_card`, causing Hibernate to look for a non-existent
 *   column and silently store/retrieve null for identity card documents.
 */
@Entity
@Table(name = "venders")
@Data
public class Vender {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // ── Link to local Postgres Customer (auth) ────────────────────────────────
    @Column(name = "customer_id")
    private String customerId;

    @Column(name = "customer_email")
    private String customerEmail;

    // ── Personal Details ──────────────────────────────────────────────────────
    @Column(name = "name")
    private String name;

    @Column(name = "mobile")
    private String mobile;

    @Column(name = "address", columnDefinition = "TEXT")
    private String address;

    // ── Store Details ─────────────────────────────────────────────────────────
    @Column(name = "store_name")
    private String storeName;

    @Column(name = "mark_name")
    private String markName;

    private String slug;

    @Column(name = "store_description", columnDefinition = "TEXT")
    private String storeDescription;

    private String logo;

    @Column(name = "logo_bg_image")
    private String logoBgImage;

    @Column(name = "store_url")
    private String storeUrl;

    // ── Category & Delivery ───────────────────────────────────────────────────
    @Column(name = "category_ids", columnDefinition = "TEXT")
    private String categoryIds;

    @Column(name = "serviceable_zipcodes", columnDefinition = "TEXT")
    private String serviceableZipcodes;

    @Column(name = "serviceable_cities", columnDefinition = "TEXT")
    private String serviceableCities;

    // ── Tax Details ───────────────────────────────────────────────────────────
    @Column(name = "tax_name")
    private String taxName;

    @Column(name = "tax_number")
    private String taxNumber;

    // ── Bank Details ──────────────────────────────────────────────────────────
    @Column(name = "bank_name")
    private String bankName;          // FIX: was missing entirely — seller_data.bank_name requires this

    @Column(name = "bank_code")
    private String bankCode;

    @Column(name = "account_name")
    private String accountName;

    @Column(name = "account_number")
    private String accountNumber;

    @Column(name = "pan_number")
    private String panNumber;

    // ── Documents ─────────────────────────────────────────────────────────────
    @Column(name = "authorized_signature")
    private String authorizedSignature;

    // FIX: was "natural_identity_card" — actual DB column is "national_identity_card"
    @Column(name = "national_identity_card")
    private String nationalIdentityCard;

    @Column(name = "address_proof")
    private String addressProof;

    // ── SEO ───────────────────────────────────────────────────────────────────
    @Column(name = "seo_page_title")
    private String seoPageTitle;

    @Column(name = "seo_meta_keywords")
    private String seoMetaKeywords;

    @Column(name = "seo_meta_description")
    private String seoMetaDescription;

    @Column(name = "seo_og_image")
    private String seoOgImage;

    // ── Subscription Plan ─────────────────────────────────────────────────────
    // Chosen by the seller during registration: "starter" | "growth" | "scale"
    @Column(name = "selected_plan")
    private String selectedPlan;

    // ── Status & Metrics ──────────────────────────────────────────────────────
    @Column(name = "vendor_status")
    private String vendorStatus;

    private Double rating;

    @Column(name = "no_of_ratings")
    private Integer noOfRatings;

    @Column(name = "stock_off")
    private Double stockOff;

    private Double commission;

    @Column(name = "permissions", columnDefinition = "TEXT")
    private String permissions;

    @Column(name = "date_added")
    private LocalDateTime dateAdded;
}