package com.starial.starial.service;

import com.starial.starial.model.Customer;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.ExpiredJwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.SignatureAlgorithm;
import io.jsonwebtoken.security.Keys;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.security.Key;
import java.util.Date;
import java.util.function.Function;

@Service
@Slf4j
public class JwtService {

    @Value("${jwt.secret}")
    private String secret;

    @Value("${jwt.access-token-expiry-ms:604800000}")
    private long accessTokenExpiryMs;

    private Key getSignKey() {
        return Keys.hmacShaKeyFor(secret.getBytes());
    }

    // ─── ORIGINAL method (used by OAuth2 login success handler) ──────────────
    public String generateAccessToken(String uid, String email, String role, String name, String photoUrl) {
        return Jwts.builder()
                .setSubject(email)
                .claim("uid",   uid)
                .claim("role",  role  != null ? role  : "CUSTOMER")
                .claim("name",  name  != null ? name  : "")
                .claim("photo", photoUrl != null ? photoUrl : "")
                .setIssuedAt(new Date(System.currentTimeMillis()))
                .setExpiration(new Date(System.currentTimeMillis() + accessTokenExpiryMs))
                .signWith(getSignKey(), SignatureAlgorithm.HS256)
                .compact();
    }

    /**
     * Convenience overload — accepts a Customer entity directly.
     * Used by:
     *   - POST /api/customer/login         (email + password)
     *   - POST /api/customer/login/phone   (mobile + password)
     *   - POST /api/customer/register      (new email signup)
     */
    public String generateToken(Customer customer) {
        return generateAccessToken(
                customer.getId(),
                customer.getEmail(),
                customer.getRole()           != null ? customer.getRole()           : "CUSTOMER",
                customer.getUsername()       != null ? customer.getUsername()       : "",
                customer.getProfilePhotoUrl() != null ? customer.getProfilePhotoUrl() : ""
        );
    }

    // ─── REFRESH TOKEN ────────────────────────────────────────────────────────
    public String generateRefreshToken() {
        return java.util.UUID.randomUUID().toString();
    }

    // ─── EXTRACT HELPERS ─────────────────────────────────────────────────────
    public String extractUsername(String token) {
        return extractClaim(token, Claims::getSubject);
    }

    public String extractRole(String token) {
        return extractClaim(token, claims -> claims.get("role", String.class));
    }

    public String extractUid(String token) {
        return extractClaim(token, claims -> claims.get("uid", String.class));
    }

    public String extractName(String token) {
        return extractClaim(token, claims -> claims.get("name", String.class));
    }

    public String extractPhoto(String token) {
        return extractClaim(token, claims -> claims.get("photo", String.class));
    }

    public boolean isTokenExpired(String token) {
        try {
            Date expiration = extractClaim(token, Claims::getExpiration);
            return expiration.before(new Date());
        } catch (ExpiredJwtException e) {
            return true;
        } catch (Exception e) {
            log.warn("Could not check token expiry: {}", e.getMessage());
            return true;
        }
    }

    public <T> T extractClaim(String token, Function<Claims, T> claimsResolver) {
        return claimsResolver.apply(extractAllClaims(token));
    }

    private Claims extractAllClaims(String token) {
        return Jwts.parserBuilder()
                .setSigningKey(getSignKey())
                .build()
                .parseClaimsJws(token)
                .getBody();
    }
}