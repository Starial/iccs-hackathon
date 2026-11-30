package com.starial.starial.controller;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.starial.starial.model.Customer;
import com.starial.starial.model.mysql.Product;
import com.starial.starial.model.mysql.ProductDraft;
import com.starial.starial.model.mysql.ProductVariant;
import com.starial.starial.model.mysql.Vender;
import com.starial.starial.repository.mysql.VenderRepository;
import com.starial.starial.repository.primary.CustomerRepository;
import com.starial.starial.repository.mysql.ProductRepository;
import com.starial.starial.repository.mysql.ProductDraftRepository;
import com.starial.starial.repository.mysql.ProductVariantRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.*;

/**
 * AdminController
 *
 * ═══════════════════════════════════════════════════════════════
 * DATABASE ARCHITECTURE
 * ═══════════════════════════════════════════════════════════════
 *
 *  PRIMARY   = Postgres / Neon
 *    Tables  : customers, venders
 *    JPA     : repository.primary.*
 *
 *  SECONDARY = MySQL / Hostinger  (u292823408_starialindb)
 *    Tables  : users, seller_data, products, product_variants ...
 *    JPA     : repository.mysql.*
 *    JDBC    : bean "secondaryJdbcTemplate"
 *
 * APPROVAL FLOW:
 *   Postgres ← venders.vendor_status  = "APPROVED"
 *   Postgres ← customers.role         = "SELLER"
 *   MySQL    ← users  row  (auto-created if missing — Google-OAuth vendors)
 *   MySQL    ← seller_data row  (INSERT or UPDATE)
 *
 * ❌ NO SellerProfile saves here — SellerProfile is a Postgres entity.
 *    The PHP storefront reads from MySQL seller_data, not Postgres.
 *
 * ═══════════════════════════════════════════════════════════════
 * MYSQL users TABLE — EXACT COLUMN FORMATS (from live DB)
 * ═══════════════════════════════════════════════════════════════
 *
 *  created_on  → UNIX timestamp INTEGER  e.g. 1268889823
 *                NOT a datetime string — use UNIX_TIMESTAMP()
 *  bonus_type  → VARCHAR default 'percentage_per_order'
 *  active      → TINYINT  1 = active
 *  status      → TINYINT  0 = default (separate from seller_data.status)
 *  type        → NULL for all existing sellers — do NOT set to 'seller'
 *                (this column appears to be a CodeIgniter auth field, not a role)
 *  cash_received → DECIMAL default 0.00
 *  web_fcm     → VARCHAR  FCM token, starts empty — updated on first device login
 *
 * ═══════════════════════════════════════════════════════════════
 * MYSQL seller_data TABLE — EXACT COLUMN FORMATS (from live DB)
 * ═══════════════════════════════════════════════════════════════
 *
 *  no_of_ratings → INT     default 0
 *  rating        → DECIMAL default 0.00
 *  commission    → DECIMAL e.g. 5.00
 *  status        → INT     1=approved, 2=not-approved, 0=deactive
 *  date_added    → DATETIME  e.g. '2025-03-06 08:24:40'  (use NOW())
 *  permissions   → JSON TEXT e.g. {"require_products_approval":"0",...}
 */
@RestController
@RequestMapping("/api/admin")
@Slf4j
public class AdminController {

    private final CustomerRepository       customerRepository;
    private final VenderRepository         venderRepository;
    private final ProductRepository        productRepository;
    private final ProductDraftRepository   productDraftRepository;
    private final ProductVariantRepository productVariantRepository;
    private final ObjectMapper             objectMapper;

    /**
     * JdbcTemplate → SECONDARY MySQL / Hostinger.
     * Cannot use @RequiredArgsConstructor — @Qualifier not supported on Lombok ctors.
     */
    private final JdbcTemplate secondaryJdbcTemplate;

    public AdminController(
            CustomerRepository customerRepository,
            VenderRepository venderRepository,
            ProductRepository productRepository,
            ProductDraftRepository productDraftRepository,
            ProductVariantRepository productVariantRepository,
            ObjectMapper objectMapper,
            @Qualifier("secondaryJdbcTemplate") JdbcTemplate secondaryJdbcTemplate
    ) {
        this.customerRepository       = customerRepository;
        this.venderRepository         = venderRepository;
        this.productRepository        = productRepository;
        this.productDraftRepository   = productDraftRepository;
        this.productVariantRepository = productVariantRepository;
        this.objectMapper             = objectMapper;
        this.secondaryJdbcTemplate    = secondaryJdbcTemplate;
    }

