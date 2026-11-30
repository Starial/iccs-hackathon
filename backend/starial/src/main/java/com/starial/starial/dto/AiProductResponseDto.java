package com.starial.starial.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import lombok.Data;
import java.util.List;

@Data
@JsonIgnoreProperties(ignoreUnknown = true)
public class AiProductResponseDto {
    private String productName;
    private String brand;
    private String productType;
    private String structure;
    private String shortDescription;
    private String description;
    private String category;
    private String subCategory;
    private String madeIn; // <--- ADDED: To capture Country of Origin
    private List<String> tags;

    // Flexible types to handle AI variations
    private List<String> deliverableZipcodes;
    private Object deliverableType;

    private PricingDto pricing;
    private InventoryDto inventory;
    private PhysicalAttributesDto physicalAttributes;
    private BookAttributesDto bookAttributes;
    private SeoDto seo;
    private DeliveryDto delivery;

    @Data
    @JsonIgnoreProperties(ignoreUnknown = true)
    public static class PricingDto {
        private Double basePrice;
        private Double taxPercentage; // <--- CAPTURES GST (e.g., 18.0)
        private boolean taxIncluded;
        private String hsnCode;
        private Integer indicator;
    }

    @Data
    @JsonIgnoreProperties(ignoreUnknown = true)
    public static class InventoryDto {
        private Integer stockQuantity;
        private Integer minOrderQuantity;
        private Integer maxOrderQuantity;
        private boolean codAllowed;
        private boolean returnable;
        private boolean cancelable;
    }

    @Data
    @JsonIgnoreProperties(ignoreUnknown = true)
    public static class PhysicalAttributesDto {
        private Double weight;
        private Double height;
        private Double width;
        private Double length;
        private String material;
        private String size;
        private String color;
    }

    @Data
    @JsonIgnoreProperties(ignoreUnknown = true)
    public static class BookAttributesDto {
        private Integer pageCount;
        private String bookType;
        private String subject;
        private String publisher;
        private String author;
        private String classLevel;
        private String language;
        private String medium;
        private String board;
        private String stream;
        private String academicYear;
    }

    @Data
    @JsonIgnoreProperties(ignoreUnknown = true)
    public static class SeoDto {
        private String seoTitle;
        private String metaDescription;
        private List<String> metaKeywords;
    }

    @Data
    @JsonIgnoreProperties(ignoreUnknown = true)
    public static class DeliveryDto {
        private String warrantyPeriodMonths;
        private String guaranteePeriodMonths;
    }
}