package com.starial.starial.controller;

import com.starial.starial.model.*;
import com.starial.starial.model.mysql.Product;
import com.starial.starial.model.mysql.Category;
import com.starial.starial.model.mysql.ProductVariant;
import com.starial.starial.repository.mysql.CategoryRepository;
import com.starial.starial.repository.primary.ProductFaqRepository;
import com.starial.starial.repository.primary.ProductRatingRepository;
import com.starial.starial.repository.mysql.ProductRepository;
import com.starial.starial.repository.mysql.ProductVariantRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.*;

/**
 * ApiController — public & authenticated product/category/variant/rating/FAQ endpoints.
 *
 * FIX 1: Product has no price fields — pulled from product_variants.
 * FIX 2: List endpoint (/api/products) uses SUMMARY mode — excludes heavy text fields
 *         (description, extraDescription) that caused ClientAbortException when the
 *         client disconnected mid-stream on large paginated responses.
 *         Detail endpoint (/api/products/{id}) uses FULL mode — all fields included.
 */
@RestController
@RequestMapping("/api")
@CrossOrigin(origins = "*")
public class ApiController {

    @Autowired private ProductRepository      productRepo;
    @Autowired private CategoryRepository     categoryRepo;
    @Autowired private ProductVariantRepository variantRepo;
    @Autowired private ProductRatingRepository  ratingRepo;
    @Autowired private ProductFaqRepository    faqRepo;

    // ==========================================
    //        CATEGORIES (READ ONLY - MySQL)
    // ==========================================

    @GetMapping("/categories")
    public ResponseEntity<List<Category>> getAllCategories() {
        return ResponseEntity.ok(categoryRepo.findAll());
    }

    @GetMapping("/categories/{parentId}/subcategories")
    public List<Category> getSubcategories(@PathVariable Long parentId) {
        return categoryRepo.findByParentId(parentId);
    }

    // ==========================================
    //   PRODUCTS — LIST (paginated, SUMMARY)
    // ==========================================

