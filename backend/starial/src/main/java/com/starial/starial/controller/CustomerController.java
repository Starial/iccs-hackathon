package com.starial.starial.controller;

import com.starial.starial.model.Customer;
import com.starial.starial.repository.primary.CustomerRepository;
import com.starial.starial.service.JwtService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

/**
 * CustomerController
 *
 * GET  /api/customer/profile          — fetch current user's profile
 * PUT  /api/customer/location         — update lat/lng
 * POST /api/customer/login            — email + password login  ← NEW
 * POST /api/customer/login/phone      — mobile + password login ← NEW
 * POST /api/customer/register         — email + password signup ← NEW
 */
@RestController
@Slf4j
@RequestMapping("/api/customer")
public class CustomerController {

    private final CustomerRepository customerRepository;
    private final PasswordEncoder    passwordEncoder;
    private final JwtService         jwtService;
    private final JdbcTemplate       secondaryJdbcTemplate;

    public CustomerController(
            CustomerRepository customerRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            @Qualifier("secondaryJdbcTemplate") JdbcTemplate secondaryJdbcTemplate
    ) {
        this.customerRepository    = customerRepository;
        this.passwordEncoder       = passwordEncoder;
        this.jwtService            = jwtService;
        this.secondaryJdbcTemplate = secondaryJdbcTemplate;
    }

