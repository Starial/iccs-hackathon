package com.starial.starial.model.mysql;

import com.fasterxml.jackson.annotation.JsonAlias;
import com.fasterxml.jackson.annotation.JsonFormat;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDateTime;
import java.util.Map;

/**
 * Maps to the REAL production "products" table.
 *
 * Field alignment with PHP add_product.php form:
 *   - category_id     : TEXT (comma-separated legacy values e.g. "130,274")
 *   - tax             : DOUBLE (was incorrectly typed as Integer)
 *   - video           : DB column is "video" (PHP form field name is "video")
 *   - addon_product   : TEXT — PHP addon_product[] multi-select
 *   - deliverable_city_type : TINYINT (added — PHP deliverable_city_type select)
 *   - deliverable_cities    : TEXT    (added — PHP deliverable_cities[] multi-select)
 *   - is_attachment_required: TINYINT (added — PHP is_attachment_required checkbox)
 *   - indicator       : TINYINT (0=None, 1=Veg, 2=Non-Veg)
 *   - cod_allowed     : TINYINT
 *   - is_returnable   : TINYINT
 *   - is_cancelable   : TINYINT
 *   - is_prices_inclusive_tax : TINYINT
 */
@Data
@Entity
@Table(name = "products")
@JsonIgnoreProperties(ignoreUnknown = true)
public class Product {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "product_identity")
    private String productIdentity;

    // ─── category_id is TEXT in DB (comma-separated legacy) ───────────────────
    @Column(name = "category_id", columnDefinition = "TEXT")
    private String categoryIdRaw;

    @Transient
    private Long categoryId;

    @PostLoad
    public void parseCategoryId() {
        if (this.categoryIdRaw != null && !this.categoryIdRaw.isBlank()) {
            try {
                String raw = this.categoryIdRaw.trim();
                if (raw.contains(",")) raw = raw.split(",")[0].trim();
                this.categoryId = Long.valueOf(raw);
            } catch (NumberFormatException ignored) {
                this.categoryId = null;
            }
        }
    }

    public void setCategoryId(Long categoryId) {
        this.categoryId = categoryId;
        this.categoryIdRaw = categoryId != null ? String.valueOf(categoryId) : null;
    }

    @JsonProperty("categoryId")
    public Long getCategoryId() { return this.categoryId; }

    @Transient
    @JsonProperty("category")
    public void setCategoryFromJson(Object categoryObj) {
        if (categoryObj instanceof Map) {
            Map<?, ?> map = (Map<?, ?>) categoryObj;
            if (map.containsKey("id")) setCategoryId(Long.valueOf(map.get("id").toString()));
        } else if (categoryObj != null) {
            try { setCategoryId(Long.valueOf(categoryObj.toString())); }
            catch (NumberFormatException ignored) {}
        }
    }

    @Column(name = "seller_id")
    private Long sellerId;

    /** FIX: DB column is DOUBLE, not Integer */
    @Column(name = "tax")
    private Double tax;

    @Column(name = "row_order")
    private Integer rowOrder;

    /** simple_product | variable_product | digital_product */
    @Column(name = "type")
    private String type;

    @Column(name = "stock_type")
    private String stockType;

    @Column(name = "name", nullable = false)
    private String name;

    @Column(name = "short_description", columnDefinition = "TEXT")
    private String shortDescription;

    @Column(name = "slug")
    private String slug;

    /** 0=None, 1=Veg, 2=Non-Veg (TINYINT) — PHP: indicator select */
    @Column(name = "indicator")
    private Integer indicator;

    /** 0=No, 1=Yes (TINYINT) — PHP: cod_allowed checkbox */
    @Column(name = "cod_allowed")
    private Integer codAllowed;

    /** 0=No, 1=Yes (TINYINT) — PHP: download_allowed checkbox */
    @Column(name = "download_allowed")
    private Integer downloadAllowed;

    /** self_hosted | add_link — PHP: download_link_type */
    @Column(name = "download_type")
    private String downloadType;

    @Column(name = "download_link")
    private String downloadLink;

    @Column(name = "minimum_order_quantity")
    private Integer minimumOrderQuantity;

    @Column(name = "quantity_step_size")
    private Integer quantityStepSize;

    @Column(name = "total_allowed_quantity")
    private Integer totalAllowedQuantity;

    /** 0=No, 1=Yes (TINYINT) */
    @Column(name = "is_prices_inclusive_tax")
    private Integer isPricesInclusiveTax;

    /** 0=No, 1=Yes (TINYINT) */
    @Column(name = "is_returnable")
    private Integer isReturnable;

    /** 0=No, 1=Yes (TINYINT) */
    @Column(name = "is_cancelable")
    private Integer isCancelable;

    /**
     * FIX: Added — matches PHP is_attachment_required checkbox (TINYINT).
     * 0=No, 1=Yes
     */
    @Column(name = "is_attachment_required")
    private Integer isAttachmentRequired;

    /** e.g. "received" — PHP: cancelable_till */
    @Column(name = "cancelable_till")
    private String cancelableTill;

    @Column(name = "image")
    private String image;

    /** JSON array of image URLs */
    @Column(name = "other_images", columnDefinition = "TEXT")
    private String otherImages;

    /** none | self_hosted | youtube | vimeo */
    @Column(name = "video_type")
    private String videoType;

    /**
     * FIX: DB column name is "video" matching PHP form field "video".
     * PHP stores YouTube/Vimeo URLs and self-hosted file paths here.
     */
    @Column(name = "video")
    private String video;

    /** Comma-separated tags — PHP: tags field */
    @Column(name = "tags", columnDefinition = "TEXT")
    private String tags;

    @Column(name = "warranty_period")
    private String warrantyPeriod;

    @Column(name = "guarantee_period")
    private String guaranteePeriod;

    @Column(name = "made_in")
    private String madeIn;

    @Column(name = "hsn_code")
    private String hsnCode;

    /** Brand name string — PHP: brand field */
    @JsonAlias({"brand_name", "brandName", "brand"})
    @Column(name = "brand")
    private String brand;

    @JsonProperty("brand")
    public String getBrand() { return brand; }

    @Column(name = "sku")
    private String sku;

    @Column(name = "stock")
    private Integer stock;

    /** 0=Out of Stock, 1=In Stock (TINYINT) */
    @Column(name = "availability")
    private Integer availability;

    @Column(name = "rating")
    private Double rating;

    @Column(name = "no_of_ratings")
    private Integer noOfRatings;

    @Column(name = "description", columnDefinition = "TEXT")
    private String description;

    @Column(name = "extra_description", columnDefinition = "TEXT")
    private String extraDescription;

    /**
     * FIX: Added deliverable_city_type to match PHP form and DB.
     * 0=None, 1=All, 2=Included, 3=Excluded (TINYINT)
     */
    @Column(name = "deliverable_city_type")
    private Integer deliverableCityType;

    /**
     * FIX: Added deliverable_cities to match PHP deliverable_cities[] multi-select.
     * Comma-separated city IDs.
     */
    @Column(name = "deliverable_cities", columnDefinition = "TEXT")
    private String deliverableCities;

    /**
     * 0=None, 1=All, 2=Included, 3=Excluded (TINYINT)
     * PHP: deliverable_type select
     */
    @Column(name = "deliverable_type")
    private Integer deliverableType;

    /** Comma-separated zipcodes — PHP: deliverable_zipcodes */
    @Column(name = "deliverable_zipcodes", columnDefinition = "TEXT")
    private String deliverableZipcodes;

    /** PHP: pickup_location select */
    @Column(name = "pickup_location")
    private String pickupLocation;

    /** 0=Inactive, 1=Active (TINYINT) */
    @Column(name = "status")
    private Integer status;

    @Column(name = "attribute_order")
    private String attributeOrder;

    /** PHP: seo_page_title */
    @Column(name = "seo_page_title")
    private String seoPageTitle;

    /** PHP: seo_meta_keywords */
    @Column(name = "seo_meta_keywords")
    private String seoMetaKeywords;

    /** PHP: seo_meta_description */
    @Column(name = "seo_meta_description", columnDefinition = "TEXT")
    private String seoMetaDescription;

    /** PHP: seo_og_image — open graph image */
    @Column(name = "seo_og_image")
    private String seoOgImage;

    @Column(name = "date_added")
    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    private LocalDateTime dateAdded;

    /**
     * FIX: PHP addon_product[] multi-select → stored as comma-separated IDs.
     * DB column: addon_product (TEXT)
     */
    @Column(name = "addon_product", columnDefinition = "TEXT")
    private String addonProduct;
}