    @GetMapping("/products")
    public ResponseEntity<Page<Map<String, Object>>> getProducts(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) Long categoryId,
            @RequestParam(defaultValue = "0")  int page,
            @RequestParam(defaultValue = "24") int size
    ) {
        Pageable pageable = PageRequest.of(page, size);
        Page<Product> productPage;

        if (search != null && !search.trim().isEmpty()) {
            productPage = productRepo.findByStatusAndNameContainingIgnoreCase(1, search.trim(), pageable);
        } else if (categoryId != null) {
            productPage = productRepo.findActiveByCategoryIdRaw(String.valueOf(categoryId), pageable);
        } else {
            productPage = productRepo.findByStatus(1, pageable);
        }

        // SUMMARY = true → skips description/extraDescription to keep payload small
        List<Map<String, Object>> enriched = new ArrayList<>();
        for (Product p : productPage.getContent()) {
            enriched.add(enrichWithVariantPrice(p, true));
        }

        Page<Map<String, Object>> result = new PageImpl<>(enriched, pageable, productPage.getTotalElements());
        return ResponseEntity.ok(result);
    }

    // ==========================================
    //   PRODUCTS — DETAIL (single, FULL)
    // ==========================================

    @GetMapping("/products/{id}")
    public ResponseEntity<Map<String, Object>> getProductById(@PathVariable Long id) {
        // SUMMARY = false → includes all fields including description/extraDescription
        return productRepo.findById(id)
                .map(p -> ResponseEntity.ok(enrichWithVariantPrice(p, false)))
                .orElse(ResponseEntity.notFound().build());
    }

    // ==========================================
    //          INTERNAL: ENRICHMENT
    // ==========================================

    /**
     * Merges a Product with its cheapest active variant's pricing.
     *
     * @param p       the Product entity
     * @param summary if true, omits heavy text fields (description, extraDescription)
     *                to keep paginated list responses small and avoid mid-stream
     *                ClientAbortException when clients disconnect early.
     */
    private Map<String, Object> enrichWithVariantPrice(Product p, boolean summary) {
        Map<String, Object> m = new LinkedHashMap<>();

        // ── Core fields (always included) ───────────────────────────────────
        m.put("id",              p.getId());
        m.put("name",            p.getName());
        m.put("slug",            p.getSlug());
        m.put("image",           p.getImage());
        m.put("otherImages",     p.getOtherImages());
        m.put("categoryId",      p.getCategoryId());
        m.put("sellerId",        p.getSellerId());
        m.put("brand",           p.getBrand());
        m.put("sku",             p.getSku());
        m.put("stock",           p.getStock());
        m.put("availability",    p.getAvailability());
        m.put("rating",          p.getRating());
        m.put("noOfRatings",     p.getNoOfRatings());
        m.put("shortDescription",p.getShortDescription());
        m.put("tags",            p.getTags());
        m.put("indicator",       p.getIndicator());
        m.put("codAllowed",      p.getCodAllowed());
        m.put("isReturnable",    p.getIsReturnable());
        m.put("isCancelable",    p.getIsCancelable());
        m.put("warrantyPeriod",  p.getWarrantyPeriod());
        m.put("guaranteePeriod", p.getGuaranteePeriod());
        m.put("madeIn",          p.getMadeIn());
        m.put("hsnCode",         p.getHsnCode());
        m.put("type",            p.getType());
        m.put("status",          p.getStatus());
        m.put("dateAdded",       p.getDateAdded());

        // ── Heavy text fields — detail view only ─────────────────────────────
        // Excluded from list responses to prevent large payloads causing
        // ClientAbortException when the client disconnects mid-stream.
        if (!summary) {
            m.put("description",      p.getDescription());
            m.put("extraDescription", p.getExtraDescription());
        }

        // ── Pricing from product_variants ────────────────────────────────────
        // Always picks the cheapest active (status=1) variant.
        List<ProductVariant> variants = variantRepo.findByProductId(p.getId());
        Optional<ProductVariant> activeVariant = variants.stream()
                .filter(v -> v.getStatus() != null && v.getStatus() == 1)
                .min(Comparator.comparingDouble(v -> v.getPrice() != null ? v.getPrice() : Double.MAX_VALUE));

        if (activeVariant.isPresent()) {
            ProductVariant v = activeVariant.get();
            m.put("price",           v.getPrice());
            m.put("specialPrice",    v.getSpecialPrice() != null && v.getSpecialPrice() > 0
                    ? v.getSpecialPrice() : null);
            m.put("finalTaxedPrice", v.getFinalTaxedPrice());
            m.put("variantId",       v.getId());
        } else {
            m.put("price",           null);
            m.put("specialPrice",    null);
            m.put("finalTaxedPrice", null);
            m.put("variantId",       null);
        }

        return m;
    }

    // ==========================================
    //              VARIANTS
    // ==========================================

    @GetMapping("/products/{productId}/variants")
    public List<ProductVariant> getVariantsByProduct(@PathVariable Long productId) {
        return variantRepo.findByProductId(productId);
    }

    @PreAuthorize("hasRole('SELLER') or hasRole('ADMIN')")
    @PostMapping("/variants")
    public ProductVariant createVariant(@RequestBody ProductVariant variant) {
        return variantRepo.save(variant);
    }

    @PreAuthorize("hasRole('SELLER') or hasRole('ADMIN')")
    @PutMapping("/variants/{id}")
    public ResponseEntity<ProductVariant> updateVariant(
            @PathVariable Long id,
            @RequestBody ProductVariant details) {
        return variantRepo.findById(id).map(v -> {
            v.setPrice(details.getPrice());
            v.setSpecialPrice(details.getSpecialPrice());
            v.setStock(details.getStock());
            v.setSku(details.getSku());
            v.setImages(details.getImages());
            v.setAttributeValueIds(details.getAttributeValueIds());
            return ResponseEntity.ok(variantRepo.save(v));
        }).orElse(ResponseEntity.notFound().build());
    }

    @PreAuthorize("hasRole('SELLER') or hasRole('ADMIN')")
    @DeleteMapping("/variants/{id}")
    public ResponseEntity<?> deleteVariant(@PathVariable Long id) {
        variantRepo.deleteById(id);
        return ResponseEntity.ok().build();
    }

    // ==========================================
    //              RATINGS
    // ==========================================

    @GetMapping("/products/{productId}/ratings")
    public List<ProductRating> getRatingsByProduct(@PathVariable Long productId) {
        return ratingRepo.findByProductId(productId);
    }

    @PreAuthorize("isAuthenticated()")
    @PostMapping("/ratings")
    public ProductRating addRating(@RequestBody ProductRating rating) {
        return ratingRepo.save(rating);
    }

    @PreAuthorize("hasRole('ADMIN')")
    @DeleteMapping("/ratings/{id}")
    public ResponseEntity<?> deleteRating(@PathVariable Long id) {
        ratingRepo.deleteById(id);
        return ResponseEntity.ok().build();
    }

    // ==========================================
    //               FAQs
    // ==========================================

    @GetMapping("/products/{productId}/faqs")
    public List<ProductFaq> getFaqsByProduct(@PathVariable Long productId) {
        return faqRepo.findByProductId(productId);
    }

    @PreAuthorize("isAuthenticated()")
    @PostMapping("/faqs")
    public ProductFaq askQuestion(@RequestBody ProductFaq faq) {
        return faqRepo.save(faq);
    }

    @PreAuthorize("hasRole('SELLER') or hasRole('ADMIN')")
    @PutMapping("/faqs/{id}/answer")
    public ResponseEntity<ProductFaq> answerFaq(
            @PathVariable Long id,
            @RequestBody String answer) {
        return faqRepo.findById(id).map(faq -> {
            faq.setAnswer(answer);
            return ResponseEntity.ok(faqRepo.save(faq));
        }).orElse(ResponseEntity.notFound().build());
    }

    @PreAuthorize("hasRole('ADMIN')")
    @DeleteMapping("/faqs/{id}")
    public ResponseEntity<?> deleteFaq(@PathVariable Long id) {
        faqRepo.deleteById(id);
        return ResponseEntity.ok().build();
    }
}