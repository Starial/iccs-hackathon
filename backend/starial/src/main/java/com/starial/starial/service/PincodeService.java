package com.starial.starial.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;

import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Uses Gemini 2.5 Pro with Google Search grounding to:
 * 1. Identify the real city/district from GPS coordinates
 * 2. Find ALL postal pincodes for that city via web search
 *
 * No external postal API needed — Gemini handles everything.
 */
@Service
@Slf4j
public class PincodeService {

    private final WebClient webClient;
    private final ObjectMapper objectMapper;

    @Value("${gemini.api.url:https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-pro-preview-05-06:generateContent}")
    private String geminiApiUrl;

    @Value("${gemini.api.key}")
    private String geminiApiKey;

    public PincodeService(WebClient webClient, ObjectMapper objectMapper) {
        this.webClient = webClient;
        this.objectMapper = objectMapper;
    }

    /**
     * Main method: send lat/lng to Gemini, get back city + all pincodes.
     *
     * @return Map with keys: city, district, state, pincodes (List<String>), count
     */
    public Map<String, Object> getPincodesByCoordinates(double latitude, double longitude) {
        try {
            log.info("Requesting Gemini to find pincodes for ({}, {})", latitude, longitude);

            // ── Build request ──────────────────────────────────────────────
            Map<String, Object> requestBody = new HashMap<>();
            requestBody.put("contents", List.of(
                    Map.of("parts", List.of(Map.of("text", buildPrompt(latitude, longitude))))
            ));
            // Enable Google Search grounding
            requestBody.put("tools", List.of(Map.of("googleSearch", new HashMap<>())));
            // Thinking budget for accurate multi-step reasoning
            requestBody.put("generationConfig", Map.of(
                    "temperature", 1,
                    "thinkingConfig", Map.of("thinkingBudget", 8000)
            ));

            String url = geminiApiUrl + "?key=" + geminiApiKey;

            String rawResponse = webClient.post()
                    .uri(url)
                    .header("Content-Type", "application/json")
                    .bodyValue(requestBody)
                    .retrieve()
                    .bodyToMono(String.class)
                    .block();

            // ── Extract text (skip thought parts) ──────────────────────────
            String textContent = extractText(rawResponse);
            log.debug("Gemini pincode response text: {}", textContent);

            // ── Parse JSON response ────────────────────────────────────────
            return parseResponse(textContent);

        } catch (Exception e) {
            log.error("Gemini pincode lookup failed for ({}, {}): {}", latitude, longitude, e.getMessage(), e);
            throw new RuntimeException(e.getMessage(), e);
        }
    }

    // ── Prompt ────────────────────────────────────────────────────────────────

    private String buildPrompt(double lat, double lng) {
        return """
        You are an Indian postal data expert. You have Google Search enabled.

        I need ALL postal pincodes for the city/town at these GPS coordinates:
        Latitude: %s
        Longitude: %s

        STEP 1 — Identify the location:
        Search "GPS coordinates %s %s location India" to identify the exact city/town and district.
        Do NOT use sub-areas like "Ranjhi Tahsil" — resolve to the nearest major city (e.g., "Jabalpur").

        STEP 2 — Find all pincodes:
        Search "all pincodes in [city] [district] India" and "pincode list [city] India post office".
        Collect every 6-digit pincode for all areas, sectors, localities in that city.

        STEP 3 — Output ONLY this JSON (no markdown, no explanation):
        {
          "city": "Major city name (e.g. Jabalpur, not Ranjhi Tahsil)",
          "district": "District name",
          "state": "State name",
          "pincodes": ["482001", "482002", "482003"]
        }

        RULES:
        - pincodes array must contain ONLY 6-digit numeric strings
        - Include ALL pincodes for the city, covering every area/locality
        - city field must be the well-known city name, NOT a sub-area or tehsil name
        - Return ONLY the raw JSON object
        """.formatted(lat, lng, lat, lng);
    }

    // ── Gemini response parser ─────────────────────────────────────────────────

    private String extractText(String rawResponse) throws Exception {
        JsonNode root = objectMapper.readTree(rawResponse);

        // Surface any API-level error
        if (root.has("error")) {
            throw new RuntimeException("Gemini API error: "
                    + root.path("error").path("message").asText("unknown"));
        }

        JsonNode candidates = root.path("candidates");
        if (candidates.isEmpty()) throw new RuntimeException("Gemini returned no candidates");

        StringBuilder text = new StringBuilder();
        for (JsonNode part : candidates.get(0).path("content").path("parts")) {
            // Skip internal thinking / reasoning parts
            if (part.path("thought").asBoolean(false)) continue;
            if (part.has("text")) text.append(part.get("text").asText());
        }

        String result = text.toString().trim();
        if (result.isEmpty()) throw new RuntimeException("Gemini returned empty response");
        return result;
    }

    private Map<String, Object> parseResponse(String textContent) throws Exception {
        // Strip markdown fences if model added them anyway
        String cleaned = textContent
                .replaceAll("(?s)```json\\s*", "")
                .replaceAll("```", "")
                .trim();

        // Extract JSON object from { to last }
        int start = cleaned.indexOf("{");
        int end   = cleaned.lastIndexOf("}");
        if (start == -1 || end == -1) {
            throw new IllegalArgumentException("No JSON object in Gemini response. Got: " + cleaned);
        }

        JsonNode root = objectMapper.readTree(cleaned.substring(start, end + 1));

        String city     = root.path("city").asText("Unknown City").trim();
        String district = root.path("district").asText("").trim();
        String state    = root.path("state").asText("").trim();

        // Collect valid 6-digit pincodes, deduplicated
        Set<String> seen = new LinkedHashSet<>();
        List<String> pincodes = new ArrayList<>();

        JsonNode arr = root.path("pincodes");
        if (arr.isArray()) {
            for (JsonNode p : arr) {
                String pin = p.asText("").replaceAll("\\s", "");
                if (pin.matches("[1-9]\\d{5}") && seen.add(pin)) {
                    pincodes.add(pin);
                }
            }
        }

        // Regex fallback if the array was empty (model wrote pincodes in prose)
        if (pincodes.isEmpty()) {
            log.warn("Pincode array empty — running regex fallback on full response");
            Pattern p = Pattern.compile("\\b[1-9]\\d{5}\\b");
            Matcher m = p.matcher(textContent);
            while (m.find()) {
                String pin = m.group();
                if (seen.add(pin)) pincodes.add(pin);
            }
        }

        Collections.sort(pincodes);

        log.info("Gemini resolved → city='{}', district='{}', state='{}', {} pincodes",
                city, district, state, pincodes.size());

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("city",     city);
        result.put("district", district);
        result.put("state",    state);
        result.put("pincodes", pincodes);
        result.put("count",    pincodes.size());
        return result;
    }
}