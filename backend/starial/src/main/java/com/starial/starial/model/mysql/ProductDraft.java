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
 * Staging model for seller-submitted products (product_data table).
 *
 * NEW FIELDS (attribute / variant system):
 *   attributeOrder  → attribute_order  (TEXT) — comma-separated attribute names, e.g. "Color,Size"
 *   variantsJson    → variants_json    (TEXT) — JSON array of variant objects submitted with the draft
 *                     Each element mirrors ProductVariant fields + attributeValueIds string.
 *                     AdminController reads this JSON when approving the draft to create
 *                     rows in product_variants.
 *
 * NOTE: variantsJson is WRITE-ONLY from the seller form. It is parsed and persisted
 *       to product_variants by AdminController.approveProduct(). It is not used
 *       at query time — use ProductVariantRepository.findByProductId() for that.
 */
@Data
@Entity
@Table(name = "product_data")
@JsonIgnoreProperties(ignoreUnknown = true)
public class ProductDraft {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // ── Core Info ─────────────────────────────────────────────────────────────

    @Column(name = "name", nullable = false)
    private String name;

    /** simple_product | variable_product | digital_product */
    @Column(name = "type")
    private String type;

    @Column(name = "category_id")
    private Long categoryId;

    @Transient
    @JsonProperty("category")
    public void setCategoryFromJson(Object categoryObj) {
        if (categoryObj instanceof Map) {
            Map<?, ?> map = (Map<?, ?>) categoryObj;
            if (map.containsKey("id")) {
                this.categoryId = Long.valueOf(map.get("id").toString());
            }
        } else if (categoryObj != null) {
            try { this.categoryId = Long.valueOf(categoryObj.toString()); }
            catch (NumberFormatException ignored) {}
        }
    }

    @JsonProperty("categoryId")
    public Long getCategoryId() { return this.categoryId; }

    @Column(name = "subcategory_id")
    private Long subcategoryId;

    @Column(name = "seller_id")
    private Long sellerId;

    @Column(name = "brand_id")
    private Long brandId;

    /** Matches PHP: brand field (string name, not ID) */
    @JsonAlias({"brand_name", "brandName", "brand"})
    @Column(name = "brand_name")
    private String brandName;

    @JsonProperty("brandName")
    public String getBrandName() { return brandName; }

    /** PENDING | APPROVED | REJECTED */
    @Column(name = "product_status")
    private String productStatus;

    // ── Pricing ───────────────────────────────────────────────────────────────

    @Column(name = "price")
    private Double price;

    @JsonAlias({"special_price", "specialPrice"})
    @Column(name = "special_price")
    private Double specialPrice;

    @JsonProperty("specialPrice")
    public Double getSpecialPrice() { return specialPrice; }

    @JsonAlias({"buying_price", "buyingPrice"})
    @Column(name = "buying_price")
    private Double buyingPrice;

    @JsonProperty("buyingPrice")
    public Double getBuyingPrice() { return buyingPrice; }

    @Column(name = "is_prices_inclusive_tax")
    private Integer isPricesInclusiveTax;

    @Column(name = "tax_ids")
    private String taxIds;

    @JsonAlias({"tax_percentage", "taxPercentage"})
    @Column(name = "tax_percentage")
    private Double taxPercentage;

    // ── Descriptions ──────────────────────────────────────────────────────────

    @Column(name = "short_description", columnDefinition = "TEXT")
    private String shortDescription;

    @Column(name = "description", columnDefinition = "TEXT")
    private String description;

    @Column(name = "extra_description", columnDefinition = "TEXT")
    private String extraDescription;

    @Column(name = "tags")
    private String tags;

    // ── Media ─────────────────────────────────────────────────────────────────

    @Column(name = "image")
    private String image;

    @Column(name = "other_images", columnDefinition = "TEXT")
    private String otherImages;

    @Column(name = "video_type")
    private String videoType;

    @JsonAlias({"video_link", "videoLink", "video"})
    @Column(name = "video")
    private String video;

    @JsonProperty("video")
    public String getVideo() { return video; }

    @Column(name = "seo_og_image")
    private String seoOgImage;

    // ── Inventory ─────────────────────────────────────────────────────────────

    @Column(name = "sku", unique = true)
    private String sku;

    @Column(name = "stock")
    private Integer stock;

    @Column(name = "stock_status")
    private Integer stockStatus;

    @Column(name = "stock_management_enabled")
    private Integer stockManagementEnabled;

    @Column(name = "stock_type")
    private String stockType;

    @Column(name = "availability")
    private Integer availability;

    // ── Physical / Dimensions ─────────────────────────────────────────────────

    @Column(name = "weight", nullable = false)
    private Double weight = 0.0;

    @Column(name = "height", nullable = false)
    private Double height = 0.0;

    @Column(name = "breadth", nullable = false)
    private Double breadth = 0.0;

    @Column(name = "length", nullable = false)
    private Double length = 0.0;

    // ── Order / Quantity Settings ─────────────────────────────────────────────

