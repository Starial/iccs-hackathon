package com.starial.starial.controller;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.starial.starial.dto.AiProductResponseDto;
import com.starial.starial.model.Customer;
import com.starial.starial.model.mysql.Category;
import com.starial.starial.repository.primary.CustomerRepository;
import com.starial.starial.repository.mysql.ProductDraftRepository;
import com.starial.starial.repository.mysql.ProductRepository;
import com.starial.starial.repository.mysql.CategoryRepository;
import com.starial.starial.repository.mysql.VenderRepository;
import com.starial.starial.service.GeminiService;
import com.starial.starial.service.JwtService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.reactive.function.client.WebClient;

import jakarta.servlet.http.HttpServletRequest;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.*;
import java.util.concurrent.ThreadLocalRandom;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api")
@Slf4j
public class ProductAnalysisController {

    private final GeminiService geminiService;
    private final ObjectMapper objectMapper;
    private final CustomerRepository customerRepository;
    private final ProductDraftRepository productDraftRepository; // SKU collision: check staging table
    private final ProductRepository productRepository;           // SKU collision: also check live table
    private final VenderRepository venderRepository;
    private final CategoryRepository categoryRepository;
    private final JwtService jwtService;
    private final WebClient webClient;

    @Value("${gemini.api.url:https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-pro:generateContent}")
    private String geminiApiUrl;

    @Value("${gemini.pincode.url:https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent}")
    private String geminiPincodeUrl;

    @Value("${gemini.api.key}")
    private String geminiApiKey;

    // Pincode lookup relies on Google Search grounding; skipped when search is disabled.
    @Value("${gemini.search.enabled:true}")
    private boolean searchEnabled;

    @Autowired
    public ProductAnalysisController(
            GeminiService geminiService,
            ObjectMapper objectMapper,
            CustomerRepository customerRepository,
            ProductDraftRepository productDraftRepository,
            ProductRepository productRepository,
            VenderRepository venderRepository,
            CategoryRepository categoryRepository,
            JwtService jwtService,
            WebClient webClient) {
        this.geminiService          = geminiService;
        this.objectMapper           = objectMapper;
        this.customerRepository     = customerRepository;
        this.productDraftRepository = productDraftRepository;
        this.productRepository      = productRepository;
        this.venderRepository       = venderRepository;
        this.categoryRepository     = categoryRepository;
        this.jwtService             = jwtService;
        this.webClient              = webClient;
    }

    // ═══════════════════════════════════════════════════════════════════════════
    // POST /api/generate-product-data
    // ═══════════════════════════════════════════════════════════════════════════

