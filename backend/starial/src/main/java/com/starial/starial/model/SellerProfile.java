package com.starial.starial.model;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@AllArgsConstructor
@NoArgsConstructor
@Entity
@Table(name = "seller_data")
public class SellerProfile {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // Link back to the Customer
    @OneToOne
    @JoinColumn(name = "user_id", referencedColumnName = "id")
    @JsonIgnoreProperties("sellerProfile")
    private Customer customer;

    // Store identity
    private String slug;


    // Store details
    private String markName;           // store/shop name
    private String storeDescription;
    private String logo;               // logo image URL

    // Ratings
    private Double stockOff;
    private Integer noOfRatings;
    private Double rating;

    // Bank details
    private String bankCode;
    private String accountName;
    private String accountNumber;

    // KYC Documents
    private String naturalIdentityCard;   // Aadhar / national ID URL
    private String addressProof;          // address proof URL
    private String authorizedSignature;   // signature URL

    // Tax / GST
    private String panNumber;
    private String taxName;
    private String taxNumber;

    // Admin controls
    private String permissions;
    private Double commission;

    // Status: PENDING | APPROVED | REJECTED | BLACKLISTED
    private String vendorStatus;

    // SEO
    private String seoPageTitle;
    private String seoMetaKeywords;
    private String seoMetaDescription;

    // Branding
    private String logoBgImage;

    // Timestamps
    private LocalDateTime dateAdded;
}