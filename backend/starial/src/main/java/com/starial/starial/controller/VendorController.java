package com.starial.starial.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.starial.starial.model.Customer;
import com.starial.starial.model.mysql.Vender;
import com.starial.starial.repository.mysql.VenderRepository;
import com.starial.starial.repository.primary.CustomerRepository;
import com.starial.starial.service.CloudinaryService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import lombok.Data;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/vendor")
@Slf4j
public class VendorController {

    private final CustomerRepository customerRepository;
    private final VenderRepository   venderRepository;
    private final CloudinaryService  cloudinaryService;
    private final ObjectMapper       objectMapper;
    private final PasswordEncoder    passwordEncoder;
    private final JdbcTemplate       secondaryJdbcTemplate;

    public VendorController(
            CustomerRepository customerRepository,
            VenderRepository venderRepository,
            CloudinaryService cloudinaryService,
            ObjectMapper objectMapper,
            PasswordEncoder passwordEncoder,
            @Qualifier("secondaryJdbcTemplate") JdbcTemplate secondaryJdbcTemplate
    ) {
        this.customerRepository    = customerRepository;
        this.venderRepository      = venderRepository;
        this.cloudinaryService     = cloudinaryService;
        this.objectMapper          = objectMapper;
        this.passwordEncoder       = passwordEncoder;
        this.secondaryJdbcTemplate = secondaryJdbcTemplate;
    }

