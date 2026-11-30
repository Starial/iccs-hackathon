package com.starial.starial.controller;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.starial.starial.model.Customer;
import com.starial.starial.model.mysql.ProductDraft;
import com.starial.starial.model.SellerProfile;
import com.starial.starial.repository.primary.CustomerRepository;
import com.starial.starial.repository.primary.SellerProfileRepository;
import com.starial.starial.repository.mysql.ProductDraftRepository;
import com.starial.starial.repository.mysql.CategoryRepository;
import com.starial.starial.service.CloudinaryService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDateTime;
import java.util.*;

/**
 * SellerController — seller product draft management.
 *
 * VARIANT FLOW (variable_product):
 * ─────────────────────────────────
 * Frontend sends:
 *   payload.type = "variable_product"
 *   payload.variants = [ { price, specialPrice, sku, stock, weight, h/b/l,
 *                           availability, status, attributeValueIds }, ... ]
 *   payload.attributeOrder = "Color,Size"   (comma-separated attribute names)
 *
 * Backend (this controller):
 *   1. Serializes payload.variants → draft.variantsJson (TEXT in product_data)
 *   2. Saves draft with productStatus = PENDING
 *
 * Backend (AdminController.approveProduct):
 *   1. Reads draft.variantsJson → List<Map>
 *   2. For each variant map → inserts a ProductVariant row in product_variants
 *      with productId = newly-created Product id
 *   3. Sets draft.productStatus = APPROVED
 *
 * This two-step design keeps product_variants clean (only approved products)
 * while allowing the seller to submit and edit a full variant set before approval.
 */
@RestController
@RequestMapping("/api/seller")
@RequiredArgsConstructor
@Slf4j
public class SellerController {

    private final CloudinaryService cloudinaryService;
    private final ProductDraftRepository productDraftRepository;
    private final CustomerRepository customerRepository;
    private final CategoryRepository categoryRepository;
    private final SellerProfileRepository sellerProfileRepository;
    private final ObjectMapper objectMapper;

    // ─────────────────────────────────────────────────────────────────────────
    // Resolve authenticated user → SellerProfile ID
    // ─────────────────────────────────────────────────────────────────────────
    private Long getCurrentSellerId() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        String email = auth.getPrincipal() instanceof Customer
                ? ((Customer) auth.getPrincipal()).getEmail()
                : auth.getName();