    // ─── PROFILE ──────────────────────────────────────────────────────────────
    @GetMapping("/profile")
    @Operation(summary = "Get current customer info",
            security = @SecurityRequirement(name = "bearerAuth"))
    public ResponseEntity<?> getProfile(Authentication authentication) {
        if (authentication == null || !(authentication.getPrincipal() instanceof Customer)) {
            return ResponseEntity.status(401).build();
        }
        Customer principal = (Customer) authentication.getPrincipal();
        return customerRepository.findById(principal.getId())
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.status(404).body(null));
    }

    // ─── UPDATE LOCATION ──────────────────────────────────────────────────────
    @PutMapping("/location")
    @Operation(summary = "Update Customer Location")
    public ResponseEntity<?> updateLocation(
            @RequestBody Map<String, Double> locationData,
            Authentication authentication
    ) {
        if (authentication == null || !(authentication.getPrincipal() instanceof Customer)) {
            return ResponseEntity.status(401).build();
        }
        Customer principal = (Customer) authentication.getPrincipal();
        return customerRepository.findById(principal.getId()).map(customer -> {
            if (!locationData.containsKey("latitude") || !locationData.containsKey("longitude")) {
                return ResponseEntity.badRequest().body((Object) Map.of("error", "Missing latitude/longitude"));
            }
            customer.setLatitude(locationData.get("latitude"));
            customer.setLongitude(locationData.get("longitude"));
            customerRepository.save(customer);
            return ResponseEntity.ok((Object) Map.of("message", "Location updated"));
        }).orElse(ResponseEntity.status(404).body(null));
    }

    // ─── EMAIL + PASSWORD LOGIN ────────────────────────────────────────────────
    /**
     * POST /api/customer/login
     *
     * Authenticates with email + password.
     * Works for:
     *  - Users who signed up via email (/api/customer/register)
     *  - Google users who later set a password via /api/vendor/set-password
     *
     * Request:  { "email": "...", "password": "..." }
     * Response: { "token": "...", "customer": {...} }
     */
    @PostMapping("/login")
    @Operation(summary = "Login with email + password")
    public ResponseEntity<?> loginWithEmail(@RequestBody Map<String, String> body) {
        String email    = body.get("email");
        String password = body.get("password");

        if (isBlank(email) || isBlank(password)) {
            return ResponseEntity.badRequest().body(Map.of("error", "Email and password are required."));
        }

        Optional<Customer> customerOpt = customerRepository.findByEmail(email.trim().toLowerCase());
        if (customerOpt.isEmpty()) {
            return ResponseEntity.status(401).body(Map.of("error", "Invalid email or password."));
        }

        Customer customer = customerOpt.get();

        // Check if password is set
        if (isBlank(customer.getPassword())) {
            return ResponseEntity.status(401).body(Map.of(
                    "error", "This account uses Google login. Please sign in with Google, or set a password first."
            ));
        }

        // Verify BCrypt
        if (!passwordEncoder.matches(password, customer.getPassword())) {
            return ResponseEntity.status(401).body(Map.of("error", "Invalid email or password."));
        }

        String token = jwtService.generateToken(customer);
        log.info("Email login success: email='{}'", email);

        return ResponseEntity.ok(Map.of(
                "token",    token,
                "customer", safeCustomer(customer)
        ));
    }

    // ─── PHONE + PASSWORD LOGIN ───────────────────────────────────────────────
    /**
     * POST /api/customer/login/phone
     *
     * Authenticates with mobile number + password.
     * Mobile must already be stored on the Customer record
     * (set during vendor registration or signup).
     *
     * Request:  { "mobile": "9876543210", "password": "..." }
     * Response: { "token": "...", "customer": {...} }
     */
    @PostMapping("/login/phone")
    @Operation(summary = "Login with mobile + password")
    public ResponseEntity<?> loginWithPhone(@RequestBody Map<String, String> body) {
        String mobile   = body.get("mobile");
        String password = body.get("password");

        if (isBlank(mobile) || isBlank(password)) {
            return ResponseEntity.badRequest().body(Map.of("error", "Mobile and password are required."));
        }

        Optional<Customer> customerOpt = customerRepository.findByMobile(mobile.trim());
        if (customerOpt.isEmpty()) {
            return ResponseEntity.status(401).body(Map.of("error", "No account found for this mobile number."));
        }

        Customer customer = customerOpt.get();

        if (isBlank(customer.getPassword())) {
            return ResponseEntity.status(401).body(Map.of(
                    "error", "Password not set for this account. Please use Google login or set a password first."
            ));
        }

        if (!passwordEncoder.matches(password, customer.getPassword())) {
            return ResponseEntity.status(401).body(Map.of("error", "Invalid mobile or password."));
        }

        String token = jwtService.generateToken(customer);
        log.info("Phone login success: mobile='{}'", mobile);

        return ResponseEntity.ok(Map.of(
                "token",    token,
                "customer", safeCustomer(customer)
        ));
    }

    // ─── EMAIL + PASSWORD REGISTER ────────────────────────────────────────────
    /**
     * POST /api/customer/register
     *
     * Registers a new user with email + password (no Google).
     * Also creates a matching row in MySQL users table so the PHP
     * storefront recognises the account.
     *
     * Request:
     * {
     *   "email":    "user@example.com",
     *   "password": "min6chars",
     *   "username": "John",
     *   "mobile":   "9876543210"   ← optional
     * }
     */
    @PostMapping("/register")
    @Operation(summary = "Register with email + password")
    public ResponseEntity<?> registerWithEmail(@RequestBody Map<String, String> body) {
        String email    = body.get("email");
        String password = body.get("password");
        String username = body.get("username");
        String mobile   = body.get("mobile"); // optional

        if (isBlank(email) || isBlank(password) || isBlank(username)) {
            return ResponseEntity.badRequest().body(Map.of("error", "email, password, and username are required."));
        }
        if (password.length() < 6) {
            return ResponseEntity.badRequest().body(Map.of("error", "Password must be at least 6 characters."));
        }

        String normalizedEmail = email.trim().toLowerCase();

        if (customerRepository.findByEmail(normalizedEmail).isPresent()) {
            return ResponseEntity.badRequest().body(Map.of("error", "An account with this email already exists."));
        }

        if (!isBlank(mobile) && customerRepository.findByMobile(mobile.trim()).isPresent()) {
            return ResponseEntity.badRequest().body(Map.of("error", "An account with this mobile already exists."));
        }

        String hashed = passwordEncoder.encode(password);

        // Save to Postgres
        Customer customer = new Customer(normalizedEmail, username.trim(), hashed, mobile);
        customerRepository.save(customer);

        // Sync to MySQL users table (so PHP storefront knows this user exists)
        syncNewUserToMysql(normalizedEmail, hashed, username.trim(), mobile);

        String token = jwtService.generateToken(customer);
        log.info("New email registration: email='{}'", normalizedEmail);

        return ResponseEntity.ok(Map.of(
                "message",  "Account created successfully.",
                "token",    token,
                "customer", safeCustomer(customer)
        ));
    }

    // ─── PRIVATE HELPERS ──────────────────────────────────────────────────────

    /**
     * Create a new row in MySQL users table when a new user registers
     * via email on our Spring backend.
     * This ensures the PHP storefront / seller panel can also log them in.
     */
    private void syncNewUserToMysql(String email, String hashedPassword, String username, String mobile) {
        try {
            // Check if email already exists in MySQL
            List<Map<String, Object>> rows = secondaryJdbcTemplate.queryForList(
                    "SELECT id FROM users WHERE email = ? LIMIT 1", email);
            if (!rows.isEmpty()) {
                // Already exists — just update the password
                secondaryJdbcTemplate.update(
                        "UPDATE users SET password = ? WHERE email = ?",
                        hashedPassword, email);
                log.info("syncNewUserToMysql: updated existing MySQL user for email='{}'", email);
                return;
            }

            // INSERT new row
            String sql = """
                    INSERT INTO users
                        (username, password, email, mobile, active, created_at)
                    VALUES
                        (?, ?, ?, ?, 1, NOW())
                    """;
            secondaryJdbcTemplate.update(sql,
                    username,
                    hashedPassword,
                    email,
                    mobile != null ? mobile : ""
            );
            log.info("syncNewUserToMysql: created new MySQL users row for email='{}'", email);

        } catch (Exception ex) {
            log.error("Failed to sync new user to MySQL for email='{}': {}", email, ex.getMessage(), ex);
        }
    }

    /**
     * Return customer data safe for JSON response (no password field).
     * Customer.password has @JsonIgnore so it won't appear in the
     * ResponseEntity<Customer> response, but we explicitly build a safe
     * map here for the login response to be explicit.
     */
    private Map<String, Object> safeCustomer(Customer c) {
        return Map.of(
                "id",              c.getId(),
                "email",           c.getEmail(),
                "username",        c.getUsername() != null ? c.getUsername() : "",
                "role",            c.getRole()     != null ? c.getRole()     : "CUSTOMER",
                "mobile",          c.getMobile()   != null ? c.getMobile()   : "",
                "provider",        c.getProvider() != null ? c.getProvider() : "EMAIL",
                "hasPassword",     c.isHasPassword(),
                "profilePhotoUrl", c.getProfilePhotoUrl() != null ? c.getProfilePhotoUrl() : ""
        );
    }

    private boolean isBlank(String s) { return s == null || s.isBlank(); }
}