package com.starial.starial.controller;

import com.starial.starial.dto.ApiResponse;
import com.starial.starial.dto.CategoryDTO;
import com.starial.starial.model.mysql.Category;
import com.starial.starial.repository.mysql.CategoryRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/categories")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class CategoryController {

    private final CategoryRepository categoryRepository;

    // ─── GET ALL (flat list — used by frontend to build tree) ────────────────
    // Returns ALL active categories as a flat array with parentId included.
    // Frontend CategoryTreePicker calls GET /api/categories/all
    @GetMapping("/all")
    public ResponseEntity<ApiResponse> getAllCategories() {
        List<CategoryDTO> data = categoryRepository.findAll().stream()
                .filter(c -> c.getStatus() == null || c.getStatus() == 1)
                .map(this::convertToDTO)
                .collect(Collectors.toList());

        boolean isError = data.isEmpty();
        String message  = isError ? "No categories found" : "All categories retrieved successfully";
        return ResponseEntity.ok(new ApiResponse(isError, message, data));
    }

    // ─── GET TREE (nested structure using typed CategoryDTO) ─────────────────
    @GetMapping("/tree")
    public ResponseEntity<ApiResponse> getCategoryTree() {
        List<Category> all = categoryRepository.findAll().stream()
                .filter(c -> c.getStatus() == null || c.getStatus() == 1)
                .collect(Collectors.toList());

        // Build a map of id → CategoryDTO (with empty children list)
        Map<Long, CategoryDTO> map = new LinkedHashMap<>();
        for (Category c : all) {
            CategoryDTO dto = convertToDTO(c);
            dto.setChildren(new ArrayList<>());
            map.put(c.getId(), dto);
        }

        // Wire up parent → children relationships
        List<CategoryDTO> roots = new ArrayList<>();
        for (CategoryDTO dto : map.values()) {
            Long parentId = dto.getParentId();
            if (parentId == null || parentId == 0 || !map.containsKey(parentId)) {
                roots.add(dto);
            } else {
                map.get(parentId).getChildren().add(dto);
            }
        }

        return ResponseEntity.ok(new ApiResponse(roots.isEmpty(), "Category tree retrieved", roots));
    }

    // ─── ADD ──────────────────────────────────────────────────────────────────
    @PostMapping("/add")
    public ResponseEntity<ApiResponse> addCategory(@RequestBody CategoryDTO dto) {
        Category cat = new Category();
        cat.setName(dto.getName());
        cat.setSlug(dto.getName().toLowerCase().replace(" ", "-"));
        cat.setStatus(1);
        cat.setParentId(dto.getParentId() != null ? dto.getParentId() : 0L);

        Category saved = categoryRepository.save(cat);
        return ResponseEntity.ok(new ApiResponse(false, "Category Added", convertToDTO(saved)));
    }

    // ─── DELETE ───────────────────────────────────────────────────────────────
    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse> deleteCategory(@PathVariable Long id) {
        if (!categoryRepository.existsById(id)) {
            return ResponseEntity.ok(new ApiResponse(true, "Category not found", null));
        }
        categoryRepository.deleteById(id);
        return ResponseEntity.ok(new ApiResponse(false, "Category Deleted", null));
    }

    // ─── HELPER ───────────────────────────────────────────────────────────────
    private CategoryDTO convertToDTO(Category category) {
        CategoryDTO dto = new CategoryDTO();
        dto.setId(category.getId());
        dto.setName(category.getName());
        dto.setSlug(category.getSlug());
        dto.setImage(category.getImage());
        dto.setBanner(category.getBanner());
        dto.setRowOrder(category.getRowOrder());
        dto.setStatus(category.getStatus());
        // ✅ parentId must be included so frontend can build the hierarchy tree
        dto.setParentId(category.getParentId());
        // children is null by default; set by getCategoryTree() when building the tree
        return dto;
    }
}