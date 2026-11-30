package com.starial.starial.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.util.UUID;

@Data
@AllArgsConstructor
@NoArgsConstructor
@Entity
@Table(name = "customers")
public class Customer {

    @Id
    private String id; // UUID

    @Column(nullable = false, unique = true)
    private String email;

    private String username;
    private String profilePhotoUrl;
    private String role; // "CUSTOMER" | "SELLER" | "ADMIN"

    // ── Auth ──────────────────────────────────────────────────────────────────
    /**
     * BCrypt-hashed password.
     * NULL for pure Google-OAuth users who have never set a password.
     * JsonIgnore: never send this to frontend.
     */
    @JsonIgnore
    @Column(name = "password")
    private String password;

    /**
     * Mobile / phone number.
     * Optional at signup; required during vendor registration.
     */
    @Column(name = "mobile")
    private String mobile;

    /**
     * Login provider: "GOOGLE" | "EMAIL" | "PHONE"
     * Helps frontend know whether to show "set password" prompt.
     */
    @Column(name = "provider")
    private String provider; // "GOOGLE" | "EMAIL" | "PHONE"

    /**
     * Convenience flag — true when password column is non-null.
     * Computed at read time; not a DB column.
     * Frontend uses this to decide whether to show "Set Password" in vendor form.
     */
    @Transient
    public boolean isHasPassword() {
        return password != null && !password.isBlank();
    }

    // ── Location ──────────────────────────────────────────────────────────────
    private Double latitude;
    private Double longitude;

    private String refreshToken;

    // ── Seller Profile link ───────────────────────────────────────────────────
    @OneToOne(mappedBy = "customer", cascade = CascadeType.ALL, fetch = FetchType.LAZY)
    @JsonIgnoreProperties("customer")
    private SellerProfile sellerProfile;

    // ── Constructor for Google OAuth2 Login ───────────────────────────────────
    public Customer(String email, String username, String profilePhotoUrl) {
        this.id       = UUID.randomUUID().toString();
        this.email    = email;
        this.username = username;
        this.profilePhotoUrl = profilePhotoUrl;
        this.role     = "CUSTOMER";
        this.provider = "GOOGLE";
    }

    // ── Constructor for Email + Password signup ────────────────────────────────
    public Customer(String email, String username, String hashedPassword, String mobile) {
        this.id       = UUID.randomUUID().toString();
        this.email    = email;
        this.username = username;
        this.password = hashedPassword;
        this.mobile   = mobile;
        this.role     = "CUSTOMER";
        this.provider = "EMAIL";
    }
}