    @Column(name = "total_allowed_quantity")
    private Integer totalAllowedQuantity;

    @Column(name = "minimum_order_quantity")
    private Integer minimumOrderQuantity;

    @Column(name = "quantity_step_size")
    private Integer quantityStepSize;

    // ── Delivery ──────────────────────────────────────────────────────────────

    @Column(name = "deliverable_type")
    private Integer deliverableType;

    @Column(name = "deliverable_zipcodes", columnDefinition = "TEXT")
    private String deliverableZipcodes;

    @Column(name = "deliverable_city_type")
    private Integer deliverableCityType;

    @Column(name = "deliverable_cities", columnDefinition = "TEXT")
    private String deliverableCities;

    @Column(name = "pickup_location")
    private String pickupLocation;

    @Column(name = "cod_allowed")
    private Integer codAllowed;

    @Column(name = "is_returnable")
    private Integer isReturnable;

    @Column(name = "is_cancelable")
    private Integer isCancelable;

    @Column(name = "cancelable_till")
    private String cancelableTill;

    @Column(name = "is_attachment_required")
    private Integer isAttachmentRequired;

    @Column(name = "warranty_period")
    private String warrantyPeriod;

    @Column(name = "guarantee_period")
    private String guaranteePeriod;

    @Column(name = "made_in")
    private String madeIn;

    @Column(name = "hsn_code")
    private String hsnCode;

    @Column(name = "indicator")
    private Integer indicator;

    // ── Download (Digital Products) ───────────────────────────────────────────

    @Column(name = "download_allowed")
    private Integer downloadAllowed;

    @Column(name = "download_link_type")
    private String downloadLinkType;

    @Column(name = "download_link")
    private String downloadLink;

    // ── SEO ───────────────────────────────────────────────────────────────────

    @Column(name = "seo_page_title")
    private String seoPageTitle;

    @Column(name = "seo_meta_keywords")
    private String seoMetaKeywords;

    @Column(name = "seo_meta_description", columnDefinition = "TEXT")
    private String seoMetaDescription;

    @Column(name = "addon_products", columnDefinition = "TEXT")
    private String addonProducts;

    // ── Product Attributes ────────────────────────────────────────────────────

    @Column(name = "material") private String material;
    @Column(name = "color")    private String color;
    @Column(name = "size")     private String size;

    /**
     * NEW: Comma-separated attribute names used for variation.
     * e.g. "Color,Size" — mirrors PHP attribute_order column in products table.
     * Used by AdminController when copying draft → products table.
     */
    @Column(name = "attribute_order")
    private String attributeOrder;

    /**
     * NEW: JSON array of variant objects submitted with the product draft.
     *
     * Each element has the shape:
     * {
     *   "price": 299.0,
     *   "specialPrice": 249.0,
     *   "sku": "SHIRT-RED-M",
     *   "stock": 50,
     *   "weight": 0.3,
     *   "height": 0.0,
     *   "breadth": 0.0,
     *   "length": 0.0,
     *   "availability": 1,
     *   "status": 1,
     *   "attributeValueIds": "Color:Red,Size:M"
     * }
     *
     * AdminController.approveProduct() reads this JSON and inserts rows
     * into the product_variants table for each element.
     *
     * Stored as TEXT (JSON string) in product_data.variants_json.
     */
    @Column(name = "variants_json", columnDefinition = "TEXT")
    private String variantsJson;

    // ── Book Attributes ───────────────────────────────────────────────────────

    @Column(name = "page_count")    private Integer pageCount;
    @Column(name = "author")        private String  author;
    @Column(name = "publisher")     private String  publisher;
    @Column(name = "book_type")     private String  bookType;
    @Column(name = "subject")       private String  subject;
    @Column(name = "class_level")   private String  classLevel;
    @Column(name = "language")      private String  language;
    @Column(name = "medium")        private String  medium;
    @Column(name = "board")         private String  board;
    @Column(name = "stream")        private String  stream;
    @Column(name = "academic_year") private String  academicYear;

    // ── Ratings ───────────────────────────────────────────────────────────────

    @Column(name = "rating")
    private Double rating;

    @Column(name = "no_of_ratings")
    private Integer noOfRatings;

    @Column(name = "status")
    private Integer status;

    @Column(name = "date_added")
    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    private LocalDateTime dateAdded;

    // ── Platform / Multi-Channel Fields ──────────────────────────────────────

    @Column(name = "platforms")
    private String platforms;

    @Column(name = "am_listing_id")   private String  amListingId;
    @Column(name = "am_condition")    private String  amCondition;
    @Column(name = "am_gift_wrap")    private Integer amGiftWrap;

    @Column(name = "fl_vertical")       private String flVertical;
    @Column(name = "fl_return_policy")  private String flReturnPolicy;
    @Column(name = "fl_style_code")     private String flStyleCode;

    @Column(name = "mes_color_family")  private String  mesColorFamily;
    @Column(name = "mes_fabric")        private String  mesFabric;
    @Column(name = "mes_fragile")       private Integer mesFragile;
}