    @PostMapping(value = "/generate-product-data", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<?> generateProductData(
            @RequestParam("image") MultipartFile image,
            HttpServletRequest request) {
        try {

            // ── Step 1: Load active categories from MySQL ──────────────────────
            List<Category> allCategories = categoryRepository.findAll().stream()
                    .filter(c -> c.getStatus() != null && c.getStatus() == 1)
                    .collect(Collectors.toList());

            if (allCategories.isEmpty()) log.warn("No active categories found in MySQL!");
            log.info("Loaded {} active categories for AI prompt", allCategories.size());

            Map<Long, Category> catById = allCategories.stream()
                    .collect(Collectors.toMap(Category::getId, c -> c));

            Set<Long> parentIds = allCategories.stream()
                    .map(Category::getParentId)
                    .filter(Objects::nonNull)
                    .collect(Collectors.toSet());

            List<Category> leafCategories = allCategories.stream()
                    .filter(c -> !parentIds.contains(c.getId()))
                    .collect(Collectors.toList());

            List<Category> promptCategories = leafCategories.isEmpty() ? allCategories : leafCategories;

            String categoriesForPrompt = promptCategories.stream()
                    .map(c -> {
                        String parentSuffix = "";
                        if (c.getParentId() != null) {
                            Category parent = catById.get(c.getParentId());
                            if (parent != null) parentSuffix = " (under: " + parent.getName() + ")";
                        }
                        return c.getId() + ":" + c.getName() + parentSuffix;
                    })
                    .collect(Collectors.joining("\n"));

            // ── Step 2: Resolve seller city from Vender ────────────────────────
            String sellerCity = null;
            String sellerName = "SELLER";

            String authHeader = request.getHeader(HttpHeaders.AUTHORIZATION);
            if (authHeader != null && authHeader.startsWith("Bearer ")) {
                try {
                    String token      = authHeader.substring(7);
                    String email      = jwtService.extractUsername(token);
                    Customer customer = customerRepository.findByEmail(email).orElse(null);

                    if (customer != null) {
                        if (customer.getUsername() != null && !customer.getUsername().isBlank()) {
                            sellerName = customer.getUsername().toUpperCase();
                        }

                        var venderOpt = venderRepository.findByCustomerId(customer.getId());
                        if (venderOpt.isPresent()) {
                            String cities = venderOpt.get().getServiceableCities();
                            if (cities != null && !cities.isBlank()) {
                                sellerCity = cities.trim().split(",")[0].trim();
                                log.info("Seller '{}' city from Vender (MySQL): '{}'", email, sellerCity);
                            } else {
                                log.info("Seller '{}' has a Vender record but serviceableCities is empty — " +
                                        "skipping pincode auto-fill", email);
                            }
                        } else {
                            log.info("Seller '{}' has no Vender record — skipping pincode auto-fill", email);
                        }
                    }
                } catch (Exception ex) {
                    log.warn("Could not extract seller info from token: {}", ex.getMessage());
                }
            }

            // ── Step 3: Fetch district pincodes via Gemini ────────────────────
            List<String> districtPincodes = List.of();
            String detectedDistrict = "";

            if (searchEnabled && sellerCity != null && !sellerCity.isBlank()) {
                try {
                    Map<String, Object> pincodeResult = fetchDistrictPincodesByCity(sellerCity);
                    @SuppressWarnings("unchecked")
                    List<String> pins = (List<String>) pincodeResult.get("pincodes");
                    if (pins != null && !pins.isEmpty()) {
                        districtPincodes = pins;
                        detectedDistrict = (String) pincodeResult.getOrDefault("district", "");
                        log.info("Auto-fetched {} pincodes for city='{}' district='{}'",
                                pins.size(), sellerCity, detectedDistrict);
                    }
                } catch (Exception ex) {
                    log.warn("District pincode fetch failed (non-fatal): {}", ex.getMessage());
                }
            }

            // ── Step 4: Analyze product image with Gemini ─────────────────────
            String rawResponse = geminiService.analyzeImage(
                    buildProductPrompt(categoriesForPrompt),
                    image.getBytes(),
                    image.getContentType() != null ? image.getContentType() : "image/jpeg"
            );

            String cleanJson = cleanGeminiResponse(rawResponse);
            AiProductResponseDto aiData = objectMapper.readValue(cleanJson, AiProductResponseDto.class);
            Map<String, Object> responseMap = objectMapper.convertValue(aiData, new TypeReference<>() {});

            // ── Step 5: Generate UNIQUE SKU (check both staging & live tables) ──
            String productNameRaw = aiData.getProductName() != null ? aiData.getProductName() : "PROD";
            String skuProd        = sanitizeSkuPart(productNameRaw, 4);
            String skuSeller      = sanitizeSkuPart(sellerName, 4);
            String sku            = generateUniqueSku(skuProd, skuSeller);
            responseMap.put("sku", sku);
            log.info("Generated unique SKU: {}", sku);

            // ── Step 6: Compute specialPrice = basePrice × 0.85 ───────────────
            Object pricingObj = responseMap.get("pricing");
            if (pricingObj instanceof Map) {
                @SuppressWarnings("unchecked")
                Map<String, Object> pricing = (Map<String, Object>) pricingObj;
                Object basePriceObj = pricing.get("basePrice");
                if (basePriceObj != null) {
                    try {
                        BigDecimal basePrice = new BigDecimal(basePriceObj.toString());
                        BigDecimal specialPrice = basePrice.compareTo(BigDecimal.ZERO) > 0
                                ? basePrice.multiply(new BigDecimal("0.85"))
                                .setScale(2, RoundingMode.HALF_UP)
                                : BigDecimal.ZERO;
                        pricing.put("specialPrice", specialPrice);
                        log.info("specialPrice={} (basePrice={} × 0.85)", specialPrice, basePrice);
                    } catch (NumberFormatException e) {
                        pricing.put("specialPrice", BigDecimal.ZERO);
                    }
                }
            }

            // ── Step 7: Smart category matching ───────────────────────────────
            if (aiData.getCategory() != null && !aiData.getCategory().isBlank()) {
                String aiCategory = aiData.getCategory().trim();
                Optional<Category> matchedCat = matchCategory(aiCategory, allCategories);

                if (matchedCat.isPresent()) {
                    Category cat = matchedCat.get();
                    responseMap.put("categoryId",   cat.getId());
                    responseMap.put("categoryName", cat.getName());
                    responseMap.put("category",     cat.getName());
                    log.info("AI category '{}' matched → id={}, name='{}'",
                            aiCategory, cat.getId(), cat.getName());
                } else {
                    log.warn("AI category '{}' could not be matched to any DB category", aiCategory);
                    responseMap.put("categoryMatchWarning",
                            "AI predicted '" + aiCategory + "' but no match found. Please select manually.");
                }
            }

            // ── Step 8: Inject district pincodes ──────────────────────────────
            if (!districtPincodes.isEmpty()) {
                responseMap.put("deliverableZipcodes", districtPincodes);
                responseMap.put("deliverableType",     1);
                responseMap.put("detectedDistrict",    detectedDistrict);
                log.info("Injected {} district pincodes into response", districtPincodes.size());
            }

            // ── Step 9: Include available categories for frontend tree ─────────
            List<Map<String, Object>> categoryList = allCategories.stream()
                    .map(c -> {
                        Map<String, Object> m = new HashMap<>();
                        m.put("id",       c.getId());
                        m.put("name",     c.getName());
                        m.put("parentId", c.getParentId());
                        return m;
                    }).collect(Collectors.toList());
            responseMap.put("availableCategories", categoryList);

            return ResponseEntity.ok(responseMap);

        } catch (Exception e) {
            log.error("AI Product Generation Failed: ", e);
            return ResponseEntity.status(500).body(Map.of(
                    "error", e.getMessage() != null ? e.getMessage() : "Unknown AI error",
                    "hint",  "Ensure GEMINI_API_KEY is set and model is gemini-2.5-pro"
            ));
        }
    }

    // ═══════════════════════════════════════════════════════════════════════════
    // PRIVATE — Category matching (3-tier)
    // ═══════════════════════════════════════════════════════════════════════════

    private Optional<Category> matchCategory(String aiCategory, List<Category> all) {
        String aiLower = aiCategory.toLowerCase();

        Optional<Category> match = all.stream()
                .filter(c -> c.getName().equalsIgnoreCase(aiCategory))
                .findFirst();
        if (match.isPresent()) return match;

        match = all.stream()
                .filter(c -> {
                    String dbLower = c.getName().toLowerCase();
                    return dbLower.contains(aiLower) || aiLower.contains(dbLower);
                })
                .max(Comparator.comparingInt(c -> c.getName().length()));
        if (match.isPresent()) return match;

        String[] aiWords = aiLower.split("\\s+");
        List<String> meaningfulAiWords = Arrays.stream(aiWords)
                .filter(w -> w.length() > 3)
                .collect(Collectors.toList());

        if (!meaningfulAiWords.isEmpty()) {
            match = all.stream()
                    .max(Comparator.comparingLong(c -> {
                        String dbLower = c.getName().toLowerCase();
                        return meaningfulAiWords.stream()
                                .filter(dbLower::contains)
                                .count();
                    }));

            if (match.isPresent()) {
                String dbLower = match.get().getName().toLowerCase();
                boolean hasActualOverlap = meaningfulAiWords.stream().anyMatch(dbLower::contains);
                if (hasActualOverlap) return match;
            }
        }

        return Optional.empty();
    }

    // ═══════════════════════════════════════════════════════════════════════════
    // PRIVATE — Unique SKU (checks both product_data staging AND live products)
    // ═══════════════════════════════════════════════════════════════════════════

    private String generateUniqueSku(String skuProd, String skuSeller) {
        String sku;
        int attempts = 0;
        do {
            int suffix = 1000 + ThreadLocalRandom.current().nextInt(9000);
            sku = skuProd + "-" + skuSeller + "-" + suffix;
            attempts++;
            if (attempts > 100) {
                sku = skuProd + "-" + skuSeller + "-"
                        + ThreadLocalRandom.current().nextInt(100000, 999999);
                log.warn("SKU collision loop exceeded 100 attempts, using 6-digit suffix: {}", sku);
                break;
            }
        } while (productDraftRepository.existsBySku(sku) || productRepository.existsBySku(sku));
        if (attempts > 1) log.info("SKU generated after {} attempts", attempts);
        return sku;
    }

    private String sanitizeSkuPart(String input, int len) {
        if (input == null) return "X".repeat(len);
        String clean = input.toUpperCase().replaceAll("[^A-Z0-9]", "");
        if (clean.isEmpty()) clean = "X";
        return clean.length() >= len
                ? clean.substring(0, len)
                : clean + "X".repeat(len - clean.length());
    }

    // ═══════════════════════════════════════════════════════════════════════════
    // PRIVATE — District pincodes by city name via Gemini + Google Search
    // ═══════════════════════════════════════════════════════════════════════════

    private Map<String, Object> fetchDistrictPincodesByCity(String city) throws Exception {
        Map<String, Object> requestBody = new HashMap<>();
        requestBody.put("contents", List.of(
                Map.of("parts", List.of(Map.of("text", buildPincodePromptByCity(city))))
        ));
        requestBody.put("tools", List.of(Map.of("googleSearch", new HashMap<>())));
        requestBody.put("generationConfig", Map.of(
                "temperature", 1,
                "thinkingConfig", Map.of("thinkingBudget", 8000)
        ));

        String rawResponse = webClient.post()
                .uri(geminiPincodeUrl + "?key=" + geminiApiKey)
                .header("Content-Type", "application/json")
                .bodyValue(requestBody)
                .retrieve()
                .bodyToMono(String.class)
                .block();

        return parsePincodeJson(extractGeminiText(rawResponse));
    }

    private String buildPincodePromptByCity(String city) {
        return "You are an Indian postal data expert with Google Search access.\n\n"
                + "TASK: Find ALL postal pincodes that belong STRICTLY to the district "
                + "of this city: \"" + city + "\"\n\n"
                + "STEP 1 — Identify the EXACT district:\n"
                + "Search '" + city + " district India' to determine its precise DISTRICT and STATE.\n"
                + "Use the administrative DISTRICT level — not city, not taluk, not tehsil.\n\n"
                + "STEP 2 — Find the district's pincode PREFIX:\n"
                + "In India, every district's pincodes share the same first 3 digits.\n"
                + "Search 'pincode prefix [district name] district India' to confirm it.\n"
                + "This is your FILTER — reject any pincode whose first 3 digits differ.\n\n"
                + "STEP 3 — Collect ALL pincodes for that district only.\n"
                + "Search '[district name] district all pincodes India post' to get a complete list.\n"
                + "HARD FILTER: Every pincode MUST start with the 3-digit prefix from Step 2.\n"
                + "Include pincodes of all taluks, tehsils, and blocks within the district.\n\n"
                + "STEP 4 — Return ONLY this JSON (no markdown, no extra text):\n"
                + "{\n"
                + "  \"city\": \"" + city + "\",\n"
                + "  \"district\": \"Exact district name\",\n"
                + "  \"state\": \"State name\",\n"
                + "  \"pincodePrefix\": \"482\",\n"
                + "  \"pincodes\": [\"482001\", \"482002\", \"482003\"]\n"
                + "}\n";
    }

    private String extractGeminiText(String rawResponse) throws Exception {
        JsonNode root = objectMapper.readTree(rawResponse);
        if (root.has("error"))
            throw new RuntimeException("Gemini API error: "
                    + root.path("error").path("message").asText("unknown"));

        JsonNode candidates = root.path("candidates");
        if (candidates.isEmpty()) throw new RuntimeException("Gemini returned no candidates");

        StringBuilder text = new StringBuilder();
        for (JsonNode part : candidates.get(0).path("content").path("parts")) {
            if (part.path("thought").asBoolean(false)) continue;
            if (part.has("text")) text.append(part.get("text").asText());
        }

        String result = text.toString().trim();
        if (result.isEmpty()) throw new RuntimeException("Gemini returned empty response");
        return result;
    }

    private Map<String, Object> parsePincodeJson(String textContent) throws Exception {
        String cleaned = textContent
                .replaceAll("(?s)```json\\s*", "")
                .replaceAll("```", "")
                .trim();

        int start = cleaned.indexOf("{");
        int end   = cleaned.lastIndexOf("}");
        if (start == -1 || end == -1)
            throw new IllegalArgumentException("No JSON in Gemini pincode response.");

        JsonNode root        = objectMapper.readTree(cleaned.substring(start, end + 1));
        String city          = root.path("city").asText("Unknown City").trim();
        String district      = root.path("district").asText("").trim();
        String state         = root.path("state").asText("").trim();
        String pincodePrefix = root.path("pincodePrefix").asText("").replaceAll("\\s", "");

        Set<String>  seen     = new LinkedHashSet<>();
        List<String> pincodes = new ArrayList<>();

        JsonNode arr = root.path("pincodes");
        if (arr.isArray()) {
            for (JsonNode p : arr) {
                String pin = p.asText("").replaceAll("\\s", "");
                if (pin.matches("[1-9]\\d{5}") && seen.add(pin)) pincodes.add(pin);
            }
        }

        if (pincodes.isEmpty()) {
            log.warn("Pincode array empty — using regex fallback");
            Matcher m = Pattern.compile("\\b[1-9]\\d{5}\\b").matcher(textContent);
            while (m.find()) { if (seen.add(m.group())) pincodes.add(m.group()); }
        }

        if (pincodePrefix.matches("\\d{3}")) {
            final String prefix = pincodePrefix;
            int before  = pincodes.size();
            pincodes    = pincodes.stream()
                    .filter(p -> p.startsWith(prefix))
                    .collect(Collectors.toList());
            if (pincodes.size() < before)
                log.warn("Removed {} out-of-district pincodes (prefix filter: '{}')",
                        before - pincodes.size(), prefix);
        }

        Collections.sort(pincodes);
        log.info("Pincodes → city='{}', district='{}', state='{}', prefix='{}', count={}",
                city, district, state, pincodePrefix, pincodes.size());

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("city",          city);
        result.put("district",      district);
        result.put("state",         state);
        result.put("pincodePrefix", pincodePrefix);
        result.put("pincodes",      pincodes);
        result.put("count",         pincodes.size());
        return result;
    }

    // ═══════════════════════════════════════════════════════════════════════════
    // PRIVATE — Product prompt + response cleaner
    // ═══════════════════════════════════════════════════════════════════════════

    private String cleanGeminiResponse(String rawResponse) {
        String cleaned = rawResponse
                .replaceAll("(?s)```json\\s*", "")
                .replaceAll("```", "")
                .trim();
        int s = cleaned.indexOf("{");
        int e = cleaned.lastIndexOf("}");
        if (s != -1 && e != -1 && e > s) return cleaned.substring(s, e + 1);
        throw new IllegalArgumentException("No valid JSON in AI response.");
    }

    private String buildProductPrompt(String dbCategoriesWithIds) {
        String part1 = """
        You are an expert E-commerce Data Entry AI with Google Search enabled.

        ## PRODUCT IMAGE ANALYSIS TASK

        ### STEP 1 — IDENTIFY THE PRODUCT
        Look at the image carefully. Identify the exact product name, brand, and model number if visible.

        ### STEP 2 — WEB SEARCH FOR ACCURATE DATA (MANDATORY)
        Search for real current market data:
        - **Price in INR (₹)** — Search "[product name] price India [current year]"
        - **HSN Code** — Search "[product name] HSN code India GST"
        - **GST Rate** — Search "[product name] GST rate India" (must be 5, 12, 18, or 28)
        - **Weight & Dimensions** — From official brand specifications
        - **Material, Color, Size** — From manufacturer specs

        Do NOT guess prices. Set basePrice to 0 if search fails.

        ### STEP 3 — CATEGORY MATCHING (CRITICAL — READ CAREFULLY)
        You MUST return the "category" field as the EXACT name of one entry from this list.
        Each entry is formatted as: ID:CategoryName (under: ParentName)

        AVAILABLE CATEGORIES:
        """;

        String part2 = """

        RULES FOR CATEGORY SELECTION:
        1. The "category" field in your JSON output MUST be copied EXACTLY from the CategoryName above.
        2. Do NOT invent a category name. Do NOT use a parent name unless it appears in the list.
        3. Choose the MOST SPECIFIC category that fits the product.
        4. Example: for a Samsung Galaxy phone, choose "Smartphones" not "Electronics".

        ### STEP 4 — OUTPUT VALID JSON ONLY
        Return ONLY a raw JSON object. No markdown fences, no explanation text.

        {
          "productName": "Exact product name from search",
          "brand": "Brand name",
          "shortDescription": "2-3 sentence summary of key features",
          "description": "Detailed product description with full specifications",
          "category": "EXACT_CATEGORY_NAME_COPIED_FROM_LIST_ABOVE",
          "subCategory": "Sub-category if applicable, else empty string",
          "madeIn": "Country of manufacture",
          "tags": ["tag1", "tag2", "tag3"],
          "deliverableZipcodes": [],
          "deliverableType": 1,
          "pricing": {
            "basePrice": 0.00,
            "taxPercentage": 18.0,
            "taxIncluded": false,
            "hsnCode": "0000",
            "indicator": 0
          },
          "inventory": {
            "stockQuantity": 100,
            "minOrderQuantity": 1,
            "maxOrderQuantity": 10,
            "codAllowed": true,
            "returnable": true,
            "cancelable": true
          },
          "physicalAttributes": {
            "weight": 0.5,
            "height": 10.0,
            "width": 10.0,
            "length": 10.0,
            "material": "material from specs",
            "size": "size from specs",
            "color": "color from specs"
          },
          "bookAttributes": {
            "pageCount": 0, "subject": "", "publisher": "", "author": "",
            "language": "English", "board": "", "classLevel": "", "stream": "", "academicYear": ""
          },
          "seo": {
            "seoTitle": "Product Name | Brand | Category",
            "metaDescription": "SEO description under 160 characters",
            "metaKeywords": ["keyword1", "keyword2", "keyword3"]
          },
          "delivery": {
            "warrantyPeriodMonths": "12",
            "guaranteePeriodMonths": "0"
          }
        }

        FINAL CHECKLIST before responding:
        - basePrice is a real searched INR number, not 0 unless search truly failed
        - taxPercentage is 5, 12, 18, or 28 (real GST rate from search)
        - category is copied EXACTLY from the provided category list
        - No specialPrice field (calculated server-side)
        - Response is ONLY the JSON object — nothing before or after it
        """;

        return part1 + dbCategoriesWithIds + part2;
    }
}