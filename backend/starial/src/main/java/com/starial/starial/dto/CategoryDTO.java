package com.starial.starial.dto;

import lombok.Data;
import java.util.List;

@Data
public class CategoryDTO {
    private Long id;
    private String name;
    private String slug;
    private String image;
    private String banner;
    private Integer rowOrder;
    private Integer status;
    private Long parentId;

    // Populated only for /api/categories/tree response
    // null for /api/categories/all (flat list)
    private List<CategoryDTO> children;
}