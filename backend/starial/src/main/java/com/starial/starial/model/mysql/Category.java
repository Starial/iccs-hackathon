package com.starial.starial.model.mysql;

import jakarta.persistence.*;
import lombok.Data;

@Entity(name = "MysqlCategory")   // ✅ FIX: Distinct name to avoid clash with model.Category
@Table(name = "categories")
@Data
public class Category {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String name;
    private String slug;
    private String image;
    private String banner;

    @Column(name = "row_order")
    private Integer rowOrder;

    @Column(name = "parent_order")
    private Integer parentOrder;

    private Integer status;
    private Integer clicks;

    @Column(name = "seo_page_title")
    private String seoPageTitle;

    @Column(name = "seo_meta_keywords")
    private String seoMetaKeywords;

    @Column(name = "seo_meta_description")
    private String seoMetaDescription;

    @Column(name = "seo_og_image")
    private String seoOgImage;

    @Column(name = "parent_id")
    private Long parentId;
}