        Customer customer = customerRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("Seller account not found for: " + email));

        SellerProfile profile = sellerProfileRepository.findByCustomerId(customer.getId())
                .orElseThrow(() -> {
                    log.warn("User '{}' has no SellerProfile — vendor registration incomplete", email);
                    return new RuntimeException(
                            "Seller profile not found. Please complete vendor registration at /api/vendor/apply first.");
                });

        return profile.getId();
    }

    // ─── CREATE PRODUCT DRAFT ─────────────────────────────────────────────────
    /**
     * POST /api/seller/products
     *
     * Accepts multipart/form-data:
     *   "product" part → JSON string (ProductDraft fields + optional "variants" array)
     *   "images"  part → image files (images[0]=main, images[1..n]=other)
     *
     * The "variants" key in the JSON payload is NOT a field on ProductDraft —
     * it is extracted here, serialized to JSON, and stored in draft.variantsJson.
     * This avoids a @Transient deserialization conflict on the JPA entity.
     */
    @PreAuthorize("hasRole('SELLER')")
    @Transactional
    @PostMapping(value = "/products", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<?> createProduct(
            @RequestParam("product") String productJson,
            @RequestParam(value = "images", required = false) List<MultipartFile> files,
            @RequestParam(value = "ogImage", required = false) MultipartFile ogImageFile
    ) {
        try {
            // ── Parse raw JSON to extract both draft fields AND variants array ──
            @SuppressWarnings("unchecked")
            Map<String, Object> rawPayload = objectMapper.readValue(productJson, Map.class);

            // Extract the variants array BEFORE binding to ProductDraft
            // (ProductDraft has no "variants" @Column — it goes into variantsJson)
            Object variantsRaw = rawPayload.remove("variants");
            String variantsJsonStr = null;
            if (variantsRaw != null) {
                variantsJsonStr = objectMapper.writeValueAsString(variantsRaw);
            }

            // Now bind the remaining fields to ProductDraft
            String cleanedJson = objectMapper.writeValueAsString(rawPayload);
            ProductDraft draft  = objectMapper.readValue(cleanedJson, ProductDraft.class);

            // ── Set server-side fields ──
            draft.setSellerId(getCurrentSellerId());
            draft.setDateAdded(LocalDateTime.now());
            draft.setStatus(1);
            draft.setRating(0.0);
            draft.setNoOfRatings(0);
            draft.setProductStatus("PENDING");

            // Store serialized variants
            draft.setVariantsJson(variantsJsonStr);

            // Defaults for DOUBLE NOT NULL columns
            if (draft.getWeight()  == null) draft.setWeight(0.0);
            if (draft.getHeight()  == null) draft.setHeight(0.0);
            if (draft.getBreadth() == null) draft.setBreadth(0.0);
            if (draft.getLength()  == null) draft.setLength(0.0);

            // Validate category
            if (draft.getCategoryId() != null && !categoryRepository.existsById(draft.getCategoryId())) {
                throw new RuntimeException("Invalid Category ID: " + draft.getCategoryId());
            }

            // ── Validate variant prices for variable products ──
            if ("variable_product".equals(draft.getType()) && variantsJsonStr != null) {
                List<Map<String, Object>> variantList = objectMapper.readValue(
                        variantsJsonStr, new TypeReference<>() {});
                if (variantList.isEmpty()) {
                    return ResponseEntity.badRequest()
                            .body(Map.of("error", "Variable product must have at least one variant."));
                }
                boolean anyMissingPrice = variantList.stream()
                        .anyMatch(v -> v.get("price") == null
                                || Double.parseDouble(v.get("price").toString()) <= 0);
                if (anyMissingPrice) {
                    return ResponseEntity.badRequest()
                            .body(Map.of("error", "All variants must have a price > 0."));
                }
                log.info("Variable product draft: {} variants received", variantList.size());
            }

            // ── Upload images to Cloudinary ──
            // images[0] → main image (PHP: pro_input_image)
            // images[1..n] → other images (PHP: other_images[])
            List<String> uploadedUrls = new ArrayList<>();
            if (files != null) {
                for (MultipartFile file : files) {
                    if (!file.isEmpty()) uploadedUrls.add(cloudinaryService.uploadProductImage(file));
                }
            }
            if (!uploadedUrls.isEmpty()) {
                draft.setImage(uploadedUrls.get(0));
                if (uploadedUrls.size() > 1) {
                    draft.setOtherImages(objectMapper.writeValueAsString(
                            uploadedUrls.subList(1, uploadedUrls.size())));
                }
            }

            // ── Upload OG image if provided ──
            if (ogImageFile != null && !ogImageFile.isEmpty()) {
                String ogUrl = cloudinaryService.uploadProductImage(ogImageFile);
                draft.setSeoOgImage(ogUrl);
            }

            // ── SKU safety net ──
            if (draft.getSku() == null || draft.getSku().isBlank()) {
                String fallbackSku;
                do {
                    fallbackSku = "PROD-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
                } while (productDraftRepository.existsBySku(fallbackSku));
                draft.setSku(fallbackSku);
                log.warn("SKU was missing — generated fallback: {}", fallbackSku);
            }

            ProductDraft saved = productDraftRepository.save(draft);

            int variantCount = 0;
            if (variantsJsonStr != null) {
                List<?> vl = objectMapper.readValue(variantsJsonStr, List.class);
                variantCount = vl.size();
            }

            log.info("Product draft created: id={}, sku={}, type={}, sellerId={}, variants={}, status=PENDING",
                    saved.getId(), saved.getSku(), saved.getType(), saved.getSellerId(), variantCount);

            Map<String, Object> response = new LinkedHashMap<>();
            response.put("message",      "Product submitted for admin approval");
            response.put("productId",    saved.getId());
            response.put("sku",          saved.getSku());
            response.put("type",         saved.getType());
            response.put("variantCount", variantCount);
            response.put("status",       "PENDING");
            return ResponseEntity.ok(response);

        } catch (Exception e) {
            log.error("Error creating product draft", e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", e.getMessage()));
        }
    }

    // ─── UPDATE PRODUCT DRAFT ─────────────────────────────────────────────────
    @PreAuthorize("hasRole('SELLER')")
    @Transactional
    @PutMapping("/products/{id}")
    public ResponseEntity<?> updateProduct(
            @PathVariable Long id,
            @RequestParam(value = "product", required = false) String productJson,
            @RequestBody(required = false) String rawBody
    ) {
        String jsonSource = productJson != null ? productJson : rawBody;
        return productDraftRepository.findById(id).map(draft -> {
            try {
                if (!draft.getSellerId().equals(getCurrentSellerId())) {
                    return ResponseEntity.status(HttpStatus.FORBIDDEN)
                            .<Object>body(Map.of("error", "Not your product"));
                }
                if (!"PENDING".equals(draft.getProductStatus())) {
                    return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                            .<Object>body(Map.of("error",
                                    "Cannot edit a product that is " + draft.getProductStatus()));
                }

                @SuppressWarnings("unchecked")
                Map<String, Object> rawPayload = objectMapper.readValue(jsonSource, Map.class);
                Object variantsRaw = rawPayload.remove("variants");
                if (variantsRaw != null) {
                    draft.setVariantsJson(objectMapper.writeValueAsString(variantsRaw));
                }

                String cleanedJson = objectMapper.writeValueAsString(rawPayload);
                ProductDraft details = objectMapper.readValue(cleanedJson, ProductDraft.class);

                // Apply all editable fields
                draft.setName(details.getName());
                draft.setShortDescription(details.getShortDescription());
                draft.setDescription(details.getDescription());
                draft.setExtraDescription(details.getExtraDescription());
                draft.setTags(details.getTags());
                draft.setBrandName(details.getBrandName());
                draft.setHsnCode(details.getHsnCode());
                draft.setMadeIn(details.getMadeIn());
                draft.setIndicator(details.getIndicator());
                draft.setIsPricesInclusiveTax(details.getIsPricesInclusiveTax());
                draft.setCodAllowed(details.getCodAllowed());
                draft.setIsReturnable(details.getIsReturnable());
                draft.setIsCancelable(details.getIsCancelable());
                draft.setCancelableTill(details.getCancelableTill());
                draft.setIsAttachmentRequired(details.getIsAttachmentRequired());
                draft.setAddonProducts(details.getAddonProducts());
                draft.setAttributeOrder(details.getAttributeOrder());

                if (details.getCategoryId() != null && categoryRepository.existsById(details.getCategoryId())) {
                    draft.setCategoryId(details.getCategoryId());
                }

                draft.setPrice(details.getPrice());
                draft.setSpecialPrice(details.getSpecialPrice());
                draft.setBuyingPrice(details.getBuyingPrice());
                draft.setTaxPercentage(details.getTaxPercentage());
                draft.setType(details.getType());

                draft.setStock(details.getStock());
                draft.setStockStatus(details.getStockStatus());
                draft.setMinimumOrderQuantity(details.getMinimumOrderQuantity());
                draft.setTotalAllowedQuantity(details.getTotalAllowedQuantity());
                draft.setQuantityStepSize(details.getQuantityStepSize());
                draft.setWarrantyPeriod(details.getWarrantyPeriod());
                draft.setGuaranteePeriod(details.getGuaranteePeriod());

                draft.setWeight(details.getWeight()  != null ? details.getWeight()  : 0.0);
                draft.setHeight(details.getHeight()  != null ? details.getHeight()  : 0.0);
                draft.setBreadth(details.getBreadth() != null ? details.getBreadth() : 0.0);
                draft.setLength(details.getLength()  != null ? details.getLength()  : 0.0);

                draft.setDeliverableType(details.getDeliverableType());
                draft.setDeliverableZipcodes(details.getDeliverableZipcodes());
                draft.setDeliverableCityType(details.getDeliverableCityType());
                draft.setDeliverableCities(details.getDeliverableCities());
                draft.setPickupLocation(details.getPickupLocation());

                draft.setVideoType(details.getVideoType());
                draft.setVideo(details.getVideo());

                draft.setSeoPageTitle(details.getSeoPageTitle());
                draft.setSeoMetaKeywords(details.getSeoMetaKeywords());
                draft.setSeoMetaDescription(details.getSeoMetaDescription());
                draft.setSeoOgImage(details.getSeoOgImage());

                draft.setMaterial(details.getMaterial());
                draft.setColor(details.getColor());
                draft.setSize(details.getSize());

                draft.setDownloadAllowed(details.getDownloadAllowed());
                draft.setDownloadLinkType(details.getDownloadLinkType());
                draft.setDownloadLink(details.getDownloadLink());

                draft.setPlatforms(details.getPlatforms());
                draft.setAmListingId(details.getAmListingId());
                draft.setAmCondition(details.getAmCondition());
                draft.setAmGiftWrap(details.getAmGiftWrap());
                draft.setFlVertical(details.getFlVertical());
                draft.setFlReturnPolicy(details.getFlReturnPolicy());
                draft.setFlStyleCode(details.getFlStyleCode());
                draft.setMesColorFamily(details.getMesColorFamily());
                draft.setMesFabric(details.getMesFabric());
                draft.setMesFragile(details.getMesFragile());

                productDraftRepository.save(draft);
                return ResponseEntity.ok(Map.of("message", "Draft updated", "id", draft.getId()));
            } catch (Exception e) {
                log.error("Error updating draft {}", id, e);
                return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                        .<Object>body(Map.of("error", e.getMessage()));
            }
        }).orElse(ResponseEntity.notFound().build());
    }

    // ─── GET MY PRODUCT DRAFTS ────────────────────────────────────────────────
    @PreAuthorize("hasRole('SELLER')")
    @Transactional(readOnly = true)
    @GetMapping("/products")
    public List<ProductDraft> getMyProducts() {
        return productDraftRepository.findBySellerId(getCurrentSellerId());
    }

    // ─── DELETE PRODUCT DRAFT ─────────────────────────────────────────────────
    @PreAuthorize("hasRole('SELLER')")
    @Transactional
    @DeleteMapping("/products/{id}")
    public ResponseEntity<?> deleteProduct(@PathVariable Long id) {
        return productDraftRepository.findById(id).map(draft -> {
            if (!draft.getSellerId().equals(getCurrentSellerId())) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                        .<Object>body(Map.of("error", "Not your product"));
            }
            if ("APPROVED".equals(draft.getProductStatus())) {
                return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                        .<Object>body(Map.of("error", "Cannot delete an approved product. Contact admin."));
            }
            productDraftRepository.delete(draft);
            return ResponseEntity.ok(Map.of("message", "Product draft deleted"));
        }).orElse(ResponseEntity.notFound().build());
    }
}