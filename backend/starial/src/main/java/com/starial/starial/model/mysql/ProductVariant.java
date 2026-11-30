package com.starial.starial.model.mysql;

import com.fasterxml.jackson.annotation.JsonFormat;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDateTime;

/**
 * Maps to the REAL production "product_variants" table.
 *
 * FIX: price, special_price, final_taxed_price are DOUBLE in DB — not BigDecimal.
 *      weight, height, breadth, length are FLOAT NOT NULL DEFAULT 0 — matched to Double.
 *      availability is TINYINT(4) — mapped to Integer.
 */
@Data
@Entity
@Table(name = "product_variants")
@JsonIgnoreProperties(ignoreUnknown = true)
public class ProductVariant {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // NOT NULL in DB
    @Column(name = "product_id", nullable = false)
    private Long productId;

    @Column(name = "attribute_value_ids", columnDefinition = "TEXT")
    private String attributeValueIds;

    @Column(name = "attribute_set")
    private String attributeSet;

    // FIX: DOUBLE NOT NULL in DB
    @Column(name = "price", nullable = false)
    private Double price;

    // FIX: DOUBLE DEFAULT 0 in DB
    @Column(name = "special_price")
    private Double specialPrice;

    @Column(name = "sku")
    private String sku;

    @Column(name = "stock")
    private Integer stock;

    // FIX: FLOAT NOT NULL DEFAULT 0 in DB
    @Column(name = "weight")
    private Double weight;

    @Column(name = "height")
    private Double height;

    @Column(name = "breadth")
    private Double breadth;

    @Column(name = "length")
    private Double length;

    @Column(name = "images", columnDefinition = "TEXT")
    private String images;

    // FIX: TINYINT(4) in DB — Integer is correct
    @Column(name = "availability")
    private Integer availability;

    // status: TINYINT NOT NULL DEFAULT 1
    @Column(name = "status")
    private Integer status;

    @Column(name = "date_added")
    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    private LocalDateTime dateAdded;

    // FIX: DOUBLE DEFAULT NULL in DB
    @Column(name = "final_taxed_price")
    private Double finalTaxedPrice;
}