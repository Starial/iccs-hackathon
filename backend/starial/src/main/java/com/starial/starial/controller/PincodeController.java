package com.starial.starial.controller;

import com.starial.starial.service.PincodeService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/pincodes")
@RequiredArgsConstructor
@Slf4j
public class PincodeController {

    private final PincodeService pincodeService;

    /**
     * GET /api/pincodes/by-coordinates?lat=23.25&lng=79.99
     *
     * Sends coordinates to Gemini 2.5 Pro (with Google Search).
     * Gemini identifies the real city and returns all pincodes for it.
     *
     * Response:
     * {
     *   "city": "Jabalpur",
     *   "district": "Jabalpur",
     *   "state": "Madhya Pradesh",
     *   "pincodes": ["482001", "482002", ...],
     *   "count": 25
     * }
     */
    @GetMapping("/by-coordinates")
    public ResponseEntity<?> getByCoordinates(
            @RequestParam double lat,
            @RequestParam double lng) {

        try {
            Map<String, Object> result = pincodeService.getPincodesByCoordinates(lat, lng);

            @SuppressWarnings("unchecked")
            var pincodes = (java.util.List<?>) result.get("pincodes");

            if (pincodes == null || pincodes.isEmpty()) {
                return ResponseEntity.ok(Map.of(
                        "city",     result.getOrDefault("city", "Unknown"),
                        "district", result.getOrDefault("district", ""),
                        "state",    result.getOrDefault("state", ""),
                        "pincodes", java.util.List.of(),
                        "count",    0,
                        "message",  "No pincodes found for this location. Please enter manually."
                ));
            }

            return ResponseEntity.ok(result);

        } catch (Exception e) {
            log.error("Pincode lookup failed for ({}, {}): {}", lat, lng, e.getMessage());
            return ResponseEntity.status(500).body(Map.of(
                    "error", "Failed to fetch pincodes: " + e.getMessage()
            ));
        }
    }
}