package com.starial.starial.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;

import java.util.*;

/**
 * GeminiService — Uses Gemini 2.5 Pro Preview with Google Search Grounding.
 *
 * Model: gemini-2.5-pro-preview-06-05
 *   - "gemini-2.5-pro" (short alias) returns 403 on most API keys
 *   - "gemini-2.5-pro-preview-06-05" is the publicly accessible preview version
 *
 * Grounding allows the model to perform real-time web searches to find:
 * - Accurate market prices (INR)
 * - HSN codes
 * - Product specifications (weight, material, dimensions)
 * - Brand and manufacturer details
 */
@Service
@Slf4j
public class GeminiService {

    private final WebClient webClient;
    private final ObjectMapper objectMapper;

    // gemini-2.5-pro-preview-06-05 — publicly accessible; supports thinking + Search grounding
    // Override via application.properties: gemini.api.url=https://.../<model>:generateContent
    @Value("${gemini.api.url:https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-pro-preview-06-05:generateContent}")
    private String geminiApiUrl;

    @Value("${gemini.api.key}")
    private String geminiApiKey;

    // Google Search grounding needs a paid Gemini plan on new API keys.
    // Set GEMINI_SEARCH_ENABLED=false to analyse from the image only (free tier).
    @Value("${gemini.search.enabled:true}")
    private boolean searchEnabled;

    // Thinking token budget. Set GEMINI_THINKING_BUDGET=0 to let the model use its default.
    @Value("${gemini.thinking.budget:8000}")
    private int thinkingBudget;

    public GeminiService(WebClient webClient, ObjectMapper objectMapper) {
        this.webClient = webClient;
        this.objectMapper = objectMapper;
    }

    /**
     * Analyzes a product image using Gemini 2.5 Pro Preview with Google Search grounding.
     * The model searches the web for real product data based on what it sees in the image.
     *
     * @param prompt     The detailed prompt with instructions and JSON schema
     * @param imageBytes The raw image bytes
     * @param mimeType   The image MIME type (e.g., "image/jpeg", "image/png")
     * @return Raw JSON string from Gemini
     */
    public String analyzeImage(String prompt, byte[] imageBytes, String mimeType) {
        try {
            String base64Image = Base64.getEncoder().encodeToString(imageBytes);

            // ── Build Request Body ───────────────────────────────────────────
            Map<String, Object> textPart  = Map.of("text", prompt);
            Map<String, Object> imagePart = Map.of("inlineData", Map.of(
                    "mimeType", mimeType,
                    "data",     base64Image
            ));

            Map<String, Object> content = Map.of(
                    "parts", List.of(textPart, imagePart)
            );

            // Google Search Grounding — enables real-time web search
            Map<String, Object> googleSearchTool = Map.of("googleSearch", new HashMap<>());

            // thinkingBudget: allocates tokens for internal chain-of-thought reasoning
            // Required temperature=1 when thinking is enabled
            Map<String, Object> generationConfig = new HashMap<>();
            generationConfig.put("temperature", 1);
            if (thinkingBudget > 0) {
                generationConfig.put("thinkingConfig", Map.of("thinkingBudget", thinkingBudget));
            }

            Map<String, Object> requestBody = new HashMap<>();
            requestBody.put("contents",         List.of(content));
            if (searchEnabled) {
                requestBody.put("tools",         List.of(googleSearchTool));
            }
            requestBody.put("generationConfig",  generationConfig);

            // ── Call Gemini API ──────────────────────────────────────────────
            String url = geminiApiUrl + "?key=" + geminiApiKey;
            log.info("Calling Gemini (searchEnabled={}, thinkingBudget={})...", searchEnabled, thinkingBudget);

            String rawResponse = webClient.post()
                    .uri(url)
                    .header("Content-Type", "application/json")
                    .bodyValue(requestBody)
                    .retrieve()
                    .bodyToMono(String.class)
                    .block();

            log.debug("Raw Gemini Response: {}", rawResponse);
            return extractTextFromResponse(rawResponse);

        } catch (Exception e) {
            log.error("Gemini API call failed: {}", e.getMessage(), e);
            throw new RuntimeException("Gemini API error: " + e.getMessage(), e);
        }
    }

    /**
     * Extracts the text content from Gemini's response JSON.
     *
     * Gemini 2.5 Pro with thinking returns:
     * candidates[0].content.parts[] — may contain multiple parts:
     *   - thought parts (internal reasoning, skip these)
     *   - text parts   (the actual JSON output, use these)
     */
    private String extractTextFromResponse(String rawResponse) {
        try {
            JsonNode root = objectMapper.readTree(rawResponse);

            if (root.has("error")) {
                String errorMsg = root.path("error").path("message").asText("Unknown Gemini error");
                log.error("Gemini API returned error: {}", errorMsg);
                throw new RuntimeException("Gemini error: " + errorMsg);
            }

            JsonNode candidates = root.path("candidates");
            if (candidates.isEmpty()) {
                log.error("No candidates in Gemini response: {}", rawResponse);
                throw new RuntimeException("Gemini returned no candidates");
            }

            JsonNode parts = candidates.get(0).path("content").path("parts");
            if (parts.isEmpty()) {
                throw new RuntimeException("Gemini returned no content parts");
            }

            StringBuilder text = new StringBuilder();
            for (JsonNode part : parts) {
                // Skip internal thinking/reasoning tokens — they're not the output
                if (part.path("thought").asBoolean(false)) continue;
                if (part.has("text")) text.append(part.get("text").asText());
            }

            String result = text.toString().trim();
            if (result.isEmpty()) {
                throw new RuntimeException("Gemini returned empty text response");
            }

            log.debug("Extracted Gemini text ({} chars)", result.length());
            return result;

        } catch (RuntimeException e) {
            throw e;
        } catch (Exception e) {
            log.error("Failed to parse Gemini response: {}", e.getMessage());
            throw new RuntimeException("Failed to parse Gemini response: " + e.getMessage(), e);
        }
    }
}