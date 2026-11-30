package com.starial.starial.controller;

import com.starial.starial.model.Customer;
import com.starial.starial.repository.primary.CustomerRepository;
import com.starial.starial.service.JwtService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
@Slf4j
@RequiredArgsConstructor
public class AuthController {

    private final JwtService jwtService;
    private final CustomerRepository customerRepository;

    @PostMapping("/refresh")
    public ResponseEntity<?> refreshToken(@RequestBody Map<String, String> request) {
        String requestRefreshToken = request.get("refreshToken");
        String uid = request.get("uid");

        if (uid == null || requestRefreshToken == null) return ResponseEntity.badRequest().body(Map.of("error", "Missing credentials"));

        try {
            Customer customer = customerRepository.findById(uid).orElse(null);

            if (customer == null) return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("error", "User not found"));

            if (customer.getRefreshToken() != null && customer.getRefreshToken().equals(requestRefreshToken)) {
                String newAccessToken = jwtService.generateAccessToken(
                        customer.getId(), customer.getEmail(), customer.getRole(),
                        customer.getUsername(), customer.getProfilePhotoUrl()
                );
                return ResponseEntity.ok(Map.of("accessToken", newAccessToken));
            } else {
                return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("error", "Invalid Refresh Token"));
            }
        } catch (Exception e) {
            log.error("Refresh Token Error", e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(Map.of("error", e.getMessage()));
        }
    }
}