    // ─── APPLY ────────────────────────────────────────────────────────────────
    @PostMapping(value = "/apply", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @Transactional("secondaryTransactionManager")
    @Operation(summary = "Apply to become a Vendor",
            security = @SecurityRequirement(name = "bearerAuth"))
    public ResponseEntity<?> applyForVendor(
            @RequestParam("vendorData")                                    String vendorDataJson,
            @RequestParam(value = "storeLogo",           required = false) MultipartFile storeLogo,
            @RequestParam(value = "authorizedSignature", required = false) MultipartFile authorizedSignature,
            @RequestParam(value = "nationalIdentityCard", required = false) MultipartFile nationalIdentityCard,
            @RequestParam(value = "addressProof",        required = false) MultipartFile addressProof,
            Authentication authentication
    ) {
        try {
            VendorRequest request = objectMapper.readValue(vendorDataJson, VendorRequest.class);

            Customer customer = resolveCustomer(authentication);
            if (customer == null) {
                return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));
            }
            String uid = customer.getId();

            Optional<Vender> existingOpt = venderRepository.findByCustomerId(uid);
            if (existingOpt.isPresent()) {
                String s = existingOpt.get().getVendorStatus();
                if ("PENDING".equalsIgnoreCase(s))
                    return ResponseEntity.badRequest().body(Map.of("error", "Your application is already under review."));
                if ("APPROVED".equalsIgnoreCase(s))
                    return ResponseEntity.badRequest().body(Map.of("error", "You are already an approved vendor."));
                if ("BLACKLISTED".equalsIgnoreCase(s))
                    return ResponseEntity.status(403).body(Map.of("error", "Your account has been restricted. Contact support."));
            }

            if (isBlank(request.getName()))      return ResponseEntity.badRequest().body(Map.of("error", "Name is required."));
            if (isBlank(request.getMobile()))    return ResponseEntity.badRequest().body(Map.of("error", "Mobile is required."));
            if (isBlank(request.getStoreName())) return ResponseEntity.badRequest().body(Map.of("error", "Store name is required."));
            if (isBlank(request.getTaxName()))   return ResponseEntity.badRequest().body(Map.of("error", "Tax name is required."));
            if (isBlank(request.getTaxNumber())) return ResponseEntity.badRequest().body(Map.of("error", "Tax number is required."));

            // Save mobile + location to Customer (Postgres) if provided
            boolean customerDirty = false;
            if (!isBlank(request.getMobile()) && isBlank(customer.getMobile())) {
                customer.setMobile(request.getMobile());
                customerDirty = true;
            }
            if (request.getLatitude()  != null) { customer.setLatitude(request.getLatitude());   customerDirty = true; }
            if (request.getLongitude() != null) { customer.setLongitude(request.getLongitude()); customerDirty = true; }
            if (customerDirty) {
                saveCustomerSafely(customer);
            }

            String logoUrl      = upload(storeLogo,            "vendor/logos");
            String signatureUrl = upload(authorizedSignature,  "vendor/signatures");
            // FIX: parameter was "naturalIdentityCard" — corrected to "nationalIdentityCard"
            String identityUrl  = upload(nationalIdentityCard, "vendor/identity");
            String addressUrl   = upload(addressProof,         "vendor/address");

            Vender vender;
            if (existingOpt.isPresent()) {
                vender = existingOpt.get();
                applyRequestToVender(vender, request, logoUrl, signatureUrl, identityUrl, addressUrl);
                vender.setVendorStatus("PENDING");
                vender.setDateAdded(LocalDateTime.now());
                log.info("Re-applying after REJECTED: uid='{}', email='{}'", uid, customer.getEmail());
            } else {
                vender = buildVender(uid, customer.getEmail(), request,
                        logoUrl, signatureUrl, identityUrl, addressUrl);
                log.info("New vendor application: uid='{}', email='{}'", uid, customer.getEmail());
            }

            venderRepository.save(vender);
            return ResponseEntity.ok(Map.of("message", "Application submitted successfully.", "status", "PENDING"));

        } catch (Exception e) {
            log.error("Error processing vendor application", e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "Error processing application: " + e.getMessage()));
        }
    }

    // ─── SET PASSWORD ─────────────────────────────────────────────────────────
    @PostMapping("/set-password")
    @Operation(summary = "Set password + optional mobile for current user",
            security = @SecurityRequirement(name = "bearerAuth"))
    public ResponseEntity<?> setPassword(
            @RequestBody Map<String, String> body,
            Authentication authentication
    ) {
        try {
            String password = body.get("password");
            String mobile   = body.get("mobile");

            if (isBlank(password) || password.length() < 6) {
                return ResponseEntity.badRequest().body(Map.of("error", "Password must be at least 6 characters."));
            }

            Customer customer = resolveCustomer(authentication);
            if (customer == null) {
                return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));
            }

            String hashed = passwordEncoder.encode(password);
            customer.setPassword(hashed);
            if (!isBlank(mobile)) customer.setMobile(mobile);
            if ("GOOGLE".equalsIgnoreCase(customer.getProvider())) {
                customer.setProvider("GOOGLE_EMAIL");
            }
            saveCustomerSafely(customer);

            syncPasswordToMysql(customer.getEmail(), hashed, mobile);

            log.info("Password set for customer id='{}', email='{}'", customer.getId(), customer.getEmail());
            return ResponseEntity.ok(Map.of("message", "Password updated successfully.", "hasPassword", true));

        } catch (Exception e) {
            log.error("Error setting password", e);
            return ResponseEntity.status(500).body(Map.of("error", e.getMessage()));
        }
    }

    // ─── STATUS ───────────────────────────────────────────────────────────────
    @GetMapping("/status")
    @Operation(summary = "Get current vendor application status",
            security = @SecurityRequirement(name = "bearerAuth"))
    public ResponseEntity<?> getVendorStatus(Authentication authentication) {
        try {
            Customer customer = resolveCustomer(authentication);
            if (customer == null) {
                return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));
            }
            return venderRepository.findByCustomerId(customer.getId())
                    .map(v -> ResponseEntity.ok((Object) Map.of(
                            "vendorStatus", nvl(v.getVendorStatus(), "PENDING"),
                            "markName",     nvl(v.getMarkName(),     ""),
                            "storeName",    nvl(v.getStoreName(),    ""),
                            "slug",         nvl(v.getSlug(),         ""),
                            "selectedPlan", nvl(v.getSelectedPlan(), "")
                    )))
                    .orElseGet(() -> ResponseEntity.ok(Map.of("vendorStatus", "NONE")));
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of("error", e.getMessage()));
        }
    }

    // ─── GET ALL ──────────────────────────────────────────────────────────────
    @GetMapping("/all")
    public ResponseEntity<?> getAllVenders() {
        try { return ResponseEntity.ok(venderRepository.findAll()); }
        catch (Exception e) { return ResponseEntity.status(500).body(Map.of("error", e.getMessage())); }
    }

    // ─── GET BY ID ────────────────────────────────────────────────────────────
    @GetMapping("/{id}")
    public ResponseEntity<?> getVenderById(@PathVariable Long id) {
        try {
            return venderRepository.findById(id).map(ResponseEntity::ok)
                    .orElse(ResponseEntity.notFound().build());
        } catch (Exception e) { return ResponseEntity.status(500).body(Map.of("error", e.getMessage())); }
    }

    // ─── GET BY SLUG ──────────────────────────────────────────────────────────
    @GetMapping("/slug/{slug}")
    public ResponseEntity<?> getVenderBySlug(@PathVariable String slug) {
        try {
            return venderRepository.findBySlug(slug).map(ResponseEntity::ok)
                    .orElse(ResponseEntity.notFound().build());
        } catch (Exception e) { return ResponseEntity.status(500).body(Map.of("error", e.getMessage())); }
    }

    // ─── FILTER ───────────────────────────────────────────────────────────────
    @GetMapping("/filter")
    public ResponseEntity<?> getVendersByStatus(@RequestParam String vendorStatus) {
        try { return ResponseEntity.ok(venderRepository.findByVendorStatus(vendorStatus)); }
        catch (Exception e) { return ResponseEntity.status(500).body(Map.of("error", e.getMessage())); }
    }

    // ─── UPDATE ───────────────────────────────────────────────────────────────
    @PutMapping(value = "/update/{id}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @Transactional("secondaryTransactionManager")
    @Operation(summary = "Update vendor", security = @SecurityRequirement(name = "bearerAuth"))
    public ResponseEntity<?> updateVender(
            @PathVariable Long id,
            @RequestParam("vendorData") String vendorDataJson,
            @RequestParam(value = "storeLogo",            required = false) MultipartFile storeLogo,
            @RequestParam(value = "authorizedSignature",  required = false) MultipartFile authorizedSignature,
            // FIX: parameter name corrected from "naturalIdentityCard" to "nationalIdentityCard"
            @RequestParam(value = "nationalIdentityCard", required = false) MultipartFile nationalIdentityCard,
            @RequestParam(value = "addressProof",         required = false) MultipartFile addressProof,
            Authentication authentication
    ) {
        try {
            Customer principal = resolveCustomer(authentication);
            if (principal == null) {
                return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));
            }
            VendorRequest request = objectMapper.readValue(vendorDataJson, VendorRequest.class);
            Vender vender = venderRepository.findById(id)
                    .orElseThrow(() -> new RuntimeException("Vender not found: " + id));
            if (!vender.getCustomerId().equals(principal.getId()))
                return ResponseEntity.status(403).body(Map.of("error", "Forbidden"));
            applyRequestToVender(vender, request,
                    upload(storeLogo, "vendor/logos"),
                    upload(authorizedSignature, "vendor/signatures"),
                    upload(nationalIdentityCard, "vendor/identity"),
                    upload(addressProof, "vendor/address"));
            venderRepository.save(vender);
            return ResponseEntity.ok(Map.of("message", "Vendor updated successfully."));
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of("error", e.getMessage()));
        }
    }

    // ═══════════════════════════════════════════════════════════════════════════
    // PRIVATE HELPERS
    // ═══════════════════════════════════════════════════════════════════════════

    /**
     * Spring Security's JWT filter sets the Authentication principal as the
     * email string (from Claims::getSubject), NOT a Customer object.
     * This method handles both cases safely.
     */
    private Customer resolveCustomer(Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated()) return null;

        Object principal = authentication.getPrincipal();

        if (principal instanceof Customer c) {
            return customerRepository.findById(c.getId()).orElse(null);
        }

        if (principal instanceof String emailOrUid) {
            Optional<Customer> byEmail = customerRepository.findByEmail(emailOrUid);
            if (byEmail.isPresent()) return byEmail.get();
            return customerRepository.findById(emailOrUid).orElse(null);
        }

        try {
            String name = authentication.getName();
            if (!isBlank(name)) {
                return customerRepository.findByEmail(name)
                        .or(() -> customerRepository.findById(name))
                        .orElse(null);
            }
        } catch (Exception ex) {
            log.warn("resolveCustomer: could not extract name from authentication: {}", ex.getMessage());
        }
        return null;
    }

    private void saveCustomerSafely(Customer customer) {
        try {
            customerRepository.save(customer);
        } catch (Exception ex) {
            log.error("Failed to save Customer id='{}': {}", customer.getId(), ex.getMessage(), ex);
        }
    }

    private void syncPasswordToMysql(String email, String hashedPassword, String mobile) {
        try {
            List<Map<String, Object>> rows = secondaryJdbcTemplate.queryForList(
                    "SELECT id FROM users WHERE email = ? LIMIT 1", email);
            if (rows.isEmpty()) {
                log.warn("syncPasswordToMysql: no MySQL user for email='{}' — skipping", email);
                return;
            }
            if (!isBlank(mobile)) {
                secondaryJdbcTemplate.update(
                        "UPDATE users SET password = ?, mobile = ? WHERE email = ?",
                        hashedPassword, mobile, email);
            } else {
                secondaryJdbcTemplate.update(
                        "UPDATE users SET password = ? WHERE email = ?",
                        hashedPassword, email);
            }
            log.info("Synced password to MySQL users for email='{}'", email);
        } catch (Exception ex) {
            log.error("Failed to sync password to MySQL for email='{}': {}", email, ex.getMessage(), ex);
        }
    }

    private String upload(MultipartFile file, String folder) {
        if (file != null && !file.isEmpty()) {
            try { return cloudinaryService.uploadImage(file, folder); }
            catch (Exception e) { log.warn("Upload failed folder={}: {}", folder, e.getMessage()); }
        }
        return null;
    }

    private void applyRequestToVender(Vender v, VendorRequest r,
                                      String logo, String sig, String nic, String addr) {
        if (!isBlank(r.getName()))    v.setName(r.getName());
        if (!isBlank(r.getMobile()))  v.setMobile(r.getMobile());
        if (!isBlank(r.getAddress())) v.setAddress(r.getAddress());
        v.setStoreName(r.getStoreName());
        v.setMarkName(r.getMarkName());
        v.setSlug(r.getSlug());
        v.setStoreDescription(r.getStoreDescription());
        v.setStoreUrl(r.getStoreUrl());
        v.setCategoryIds(r.getCategoryIds());
        v.setServiceableZipcodes(r.getServiceableZipcodes());
        v.setServiceableCities(r.getServiceableCities());
        v.setTaxName(r.getTaxName());
        v.setTaxNumber(r.getTaxNumber());
        v.setBankName(r.getBankName());                 // FIX: added
        v.setBankCode(r.getBankCode());
        v.setAccountName(r.getAccountName());
        v.setAccountNumber(r.getAccountNumber());
        v.setPanNumber(r.getPanNumber());
        v.setSeoPageTitle(r.getSeoPageTitle());
        v.setSeoMetaKeywords(r.getSeoMetaKeywords());
        v.setSeoMetaDescription(r.getSeoMetaDescription());
        v.setSeoOgImage(r.getSeoOgImage());
        if (!isBlank(r.getSelectedPlan())) v.setSelectedPlan(r.getSelectedPlan());
        if (logo != null) v.setLogo(logo);
        if (sig  != null) v.setAuthorizedSignature(sig);
        // FIX: setNationalIdentityCard — was setNaturalIdentityCard
        if (nic  != null) v.setNationalIdentityCard(nic);
        if (addr != null) v.setAddressProof(addr);
    }

    private Vender buildVender(String uid, String email, VendorRequest r,
                               String logo, String sig, String nic, String addr) {
        Vender v = new Vender();
        v.setCustomerId(uid);
        v.setCustomerEmail(email);
        v.setName(r.getName());
        v.setMobile(r.getMobile());
        v.setAddress(r.getAddress());
        v.setStoreName(r.getStoreName());
        v.setMarkName(!isBlank(r.getMarkName()) ? r.getMarkName() : r.getStoreName());
        v.setSlug(r.getSlug());
        v.setStoreDescription(r.getStoreDescription());
        v.setStoreUrl(r.getStoreUrl());
        v.setCategoryIds(r.getCategoryIds());
        v.setServiceableZipcodes(r.getServiceableZipcodes());
        v.setServiceableCities(r.getServiceableCities());
        v.setTaxName(r.getTaxName());
        v.setTaxNumber(r.getTaxNumber());
        v.setBankName(r.getBankName());                 // FIX: added
        v.setBankCode(r.getBankCode());
        v.setAccountName(r.getAccountName());
        v.setAccountNumber(r.getAccountNumber());
        v.setPanNumber(r.getPanNumber());
        v.setSeoPageTitle(r.getSeoPageTitle());
        v.setSeoMetaKeywords(r.getSeoMetaKeywords());
        v.setSeoMetaDescription(r.getSeoMetaDescription());
        v.setSeoOgImage(r.getSeoOgImage());
        v.setSelectedPlan(r.getSelectedPlan());
        v.setLogo(logo);
        v.setAuthorizedSignature(sig);
        // FIX: setNationalIdentityCard — was setNaturalIdentityCard
        v.setNationalIdentityCard(nic);
        v.setAddressProof(addr);
        v.setVendorStatus("PENDING");
        v.setRating(0.0);
        v.setNoOfRatings(0);
        v.setStockOff(0.0);
        v.setDateAdded(LocalDateTime.now());
        return v;
    }

    private boolean isBlank(String s) { return s == null || s.isBlank(); }
    private String  nvl(String s, String d) { return s != null ? s : d; }

    // ─── DTO ──────────────────────────────────────────────────────────────────
    @Data
    public static class VendorRequest {
        private String name, mobile, address;
        private String storeName, markName, slug, storeDescription, storeUrl;
        private String categoryIds, serviceableZipcodes, serviceableCities;
        private String taxName, taxNumber;
        private String bankName;             // FIX: added — was missing from DTO
        private String bankCode, accountName, accountNumber, panNumber;
        private String seoPageTitle, seoMetaKeywords, seoMetaDescription, seoOgImage;
        private String selectedPlan;
        private Double latitude;
        private Double longitude;
    }
}