    // ═══════════════════════════════════════════════════════════════════════════
    // VENDOR MANAGEMENT
    // ═══════════════════════════════════════════════════════════════════════════

    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/applications")
    public ResponseEntity<?> getAllApplications() {
        return ResponseEntity.ok(venderRepository.findAll());
    }

    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/applications/filter")
    public ResponseEntity<?> filterApplicationsByStatus(@RequestParam String status) {
        return ResponseEntity.ok(venderRepository.findByVendorStatus(status.toUpperCase()));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/vendors/pending")
    public ResponseEntity<?> getPendingVendors() {
        return ResponseEntity.ok(venderRepository.findByVendorStatus("PENDING"));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/vendors/{vendorId}")
    public ResponseEntity<?> getVendorById(@PathVariable Long vendorId) {
        return venderRepository.findById(vendorId)
                .<ResponseEntity<?>>map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    // ─── EDIT VENDOR ──────────────────────────────────────────────────────────
    @PreAuthorize("hasRole('ADMIN')")
    @PutMapping("/vendors/{vendorId}/edit")
    @Transactional("secondaryTransactionManager")
    public ResponseEntity<?> editVendor(
            @PathVariable Long vendorId,
            @RequestBody Map<String, Object> updates
    ) {
        Vender vender = venderRepository.findById(vendorId)
                .orElseThrow(() -> new RuntimeException("Vendor not found: " + vendorId));
        applyUpdates(vender, updates);
        venderRepository.save(vender);
        log.info("Admin edited vendor {}: fields={}", vendorId, updates.keySet());
        return ResponseEntity.ok(Map.of(
                "message",  "Vendor updated successfully",
                "vendorId", vendorId,
                "updated",  updates.keySet()
        ));
    }

    // ─── APPROVE / REJECT VENDOR ──────────────────────────────────────────────
    /**
     * PUT /api/admin/vendors/{vendorId}/approve
     *
     * APPROVAL:
     *   1. Postgres : venders.vendor_status  = "APPROVED"
     *   2. Postgres : customers.role         = "SELLER"
     *   3. MySQL    : users  — auto-create if missing, then UPDATE
     *   4. MySQL    : seller_data — INSERT or UPDATE
     *
     * REJECTION:
     *   1. Postgres : venders.vendor_status  = "REJECTED"
     */
    @PreAuthorize("hasRole('ADMIN')")
    @PutMapping("/vendors/{vendorId}/approve")
    public ResponseEntity<?> approveVendor(
            @PathVariable Long vendorId,
            @RequestBody Map<String, Object> request
    ) {
        boolean approved = Boolean.TRUE.equals(request.get("approved"));
        String  reason   = request.getOrDefault("reason", "").toString();

        Double commissionOverride = null;
        if (request.get("commission") != null) {
            try { commissionOverride = Double.parseDouble(request.get("commission").toString()); }
            catch (NumberFormatException ignored) {}
        }

        Vender vender = venderRepository.findById(vendorId)
                .orElseThrow(() -> new RuntimeException("Vendor not found: " + vendorId));
        String customerId = vender.getCustomerId();
        Customer customer = customerRepository.findById(customerId)
                .orElseThrow(() -> new RuntimeException("Customer not found: " + customerId));

        if (approved) {
            if (commissionOverride != null) vender.setCommission(commissionOverride);

            // ── 1 & 2: Postgres ───────────────────────────────────────────────
            vender.setVendorStatus("APPROVED");
            venderRepository.save(vender);
            customer.setRole("SELLER");
            customerRepository.save(customer);

            // ── 3: MySQL users — ensure row exists, then update ───────────────
            ensureAndUpdateMysqlUser(vender, customer);

            // ── 4: MySQL seller_data — INSERT or UPDATE ───────────────────────
            syncToMysqlSellerData(vender, customer);

            log.info("Vendor APPROVED: vendorId={}, email='{}'", vendorId, customer.getEmail());
            return ResponseEntity.ok(Map.of(
                    "message",      "Vendor approved. Data synced to MySQL seller_data and users.",
                    "vendorStatus", "APPROVED"
            ));

        } else {
            vender.setVendorStatus("REJECTED");
            venderRepository.save(vender);
            log.info("Vendor REJECTED: vendorId={}, reason='{}'", vendorId, reason);
            return ResponseEntity.ok(Map.of(
                    "message",      "Vendor rejected",
                    "vendorStatus", "REJECTED",
                    "reason",       reason
            ));
        }
    }

    // ─── BLACKLIST VENDOR ─────────────────────────────────────────────────────
    @PreAuthorize("hasRole('ADMIN')")
    @PutMapping("/vendors/{vendorId}/blacklist")
    public ResponseEntity<?> blacklistVendor(
            @PathVariable Long vendorId,
            @RequestBody(required = false) Map<String, Object> request
    ) {
        String reason = (request != null) ? request.getOrDefault("reason", "").toString() : "";

        Vender vender = venderRepository.findById(vendorId)
                .orElseThrow(() -> new RuntimeException("Vendor not found: " + vendorId));

        vender.setVendorStatus("BLACKLISTED");
        venderRepository.save(vender);

        String customerId = vender.getCustomerId();
        if (customerId != null) {
            customerRepository.findById(customerId).ifPresent(customer -> {
                customer.setRole("CUSTOMER");
                customerRepository.save(customer);
                try {
                    // users.active = 0  (deactivate login)
                    secondaryJdbcTemplate.update(
                            "UPDATE users SET active = 0 WHERE email = ?",
                            customer.getEmail()
                    );
                    // seller_data.status = 0  (deactive per schema)
                    secondaryJdbcTemplate.update(
                            "UPDATE seller_data SET status = 0 " +
                                    "WHERE user_id = (SELECT id FROM users WHERE email = ? LIMIT 1)",
                            customer.getEmail()
                    );
                } catch (Exception ex) {
                    log.warn("Could not deactivate MySQL rows for blacklisted vendor: {}", ex.getMessage());
                }
            });
        }
        log.info("Vendor BLACKLISTED: vendorId={}, reason='{}'", vendorId, reason);
        return ResponseEntity.ok(Map.of(
                "message",      "Vendor blacklisted",
                "vendorStatus", "BLACKLISTED",
                "reason",       reason
        ));
    }

    // ═══════════════════════════════════════════════════════════════════════════
    // PRODUCT DRAFT MANAGEMENT
    // ═══════════════════════════════════════════════════════════════════════════

    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/products/pending")
    public ResponseEntity<?> getPendingProducts() {
        return ResponseEntity.ok(productDraftRepository.findByProductStatus("PENDING"));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/products/filter")
    public ResponseEntity<?> getProductsByStatus(@RequestParam String status) {
        return ResponseEntity.ok(productDraftRepository.findByProductStatus(status.toUpperCase()));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PutMapping("/products/{id}/approve")
    @Transactional("secondaryTransactionManager")
    public ResponseEntity<?> approveProductById(@PathVariable Long id) {
        ProductDraft draft = productDraftRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Product draft not found: " + id));

        double  taxPct     = draft.getTaxPercentage() != null ? draft.getTaxPercentage() : 0.0;
        boolean isVariable = "variable_product".equals(draft.getType());

        Product product = new Product();
        product.setCategoryId(draft.getCategoryId());
        product.setSellerId(draft.getSellerId());
        product.setName(draft.getName());
        product.setType(draft.getType() != null ? draft.getType() : "simple_product");
        product.setShortDescription(draft.getShortDescription());
        product.setDescription(draft.getDescription());
        product.setExtraDescription(draft.getExtraDescription());
        product.setTags(draft.getTags());
        if (draft.getName() != null) {
            product.setSlug(draft.getName().toLowerCase()
                    .replaceAll("[^a-z0-9\\s-]", "").replaceAll("\\s+", "-"));
        }
        product.setBrand(draft.getBrandName());
        product.setSku(draft.getSku());
        product.setAvailability(nvlI2(draft.getAvailability(), 1));
        product.setImage(draft.getImage());
        product.setOtherImages(draft.getOtherImages());
        product.setVideoType(draft.getVideoType());
        product.setVideo(draft.getVideo());
        product.setTax(taxPct);
        product.setIsPricesInclusiveTax(nvlI2(draft.getIsPricesInclusiveTax(), 0));
        product.setHsnCode(draft.getHsnCode());
        product.setMadeIn(draft.getMadeIn());
        product.setIndicator(nvlI2(draft.getIndicator(), 0));
        product.setMinimumOrderQuantity(nvlI2(draft.getMinimumOrderQuantity(), 1));
        product.setQuantityStepSize(nvlI2(draft.getQuantityStepSize(), 1));
        product.setTotalAllowedQuantity(draft.getTotalAllowedQuantity());
        product.setDeliverableType(nvlI2(draft.getDeliverableType(), 1));
        product.setDeliverableZipcodes(draft.getDeliverableZipcodes());
        product.setDeliverableCityType(nvlI2(draft.getDeliverableCityType(), 0));
        product.setDeliverableCities(draft.getDeliverableCities());
        product.setPickupLocation(draft.getPickupLocation());
        product.setCodAllowed(nvlI2(draft.getCodAllowed(), 1));
        product.setIsReturnable(nvlI2(draft.getIsReturnable(), 1));
        product.setIsCancelable(nvlI2(draft.getIsCancelable(), 1));
        product.setCancelableTill(draft.getCancelableTill());
        product.setIsAttachmentRequired(nvlI2(draft.getIsAttachmentRequired(), 0));
        product.setWarrantyPeriod(draft.getWarrantyPeriod());
        product.setGuaranteePeriod(draft.getGuaranteePeriod());
        product.setDownloadAllowed(nvlI2(draft.getDownloadAllowed(), 0));
        product.setDownloadType(draft.getDownloadLinkType());
        product.setDownloadLink(draft.getDownloadLink());
        product.setSeoPageTitle(draft.getSeoPageTitle());
        product.setSeoMetaKeywords(draft.getSeoMetaKeywords());
        product.setSeoMetaDescription(draft.getSeoMetaDescription());
        product.setSeoOgImage(draft.getSeoOgImage());
        product.setAddonProduct(draft.getAddonProducts());
        if (draft.getAttributeOrder() != null) product.setAttributeOrder(draft.getAttributeOrder());
        product.setRating(0.0);
        product.setNoOfRatings(0);
        product.setStatus(1);
        product.setDateAdded(LocalDateTime.now());

        if (isVariable && draft.getVariantsJson() != null && !draft.getVariantsJson().isBlank()) {
            product.setStockType("Variable_Product_Stock_Active");
            Product savedProduct = productRepository.save(product);
            List<Map<String, Object>> variantList;
            try {
                variantList = objectMapper.readValue(draft.getVariantsJson(), new TypeReference<>() {});
            } catch (Exception e) {
                throw new RuntimeException("Failed to parse variantsJson: " + e.getMessage());
            }
            int totalStock = 0;
            List<Long> variantIds = new ArrayList<>();
            for (Map<String, Object> vm : variantList) {
                double vPrice   = vm.get("price")       != null ? Double.parseDouble(vm.get("price").toString())        : 0.0;
                double vSpecial = vm.get("specialPrice") != null ? Double.parseDouble(vm.get("specialPrice").toString()) : 0.0;
                ProductVariant v = new ProductVariant();
                v.setProductId(savedProduct.getId());
                v.setPrice(vPrice);
                v.setSpecialPrice(vSpecial > 0 ? vSpecial : 0.0);
                v.setSku(vm.get("sku") != null && !vm.get("sku").toString().isBlank()
                        ? vm.get("sku").toString()
                        : draft.getSku() + "-" + UUID.randomUUID().toString().substring(0, 4).toUpperCase());
                v.setStock(vm.get("stock")     != null ? Integer.parseInt(vm.get("stock").toString())              : 0);
                v.setWeight(vm.get("weight")   != null ? Double.parseDouble(vm.get("weight").toString())           : nvlD(draft.getWeight()));
                v.setHeight(vm.get("height")   != null ? Double.parseDouble(vm.get("height").toString())           : nvlD(draft.getHeight()));
                v.setBreadth(vm.get("breadth") != null ? Double.parseDouble(vm.get("breadth").toString())          : nvlD(draft.getBreadth()));
                v.setLength(vm.get("length")   != null ? Double.parseDouble(vm.get("length").toString())           : nvlD(draft.getLength()));
                v.setAvailability(vm.get("availability") != null ? Integer.parseInt(vm.get("availability").toString()) : 1);
                v.setStatus(vm.get("status")   != null ? Integer.parseInt(vm.get("status").toString())             : 1);
                v.setImages(draft.getImage());
                v.setAttributeValueIds(vm.get("attributeValueIds") != null ? vm.get("attributeValueIds").toString() : null);
                v.setDateAdded(LocalDateTime.now());
                v.setFinalTaxedPrice(taxPct > 0
                        ? Math.round((vPrice + (vPrice * taxPct / 100.0)) * 100.0) / 100.0
                        : vPrice);
                productVariantRepository.save(v);
                variantIds.add(v.getId());
                totalStock += nvlI(v.getStock());
            }
            savedProduct.setStock(totalStock);
            productRepository.save(savedProduct);
            draft.setProductStatus("APPROVED");
            productDraftRepository.save(draft);
            return ResponseEntity.ok(Map.of(
                    "message",       "Variable product approved and published",
                    "productId",     savedProduct.getId(),
                    "variantCount",  variantIds.size(),
                    "variantIds",    variantIds,
                    "totalStock",    totalStock,
                    "productStatus", "APPROVED"
            ));
        }

        // Simple product
        product.setStockType("Simple_Product_Stock_Active");
        product.setStock(nvlI(draft.getStock()));
        Product savedProduct = productRepository.save(product);
        double price = nvlD(draft.getPrice());
        ProductVariant variant = new ProductVariant();
        variant.setProductId(savedProduct.getId());
        variant.setSku(draft.getSku());
        variant.setPrice(price);
        variant.setSpecialPrice(nvlD(draft.getSpecialPrice()));
        variant.setStock(nvlI(draft.getStock()));
        variant.setWeight(nvlD(draft.getWeight()));
        variant.setHeight(nvlD(draft.getHeight()));
        variant.setBreadth(nvlD(draft.getBreadth()));
        variant.setLength(nvlD(draft.getLength()));
        variant.setImages(draft.getImage());
        variant.setAvailability(nvlI2(draft.getAvailability(), 1));
        variant.setStatus(1);
        variant.setDateAdded(LocalDateTime.now());
        variant.setFinalTaxedPrice(taxPct > 0
                ? Math.round((price + (price * taxPct / 100.0)) * 100.0) / 100.0
                : price);
        productVariantRepository.save(variant);
        draft.setProductStatus("APPROVED");
        productDraftRepository.save(draft);
        return ResponseEntity.ok(Map.of(
                "message",       "Product approved and published",
                "productId",     savedProduct.getId(),
                "variantId",     variant.getId(),
                "productStatus", "APPROVED"
        ));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PutMapping("/products/{id}/reject")
    @Transactional("secondaryTransactionManager")
    public ResponseEntity<?> rejectProductById(@PathVariable Long id, @RequestBody Map<String, Object> request) {
        ProductDraft draft = productDraftRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Product draft not found: " + id));
        draft.setProductStatus("REJECTED");
        productDraftRepository.save(draft);
        log.info("Product REJECTED: draftId={}, reason='{}'", id, request.getOrDefault("reason", ""));
        return ResponseEntity.ok(Map.of(
                "message",       "Product rejected",
                "productStatus", "REJECTED",
                "reason",        request.getOrDefault("reason", "")
        ));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PostMapping("/products/bulk-action")
    public ResponseEntity<?> bulkAction(@RequestBody Map<String, Object> request) {
        @SuppressWarnings("unchecked")
        List<Integer> rawIds = (List<Integer>) request.get("ids");
        boolean approved = Boolean.TRUE.equals(request.get("approved"));
        List<Long> draftIds = rawIds.stream().map(Long::valueOf).toList();
        List<String> results = new ArrayList<>();
        for (Long draftId : draftIds) {
            try {
                if (approved) { approveProductById(draftId); results.add("APPROVED:" + draftId); }
                else {
                    productDraftRepository.findById(draftId).ifPresent(d -> {
                        d.setProductStatus("REJECTED"); productDraftRepository.save(d);
                    });
                    results.add("REJECTED:" + draftId);
                }
            } catch (Exception e) {
                results.add("ERROR:" + draftId + "=" + e.getMessage());
                log.error("Bulk action failed for draftId={}", draftId, e);
            }
        }
        return ResponseEntity.ok(Map.of(
                "message",       "Bulk action completed",
                "results",       results,
                "productStatus", approved ? "APPROVED" : "REJECTED",
                "processed",     results.size()
        ));
    }

    // ═══════════════════════════════════════════════════════════════════════════
    // PRIVATE HELPERS  ——  all MySQL via secondaryJdbcTemplate
    // ═══════════════════════════════════════════════════════════════════════════

    /**
     * Ensures a MySQL `users` row exists for this vendor's email, then updates it.
     *
     * WHY THIS EXISTS:
     *   Google-OAuth users exist only in Postgres. They never get a MySQL row
     *   until email registration. Without this, syncToMysqlSellerData() would
     *   find no user_id and the entire seller_data insert would be silently skipped.
     *
     * COLUMNS matched exactly to working live rows (184-188) in the users table:
     *
     *   country_code  -> 91       (INT -- all working rows have 91 for India)
     *   web_fcm       -> ''       (NOT NULL no default -- empty until device login)
     *   fcm_id        -> ''       (NOT NULL no default -- empty until device login)
     *   refresh_token -> random 8-char string  (PHP app uses this to identify session)
     *   type          -> 'phone'  (working rows all show 'phone' -- PHP uses this
     *                             to determine login method; NULL = invisible in app)
     *   created_on    -> UNIX_TIMESTAMP()  (integer, NOT a datetime string)
     *   bonus_type    -> 'percentage_per_order'
     *   cash_received -> 0.00
     *   active        -> 1
     *   status        -> 0
     */
    private void ensureAndUpdateMysqlUser(Vender vender, Customer customer) {
        try {
            String storeName = vender.getStoreName() != null ? vender.getStoreName()
                    : (customer.getUsername() != null ? customer.getUsername() : customer.getEmail());
            String mobile    = vender.getMobile()  != null ? vender.getMobile()  : "";
            String address   = vender.getAddress() != null ? vender.getAddress() : "";

            List<Map<String, Object>> rows = secondaryJdbcTemplate.queryForList(
                    "SELECT id FROM users WHERE email = ? LIMIT 1", customer.getEmail()
            );

            if (rows.isEmpty()) {
                // -- Google-OAuth vendor: no MySQL users row yet -> INSERT
                //
                // Password: use Postgres BCrypt hash if they set one,
                // otherwise a locked placeholder ('!' prefix makes it
                // unmatchable by PHP's password_verify).
                String password = (customer.getPassword() != null && !customer.getPassword().isBlank())
                        ? customer.getPassword()
                        : "!google-oauth-locked";

                // Generate a random 8-char refresh token matching the format
                // used by the PHP app (e.g. "31mVZFZX", "QNkxYPUl", "BkjoiAfi")
                String refreshToken = java.util.UUID.randomUUID()
                        .toString().replace("-", "").substring(0, 8);

                secondaryJdbcTemplate.update(
                        """
                        INSERT INTO users (
                            username,
                            password,
                            email,
                            mobile,
                            company,
                            address,
                            country_code,
                            bonus_type,
                            cash_received,
                            active,
                            status,
                            created_on,
                            web_fcm,
                            fcm_id,
                            refresh_token,
                            type
                        ) VALUES (
                            ?,
                            ?,
                            ?,
                            ?,
                            ?,
                            ?,
                            91,
                            'percentage_per_order',
                            0.00,
                            1,
                            0,
                            UNIX_TIMESTAMP(),
                            '',
                            '',
                            ?,
                            'phone'
                        )
                        """,
                        storeName,
                        password,
                        customer.getEmail(),
                        mobile,
                        storeName,
                        address,
                        refreshToken
                );
                log.info("ensureAndUpdateMysqlUser: INSERTED new users row for email='{}'", customer.getEmail());

            } else {
                // -- Existing row -> UPDATE username / mobile / company / address
                secondaryJdbcTemplate.update(
                        """
                        UPDATE users SET
                            username = ?,
                            mobile   = ?,
                            company  = ?,
                            address  = ?,
                            active   = 1
                        WHERE email = ?
                        """,
                        storeName,
                        mobile,
                        storeName,
                        address,
                        customer.getEmail()
                );
                log.info("ensureAndUpdateMysqlUser: UPDATED users row for email='{}'", customer.getEmail());
            }

        } catch (Exception ex) {
            log.error("ensureAndUpdateMysqlUser failed for email='{}': {}", customer.getEmail(), ex.getMessage(), ex);
        }
    }


    /**
     * Upsert MySQL `seller_data` for an approved vendor.
     *
     * Uses safe SELECT → INSERT or UPDATE (no UNIQUE constraint required on user_id).
     *
     * EXACT FORMAT matching your live `seller_data` table:
     *
     *   no_of_ratings → 0         (INT)
     *   rating        → 0.00      (DECIMAL)
     *   commission    → DECIMAL   e.g. 5.00
     *   status        → 1         (1=approved, 2=not-approved, 0=deactive)
     *   date_added    → NOW()     (DATETIME  e.g. '2025-03-06 08:24:40')
     *   permissions   → JSON TEXT e.g. {"require_products_approval":"0",...}
     *   bank_name     → VARCHAR   (can be NULL if not provided)
     *   national_identity_card → VARCHAR (was wrongly "natural_identity_card" before)
     */
    private void syncToMysqlSellerData(Vender vender, Customer customer) {
        try {
            // user_id is guaranteed to exist after ensureAndUpdateMysqlUser()
            List<Map<String, Object>> userRows = secondaryJdbcTemplate.queryForList(
                    "SELECT id FROM users WHERE email = ? LIMIT 1", customer.getEmail()
            );
            if (userRows.isEmpty()) {
                log.error("syncToMysqlSellerData: still no MySQL users row for email='{}' — aborting",
                        customer.getEmail());
                return;
            }
            long mysqlUserId = ((Number) userRows.get(0).get("id")).longValue();

            // Default permissions JSON matching your live data format
            String permissions = (vender.getPermissions() != null && !vender.getPermissions().isBlank())
                    ? vender.getPermissions()
                    : "{\"require_products_approval\":\"0\",\"customer_privacy\":\"0\"," +
                    "\"seller_listing_status\":\"1\",\"status\":\"1\",\"is_brand\":\"0\"," +
                    "\"seller_profile\":\"1\",\"add_products_without_approval\":\"1\"}";

            double commission = vender.getCommission() != null ? vender.getCommission() : 5.0;

            // Check for existing seller_data row
            List<Map<String, Object>> existing = secondaryJdbcTemplate.queryForList(
                    "SELECT id FROM seller_data WHERE user_id = ? LIMIT 1", mysqlUserId
            );

            if (existing.isEmpty()) {
                // ── INSERT ────────────────────────────────────────────────────
                secondaryJdbcTemplate.update(
                        """
                        INSERT INTO seller_data (
                            user_id,
                            slug,
                            category_ids,
                            serviceable_zipcodes,
                            serviceable_cities,
                            store_name,
                            store_description,
                            logo,
                            store_url,
                            no_of_ratings,
                            rating,
                            bank_name,
                            bank_code,
                            account_name,
                            account_number,
                            national_identity_card,
                            address_proof,
                            authorized_signature,
                            pan_number,
                            tax_name,
                            tax_number,
                            permissions,
                            commission,
                            status,
                            seo_page_title,
                            seo_meta_keywords,
                            seo_meta_description,
                            seo_og_image,
                            date_added
                        ) VALUES (
                            ?,          -- user_id
                            ?,          -- slug
                            ?,          -- category_ids
                            ?,          -- serviceable_zipcodes
                            ?,          -- serviceable_cities
                            ?,          -- store_name
                            ?,          -- store_description
                            ?,          -- logo
                            ?,          -- store_url
                            0,          -- no_of_ratings
                            0.00,       -- rating
                            ?,          -- bank_name
                            ?,          -- bank_code
                            ?,          -- account_name
                            ?,          -- account_number
                            ?,          -- national_identity_card
                            ?,          -- address_proof
                            ?,          -- authorized_signature
                            ?,          -- pan_number
                            ?,          -- tax_name
                            ?,          -- tax_number
                            ?,          -- permissions  (JSON)
                            ?,          -- commission
                            1,          -- status = 1 (approved)
                            ?,          -- seo_page_title
                            ?,          -- seo_meta_keywords
                            ?,          -- seo_meta_description
                            ?,          -- seo_og_image
                            NOW()       -- date_added  (DATETIME format)
                        )
                        """,
                        mysqlUserId,
                        vender.getSlug(),
                        vender.getCategoryIds(),
                        vender.getServiceableZipcodes(),
                        vender.getServiceableCities(),
                        vender.getStoreName(),
                        vender.getStoreDescription(),
                        vender.getLogo(),
                        vender.getStoreUrl(),
                        vender.getBankName(),
                        vender.getBankCode(),
                        vender.getAccountName(),
                        vender.getAccountNumber(),
                        vender.getNationalIdentityCard(),
                        vender.getAddressProof(),
                        vender.getAuthorizedSignature(),
                        vender.getPanNumber(),
                        vender.getTaxName(),
                        vender.getTaxNumber(),
                        permissions,
                        commission,
                        vender.getSeoPageTitle(),
                        vender.getSeoMetaKeywords(),
                        vender.getSeoMetaDescription(),
                        vender.getSeoOgImage()
                );
                log.info("syncToMysqlSellerData: INSERTED seller_data row for user_id={} email='{}'",
                        mysqlUserId, customer.getEmail());

            } else {
                // ── UPDATE ────────────────────────────────────────────────────
                secondaryJdbcTemplate.update(
                        """
                        UPDATE seller_data SET
                            slug                   = ?,
                            category_ids           = ?,
                            serviceable_zipcodes   = ?,
                            serviceable_cities     = ?,
                            store_name             = ?,
                            store_description      = ?,
                            logo                   = ?,
                            store_url              = ?,
                            bank_name              = ?,
                            bank_code              = ?,
                            account_name           = ?,
                            account_number         = ?,
                            national_identity_card = ?,
                            address_proof          = ?,
                            authorized_signature   = ?,
                            pan_number             = ?,
                            tax_name               = ?,
                            tax_number             = ?,
                            permissions            = ?,
                            commission             = ?,
                            status                 = 1
                        WHERE user_id = ?
                        """,
                        vender.getSlug(),
                        vender.getCategoryIds(),
                        vender.getServiceableZipcodes(),
                        vender.getServiceableCities(),
                        vender.getStoreName(),
                        vender.getStoreDescription(),
                        vender.getLogo(),
                        vender.getStoreUrl(),
                        vender.getBankName(),
                        vender.getBankCode(),
                        vender.getAccountName(),
                        vender.getAccountNumber(),
                        vender.getNationalIdentityCard(),
                        vender.getAddressProof(),
                        vender.getAuthorizedSignature(),
                        vender.getPanNumber(),
                        vender.getTaxName(),
                        vender.getTaxNumber(),
                        permissions,
                        commission,
                        mysqlUserId
                );
                log.info("syncToMysqlSellerData: UPDATED seller_data row for user_id={} email='{}'",
                        mysqlUserId, customer.getEmail());
            }

        } catch (Exception ex) {
            log.error("syncToMysqlSellerData failed for email='{}': {}", customer.getEmail(), ex.getMessage(), ex);
        }
    }

    // ─── applyUpdates (admin edit vendor) ────────────────────────────────────
    private void applyUpdates(Vender v, Map<String, Object> u) {
        if (u.containsKey("name"))                  v.setName(str(u, "name"));
        if (u.containsKey("mobile"))                v.setMobile(str(u, "mobile"));
        if (u.containsKey("address"))               v.setAddress(str(u, "address"));
        if (u.containsKey("storeName"))             v.setStoreName(str(u, "storeName"));
        if (u.containsKey("markName"))              v.setMarkName(str(u, "markName"));
        if (u.containsKey("slug"))                  v.setSlug(str(u, "slug"));
        if (u.containsKey("storeDescription"))      v.setStoreDescription(str(u, "storeDescription"));
        if (u.containsKey("storeUrl"))              v.setStoreUrl(str(u, "storeUrl"));
        if (u.containsKey("categoryIds"))           v.setCategoryIds(str(u, "categoryIds"));
        if (u.containsKey("serviceableZipcodes"))   v.setServiceableZipcodes(str(u, "serviceableZipcodes"));
        if (u.containsKey("serviceableCities"))     v.setServiceableCities(str(u, "serviceableCities"));
        if (u.containsKey("taxName"))               v.setTaxName(str(u, "taxName"));
        if (u.containsKey("taxNumber"))             v.setTaxNumber(str(u, "taxNumber"));
        if (u.containsKey("bankName"))              v.setBankName(str(u, "bankName"));
        if (u.containsKey("bankCode"))              v.setBankCode(str(u, "bankCode"));
        if (u.containsKey("accountName"))           v.setAccountName(str(u, "accountName"));
        if (u.containsKey("accountNumber"))         v.setAccountNumber(str(u, "accountNumber"));
        if (u.containsKey("panNumber"))             v.setPanNumber(str(u, "panNumber"));
        if (u.containsKey("vendorStatus"))          v.setVendorStatus(str(u, "vendorStatus"));
        if (u.containsKey("permissions"))           v.setPermissions(str(u, "permissions"));
        if (u.containsKey("seoPageTitle"))          v.setSeoPageTitle(str(u, "seoPageTitle"));
        if (u.containsKey("seoMetaKeywords"))       v.setSeoMetaKeywords(str(u, "seoMetaKeywords"));
        if (u.containsKey("seoMetaDescription"))    v.setSeoMetaDescription(str(u, "seoMetaDescription"));
        if (u.containsKey("seoOgImage"))            v.setSeoOgImage(str(u, "seoOgImage"));
        if (u.containsKey("selectedPlan"))          v.setSelectedPlan(str(u, "selectedPlan"));
        if (u.containsKey("nationalIdentityCard"))  v.setNationalIdentityCard(str(u, "nationalIdentityCard"));
        if (u.containsKey("addressProof"))          v.setAddressProof(str(u, "addressProof"));
        if (u.containsKey("authorizedSignature"))   v.setAuthorizedSignature(str(u, "authorizedSignature"));
        if (u.containsKey("commission") && u.get("commission") != null)
            v.setCommission(Double.parseDouble(u.get("commission").toString()));
    }

    // ─── tiny helpers ─────────────────────────────────────────────────────────
    private String str(Map<String, Object> m, String k) { Object v = m.get(k); return v != null ? v.toString() : null; }
    private double nvlD(Double  d)           { return d != null ? d : 0.0; }
    private int    nvlI(Integer i)           { return i != null ? i : 0;   }
    private int    nvlI2(Integer i, int def) { return i != null ? i : def; }
}